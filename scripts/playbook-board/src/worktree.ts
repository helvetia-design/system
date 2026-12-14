// The Worktree tab: a short summary of what this worktree changed and its to-do list, both in
// <root>/.playbook/worktree.json. board.mjs `todo` writes the same file, so Claude adds and finishes to-dos too.
import { execFile } from 'node:child_process'
import { closeSync, fstatSync, mkdirSync, openSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { extname, join, resolve, sep } from 'node:path'

export type TodoStatus = 'todo' | 'doing' | 'done'
// Same lists as board.mjs TODO_KINDS / TODO_PRIOS.
export const TODO_KINDS = ['a11y', 'bug', 'test', 'docs', 'tokens', 'figma', 'tooling'] as const
export const TODO_PRIOS = ['high', 'normal', 'low'] as const
export type Todo = {
  id: number
  text: string
  by: 'you' | 'claude'
  status: TodoStatus
  at: number
  /** Longer description for later. */
  notes?: string
  /** Absolute paths of screenshots saved under .playbook/inbox/. */
  images?: string[]
  /** Category chip; board.mjs TODO_KINDS. */
  kind?: (typeof TODO_KINDS)[number]
  /** Unset means normal; open to-dos sort high first. */
  prio?: (typeof TODO_PRIOS)[number]
}
export type Summary = { text: string; at: number; head: string; commits: number; files: number }
export type Worktree = { summary: Summary | null; todos: Todo[] }

export const worktreeFile = (root: string) => join(root, '.playbook', 'worktree.json')

export function readWorktree(root: string): Worktree {
  try {
    const data = JSON.parse(readFileSync(worktreeFile(root), 'utf8'))
    return { summary: data.summary ?? null, todos: Array.isArray(data.todos) ? data.todos : [] }
  } catch {
    return { summary: null, todos: [] }
  }
}

export function writeWorktree(root: string, worktree: Worktree): void {
  mkdirSync(join(root, '.playbook'), { recursive: true })
  // Write then rename so board.mjs and the panel never read half a file.
  const tmp = `${worktreeFile(root)}.${process.pid}.tmp`
  writeFileSync(tmp, JSON.stringify(worktree, null, 2))
  renameSync(tmp, worktreeFile(root))
}

/** Adds a to-do; throws on empty or overlong text. */
export function addTodo(
  worktree: Worktree,
  text: string,
  by: Todo['by'],
  extra: { notes?: string; images?: string[]; kind?: string; prio?: string } = {},
  now = Date.now(),
): Todo {
  const clean = text.trim()
  const notes = extra.notes?.trim()
  if (!clean) throw new Error('To-do is empty')
  if (clean.length > 300 || /[\r\n]/.test(clean)) throw new Error('Title must be one line, at most 300 characters')
  if (notes && notes.length > 5000) throw new Error('Description is longer than 5000 characters')
  const kind = TODO_KINDS.find(k => k === extra.kind)
  const prio = TODO_PRIOS.find(p => p === extra.prio)
  if (extra.kind && !kind) throw new Error(`Unknown category: ${extra.kind}`)
  if (extra.prio && !prio) throw new Error(`Unknown priority: ${extra.prio}`)
  const todo: Todo = { id: Math.max(0, ...worktree.todos.map(t => t.id)) + 1, text: clean, by, status: 'todo', at: now }
  if (notes) todo.notes = notes
  if (extra.images?.length) todo.images = extra.images
  if (kind) todo.kind = kind
  if (prio && prio !== 'normal') todo.prio = prio
  worktree.todos.push(todo)
  return todo
}

export function findTodo(worktree: Worktree, id: number): Todo {
  const todo = worktree.todos.find(t => t.id === id)
  if (!todo) throw new Error(`No to-do ${id}`)
  return todo
}

/**
 * Screenshot path -> data URL for the to-do thumbnails; only files under .playbook/inbox/, missing ones skipped.
 * Paths in `have` are left out: the panel holds them already, and an inbox file never changes.
 */
export function previews(root: string, worktree: Worktree, have: string[] = []): Record<string, string> {
  const inbox = join(root, '.playbook', 'inbox') + sep
  const out: Record<string, string> = {}
  for (const path of worktree.todos.flatMap(t => t.images ?? [])) {
    if (have.includes(path)) continue
    const file = resolve(path)
    const ext = extname(file).slice(1).replace('jpg', 'jpeg')
    if (!file.startsWith(inbox) || !/^(png|jpeg|webp|gif)$/.test(ext)) continue
    let fd: number | undefined
    try {
      fd = openSync(file, 'r')
      // shortcut: full images, not resized thumbnails; fine for a handful of screenshots, resize if lists grow
      if (fstatSync(fd).size <= 8 * 1024 * 1024)
        out[path] = `data:image/${ext};base64,${readFileSync(fd).toString('base64')}`
    } catch {
      // Deleted from the inbox: the card shows no thumbnail.
    } finally {
      if (fd !== undefined) closeSync(fd)
    }
  }
  return out
}

/** What ▶ Start sends to Claude: the to-do, and how to tick it off. */
export const todoPrompt = (todo: Todo) =>
  [
    todo.text,
    todo.notes,
    todo.images?.length ? ['Screenshots:', ...todo.images.map(p => `- ${p}`)].join('\n') : '',
    `(To-do #${todo.id} from the Worktree tab. When it is finished, run: node scripts/playbook-board/board.mjs todo done ${todo.id})`,
  ]
    .filter(Boolean)
    .join('\n\n')

/** The prompt that turns a to-do into a GitHub issue; the button press is the human's go to post. */
export const issuePrompt = (todo: Todo) =>
  [
    `Create a GitHub issue from to-do #${todo.id} of the Worktree tab with the ds-github-issue skill. The human pressed its "Issue" button: that is the approval to post, no separate gate.`,
    [`Title: ${todo.text}`, todo.kind && `Category: ${todo.kind}`, todo.prio && `Priority: ${todo.prio}`]
      .filter(Boolean)
      .join('\n'),
    todo.notes,
    todo.images?.length ? ['Screenshots:', ...todo.images.map(p => `- ${p}`)].join('\n') : '',
    `Once the issue is posted (or is a duplicate of an existing one), run: node scripts/playbook-board/board.mjs todo done ${todo.id} — and report the issue URL.`,
  ]
    .filter(Boolean)
    .join('\n\n')

type Run = (command: string, cwd: string) => Promise<string | null>

/** The commits, changed files and diff of this worktree against main, uncommitted work included. */
export async function gitFacts(root: string, run: Run) {
  const base = (await run('git merge-base HEAD origin/main 2>/dev/null || git merge-base HEAD main', root)) || 'HEAD'
  const [head, log, names, untracked, stat, diff] = await Promise.all([
    run('git rev-parse --short HEAD', root),
    run(`git log --oneline ${base}..HEAD`, root),
    run(`git diff --name-only ${base}`, root),
    run('git ls-files --others --exclude-standard', root),
    run(`git diff --stat ${base}`, root),
    // shortcut: the model sees only the first 40 KB of the diff, enough for a five-line summary
    run(`git diff ${base} | head -c 40000`, root),
  ])
  const lines = (s: string | null) => (s ? s.split('\n').filter(Boolean) : [])
  const files = new Set([...lines(names), ...lines(untracked)]).size
  const context = [
    `Commits:\n${log || '(none)'}`,
    `Changed files:\n${stat || '(none)'}`,
    `New files:\n${untracked || '(none)'}`,
    `Diff (may be cut):\n${diff || '(none)'}`,
  ].join('\n\n')
  return { head: head || '', commits: lines(log).length, files, context }
}

export const SUMMARY_PROMPT = [
  'Summarize the work in this git worktree for its developer, from the commits and diff on stdin.',
  'Caveman style: short words, no filler, no articles needed.',
  'First line: the goal in under 10 words. Then at most 5 lines starting with "- ": what changed, what is still open.',
  'Output only those lines.',
].join(' ')

/** Asks Claude (headless, Haiku) for the summary; rejects with its error output. */
export function askClaude(context: string, cwd: string): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      process.env.SHELL || '/bin/zsh',
      // A login shell finds `claude` on the user's PATH; the text goes in env vars, never into the command.
      // No tools, MCP, settings (plugins, hooks) or session file: ~1.4k tokens of overhead instead of ~52k.
      // Not --bare: it reads only ANTHROPIC_API_KEY, so subscription logins would fail.
      [
        '-lc',
        'printf %s "$WT_CONTEXT" | claude -p --model haiku --tools "" --strict-mcp-config --setting-sources "" --no-session-persistence --system-prompt "You summarize git work." "$WT_PROMPT"',
      ],
      {
        cwd,
        timeout: 120000,
        maxBuffer: 1024 * 1024,
        env: { ...process.env, WT_CONTEXT: context, WT_PROMPT: SUMMARY_PROMPT },
      },
      (error, stdout, stderr) =>
        error || !stdout.trim()
          ? reject(new Error(`Summary failed: ${(stderr || error?.message || 'no output').trim().slice(0, 300)}`))
          : resolve(stdout.trim()),
    )
  })
}
