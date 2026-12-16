// Reads every <focused workspace>/.playbook/boards/*.json and pushes them to the panel on change.
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, watch, writeFileSync, type FSWatcher } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { OrcaWorkerApi } from 'orca/worker'
import { ACTIONS, SCRIPTS, type Action, type Script } from './actions'
import { readGraph, readUsage } from './graph'
import type { Board, LaunchInput, Pending } from './protocol'
import {
  inspectHash,
  installedHash,
  installedVersion,
  manifestVersion,
  runChecks,
  sh,
  updateCommands,
  type Check,
} from './setup'
import {
  addTodo,
  askClaude,
  findTodo,
  gitFacts,
  issuePrompt,
  previews,
  readWorktree,
  todoPrompt,
  writeWorktree,
} from './worktree'

const boardsDir = (root: string) => join(root, '.playbook', 'boards')

export function readBoards(root: string | null): Board[] {
  if (!root) return []
  let names: string[]
  try {
    names = readdirSync(boardsDir(root)).filter(n => n.endsWith('.json'))
  } catch {
    return []
  }
  const boards: Board[] = []
  for (const name of names) {
    try {
      const board = JSON.parse(readFileSync(join(boardsDir(root), name), 'utf8')) as Board
      boards.push({ ...board, id: name.slice(0, -'.json'.length) })
    } catch {
      // A board being replaced right now: the next change event reads it.
    }
  }
  return boards.sort((a, b) => b.updatedAt - a.updatedAt)
}

/** `ds-<folder>` for every packages/core/src/components/<group>/<folder>. */
export function readComponents(root: string | null): string[] {
  if (!root) return []
  const base = join(root, 'packages', 'core', 'src', 'components')
  try {
    return readdirSync(base, { withFileTypes: true })
      .filter(d => d.isDirectory())
      .flatMap(g => readdirSync(join(base, g.name), { withFileTypes: true }).filter(d => d.isDirectory()))
      .map(d => `ds-${d.name}`)
      .sort()
  } catch {
    return []
  }
}

const IMAGE = /^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/=]+)$/
const ISSUES = /^#?\d+(?:[ ,]+#?\d+)*$/

/** Resolves the tile and sub-choice to a skill, and checks required fields; throws on anything unknown. */
export function resolveAction(input: LaunchInput): { action: Action; skill: string; label: string } {
  const action = ACTIONS.find(a => a.id === input.action)
  if (!action) throw new Error(`Unknown action: ${input.action}`)
  const variant = action.variants?.find(v => v.id === input.variant) ?? (action.variants ? undefined : null)
  if (variant === undefined)
    throw new Error(`${action.label}: choose one of ${action.variants!.map(v => v.id).join(', ')}`)
  const skill = variant?.skill ?? action.skill!
  const label = variant?.label ?? action.label
  const value = {
    name: input.name?.trim(),
    issue: input.issue,
    notes: input.notes?.trim(),
    images: input.images?.length,
  }
  for (const field of action.required) if (!value[field]) throw new Error(`${label}: ${field} is required`)
  // The name and issue go into the prompt's first line: one line, and issue numbers only.
  if (input.name && (input.name.length > 300 || /[\r\n]/.test(input.name)))
    throw new Error('Name must be one line, at most 300 characters')
  if (input.issue && !ISSUES.test(input.issue.trim())) throw new Error(`Not an issue or PR number: ${input.issue}`)
  return { action, skill, label }
}

/** `/<skill> <arg>`, then the issue, notes and screenshot paths, one per line. */
export function buildPrompt(action: Action, skill: string, input: LaunchInput, paths: string[]): string {
  const arg = action.arg === 'issue' ? input.issue?.trim() : action.arg === 'name' ? input.name?.trim() : undefined
  const lines = [`/${skill}${arg ? ` ${arg}` : ''}`]
  if (input.issue && action.arg !== 'issue') lines.push(`Issue: ${input.issue.trim()}`)
  if (input.notes?.trim()) lines.push(input.notes.trim())
  if (paths.length) lines.push('Screenshots:', ...paths.map(p => `- ${p}`))
  return lines.join('\n')
}

/** Writes the pasted screenshots to <root>/.playbook/inbox/<timestamp>/<n>.<ext> and answers their paths. */
export function saveImages(root: string, images: string[], now: number): string[] {
  if (!images.length) return []
  const dir = join(root, '.playbook', 'inbox', String(now))
  mkdirSync(dir, { recursive: true })
  return images.map((url, i) => {
    const m = IMAGE.exec(url)
    if (!m) throw new Error('Screenshot is not a png, jpeg, webp or gif data URL')
    const file = join(dir, `${i + 1}.${m[1] === 'jpeg' ? 'jpg' : m[1]}`)
    writeFileSync(file, Buffer.from(m[2], 'base64'))
    return file
  })
}

/** The prompt that starts a catalog skill: `/<skill> <arg>`. Throws on missing or odd input. */
export function skillPrompt(script: Script, input: { arg?: string }): string {
  const arg = input.arg?.trim()
  if (script.arg?.required && !arg) throw new Error(`${script.label}: ${script.arg.label} is required`)
  if (arg && (arg.length > 300 || /[\r\n]/.test(arg))) throw new Error('Input must be one line, at most 300 characters')
  return `/${script.skill}${arg ? ` ${arg}` : ''}`
}

/** The body of a catalog comment for the PR of the current branch. The argument is whitelisted: it ends up in a bot command. */
export function commentBody(script: Script, arg = ''): string {
  // Test files are named without the prefix (button.visual.play.ts): ds-button would match nothing.
  const input = arg.trim().replace(/(^|[\s,])ds-/g, '$1')
  if (input && !/^[a-z0-9-]+(\s*,\s*[a-z0-9-]+)*( --all)?$/.test(input))
    throw new Error(`${script.label}: components as name, name … (and --all), lower case`)
  return `${script.comment}${input ? ` ${input}` : ''}`
}

/** Posts the comment with `gh` (no terminal); answers the new comment's URL, which `gh pr comment` prints. */
function postComment(dir: string, body: string): Promise<string> {
  return new Promise((resolve, reject) =>
    execFile('gh', ['pr', 'comment', '--body', body], { cwd: dir, timeout: 30000 }, (error, stdout, stderr) =>
      error ? reject(new Error(stderr.trim() || error.message)) : resolve(stdout.trim().split('\n').pop() ?? ''),
    ),
  )
}

const runningFile = (root: string) => join(root, '.playbook', 'scripts.json')

/** Script id -> terminal of the Scripts tab's runs in a workspace; saved so a worker restart keeps them. */
export function readRunning(root: string): Record<string, string> {
  try {
    const data = JSON.parse(readFileSync(runningFile(root), 'utf8'))
    return Object.fromEntries(Object.entries(data).filter(([, t]) => typeof t === 'string')) as Record<string, string>
  } catch {
    return {}
  }
}

export function writeRunning(root: string, running: Record<string, string>): void {
  mkdirSync(join(root, '.playbook'), { recursive: true })
  writeFileSync(runningFile(root), JSON.stringify(running, null, 2))
}

async function rootOf(orca: OrcaWorkerApi, id: string | undefined): Promise<string | null> {
  if (!id) return null
  const { workspaces } = await orca.host.call('workspace.list')
  return workspaces.find(w => w.id === id)?.path ?? null
}

let root: string | null = null
let watcher: FSWatcher | null = null
let worktreeWatcher: FSWatcher | null = null
let pushSoon: ReturnType<typeof setTimeout> | undefined
/** Board id (Claude session id) -> terminal, learned from `agent.status.changed`. */
let terminals: Record<string, string> = {}
let launches: Pending[] = []

const APP_CLI = '/Applications/Orca.app/Contents/Resources/bin/orca'

/**
 * Starts `claude` as a chat through Orca's CLI: the plugin host's `agent.launch` has no chat option and always
 * opens a terminal. Answers the chat's handle, or null when the CLI is missing or refuses (the caller falls back).
 */
async function chatLaunch(dir: string, prompt: string): Promise<string | null> {
  const cli = process.env.ORCA_CLI_COMMAND || (existsSync(APP_CLI) ? APP_CLI : null)
  if (!cli) return null
  return new Promise(resolve =>
    execFile(
      cli,
      [
        'agent',
        'launch',
        '--agent',
        'claude',
        '--worktree',
        `path:${dir}`,
        '--surface',
        'chat',
        '--prompt',
        prompt,
        '--json',
      ],
      { timeout: 30000, maxBuffer: 1024 * 1024 },
      (error, stdout) => {
        try {
          const handle = error ? null : JSON.parse(stdout)?.result?.outcome?.handle
          resolve(typeof handle === 'string' ? handle : null)
        } catch {
          resolve(null)
        }
      },
    ),
  )
}

/** Test seam: the chat launch (tests answer null, so the host's terminal launch runs). */
export const agentShell = { chat: chatLaunch }

/** Test seam: the setup checks run these shell commands. */
export const setupShell = { run: sh, installedHash }
/** Test seam: the Worktree summary's git commands and headless Claude call. */
export const worktreeShell = { run: sh, ask: askClaude }

export default function activate(orca: OrcaWorkerApi): void {
  root = null
  terminals = {}
  launches = []

  /** Starts a Claude session as a chat; falls back to the host's terminal launch. Answers its terminal id or chat handle. */
  const launchClaude = async (workspaceId: string, dir: string, prompt: string): Promise<string> =>
    (await agentShell.chat(dir, prompt)) ??
    (await orca.host.call('agent.launch', { workspaceId, agent: 'claude', prompt })).terminalId

  const push = () => {
    const boards = readBoards(root)
    // A launch is "starting" until its session's board file exists.
    const started = new Set(boards.map(b => terminals[b.id]))
    // A chat has no terminal to match: its launch is over once a board was written after it began.
    launches = launches.filter(
      l =>
        !started.has(l.terminalId) &&
        !(l.terminalId.startsWith('structured-') && boards.some(b => b.updatedAt >= l.startedAt)),
    )
    orca.panels.post('session.changed', { terminals, pending: launches })
    orca.panels.post('board.changed', { boards })
  }

  const follow = (next: string | null) => {
    if (next === root && watcher) return
    watcher?.close()
    watcher = null
    worktreeWatcher?.close()
    worktreeWatcher = null
    root = next
    if (root) {
      try {
        // Created up front so a session that starts its first board later is still seen.
        mkdirSync(boardsDir(root), { recursive: true })
        // One board save fires several events: one push for the burst.
        watcher = watch(boardsDir(root), () => {
          clearTimeout(pushSoon)
          pushSoon = setTimeout(push, 50)
        })
        const dir = root
        // board.mjs `todo` replaces worktree.json by rename: the event names the file.
        worktreeWatcher = watch(join(dir, '.playbook'), (_, file) => {
          if (file === 'worktree.json') orca.panels.post('worktree.changed', { worktree: readWorktree(dir) })
        })
      } catch {
        // Read-only or vanished workspace: the panel shows no boards.
      }
    }
    // The Worktree tab follows focus: another worktree has its own summary and to-dos.
    orca.panels.post('worktree.changed', { worktree: root ? readWorktree(root) : { summary: null, todos: [] } })
    push()
  }

  orca.events.on('workspace.changed', async ({ context }) => {
    const next = await rootOf(orca, context?.workspaceId)
    if (next !== root) orca.panels.post('focus.changed', {})
    follow(next)
  })

  orca.events.on('agent.status.changed', ({ sessionId, terminalId }) => {
    if (!sessionId || !terminalId || terminals[sessionId] === terminalId) return
    terminals[sessionId] = terminalId
    push()
  })

  orca.panels.handle('action.catalog', async () => {
    follow(await rootOf(orca, (await orca.host.call('workspace.readContext'))?.workspaceId))
    return { actions: ACTIONS, components: readComponents(root) }
  })

  orca.panels.handle('action.launch', async input => {
    const workspaceId = (await orca.host.call('workspace.readContext'))?.workspaceId
    follow(await rootOf(orca, workspaceId))
    if (!root || !workspaceId) throw new Error('No focused workspace')
    const { action, skill, label } = resolveAction(input)
    const now = Date.now()
    const prompt = buildPrompt(action, skill, input, saveImages(root, input.images ?? [], now))
    const terminalId = await launchClaude(workspaceId, root, prompt)
    launches.push({
      terminalId,
      action: action.id,
      label,
      component: input.name ?? '',
      startedAt: now,
    })
    push()
    return { terminalId }
  })

  orca.panels.handle('session.focus', async ({ id }) => {
    const terminalId = Object.hasOwn(terminals, id) ? terminals[id] : undefined
    return terminalId ? orca.host.call('terminal.focus', { terminalId }) : { focused: false }
  })

  orca.panels.handle('session.resume', async ({ id }) => {
    const workspaceId = (await orca.host.call('workspace.readContext'))?.workspaceId
    // The id is a Claude session id and a board file name.
    if (!workspaceId || !/^[\w-]+$/.test(id)) throw new Error('Cannot resume this session')
    const { terminalId } = await orca.host.call('agent.resume', { workspaceId, agent: 'claude', sessionId: id })
    terminals[id] = terminalId
    push()
    return { terminalId }
  })

  /** The focused workspace and its folder; the Scripts tab works on this one. */
  const focused = async () => {
    const workspaceId = (await orca.host.call('workspace.readContext'))?.workspaceId
    const dir = await rootOf(orca, workspaceId)
    if (!workspaceId || !dir) throw new Error('No focused workspace')
    return { workspaceId, dir }
  }

  /** Forgets scripts whose terminal was closed; answers and saves script id -> terminal. */
  const liveScripts = async (workspaceId: string, dir: string, running = readRunning(dir)) => {
    const { terminals: open } = await orca.host
      .call('terminal.list', { workspaceId })
      .catch(() => ({ terminals: [] as { id: string }[] }))
    const live = Object.fromEntries(Object.entries(running).filter(([, t]) => open.some(o => o.id === t)))
    writeRunning(dir, live)
    return live
  }

  orca.panels.handle('script.list', async () => {
    const { workspaceId, dir } = await focused()
    return { scripts: SCRIPTS, running: await liveScripts(workspaceId, dir) }
  })

  orca.panels.handle('script.run', async ({ id, arg }) => {
    const script = SCRIPTS.find(s => s.id === id)
    if (!script) throw new Error(`Unknown script: ${id}`)
    const { workspaceId, dir } = await focused()
    // The command comes from the fixed catalog only, never from the panel; a skill or comment gets validated input.
    if (script.comment) {
      const url = await postComment(dir, commentBody(script, arg))
      return { running: await liveScripts(workspaceId, dir), posted: { [id]: url } }
    }
    const command = script.command!
    const terminalId = script.skill
      ? await launchClaude(workspaceId, dir, skillPrompt(script, { arg }))
      : (await orca.host.call('terminal.create', { workspaceId, title: script.label, command })).terminalId
    return { running: await liveScripts(workspaceId, dir, { ...readRunning(dir), [id]: terminalId }) }
  })

  orca.panels.handle('script.focus', async ({ id }) => {
    const running = readRunning((await focused()).dir)
    return Object.hasOwn(running, id)
      ? orca.host.call('terminal.focus', { terminalId: running[id] })
      : { focused: false }
  })

  orca.panels.handle('script.stop', async ({ id }) => {
    const { workspaceId, dir } = await focused()
    const { [id]: terminalId, ...rest } = readRunning(dir)
    if (terminalId) await orca.host.call('terminal.close', { terminalId }).catch(() => {})
    return { running: await liveScripts(workspaceId, dir, rest) }
  })

  /** The setup dialog: this plugin's version, the repo's and the checklist, with the plugin itself first. */
  const setupStatus = async () => {
    const { dir } = await focused()
    const version = installedVersion()
    if (!version) orca.log(`setup: cannot read the plugin version next to ${import.meta.url}`)
    const repoVersion = manifestVersion(join(dir, 'scripts', 'playbook-board', 'orca-plugin.json'))
    // The installed copy's folder is named after its content hash: any edit since install shows, bumped or not.
    const hash = setupShell.installedHash()
    const repoHash = hash
      ? inspectHash(await setupShell.run('orca plugin inspect ./scripts/playbook-board', dir))
      : null
    const versionDiffers = !!repoVersion && version !== repoVersion
    const filesDiffer = !!hash && !!repoHash && hash !== repoHash
    const plugin: Check = {
      id: 'plugin',
      label: 'Design System panel',
      group: 'Tools',
      state: versionDiffers || filesDiffer ? 'missing' : 'ok',
      detail: versionDiffers
        ? `${version ?? '?'} installed, repo has ${repoVersion}`
        : filesDiffer
          ? 'repo has changes since it was installed'
          : 'up to date',
      fix: 'orca plugin install ./scripts/playbook-board',
    }
    return { version, checks: [...(await runChecks(dir, setupShell.run)), plugin] }
  }

  orca.panels.handle('setup.status', setupStatus)

  orca.panels.handle('setup.fix', async ({ ids }) => {
    const { workspaceId } = await focused()
    // Only fixes of checks that fail right now, looked up here: the panel names ids, never commands.
    const fixes = (await setupStatus()).checks.filter(c => ids.includes(c.id) && c.state === 'missing' && c.fix)
    if (!fixes.length) throw new Error('Nothing to fix')
    // `;` so one failing step does not skip the rest; the terminal shows each result.
    const { terminalId } = await orca.host.call('terminal.create', {
      workspaceId,
      title: 'Setup',
      command: fixes.map(c => c.fix!).join(' ; '),
    })
    await orca.host.call('terminal.focus', { terminalId }).catch(() => {})
    return { terminals: [terminalId] }
  })

  orca.panels.handle('setup.update', async () => {
    const { workspaceId, dir } = await focused()
    const commands = updateCommands(await setupShell.run('claude plugin list --json', dir), dir)
    // `;` so one failing step does not skip the rest; the terminal shows each result.
    const { terminalId } = await orca.host.call('terminal.create', {
      workspaceId,
      title: 'Update',
      command: commands.join(' ; '),
    })
    await orca.host.call('terminal.focus', { terminalId }).catch(() => {})
    return { terminals: [terminalId] }
  })

  orca.panels.handle('graph.stats', async () => {
    const { dir } = await focused()
    const graph = readGraph(dir)
    // Commits since the graph was built; null when unknown (no graph, no git, commit gone).
    const behind = graph?.builtAtCommit
      ? await setupShell.run(`git rev-list --count ${graph.builtAtCommit.replace(/[^\w]/g, '')}..HEAD`, dir)
      : null
    return { graph, behind: behind && /^\d+$/.test(behind) ? Number(behind) : null, usage: readUsage(dir) }
  })

  orca.panels.handle('graph.update', async () => {
    const { workspaceId } = await focused()
    // AST-only refresh (no API cost); the command is fixed, never from the panel.
    const { terminalId } = await orca.host.call('terminal.create', {
      workspaceId,
      title: 'Graph update',
      command: 'pnpm graph',
    })
    await orca.host.call('terminal.focus', { terminalId }).catch(() => {})
    return { terminalId }
  })

  orca.panels.handle('graph.open', async () => {
    const { dir } = await focused()
    const page = join(dir, 'graphify-out', 'graph.html')
    if (!existsSync(page)) throw new Error('No graph page yet: run Update graph first.')
    // No plugin API for Orca's browser, so the CLI opens it; both arguments are quoted paths, never panel input.
    // cmd.exe on Windows only reads double quotes; a Windows path cannot contain one.
    const q = (s: string) => (process.platform === 'win32' ? `"${s}"` : `'${s.replace(/'/g, `'\\''`)}'`)
    const out = await setupShell.run(
      `orca tab create --url ${q(pathToFileURL(page).href)} --worktree ${q(`path:${dir}`)} --focus --json`,
      dir,
    )
    if (!out) throw new Error('Orca could not open the graph page.')
    return { opened: true }
  })

  /** Commits since the summary was written; null without a summary or when its commit is unknown. */
  const behindSummary = async (dir: string, head: string | undefined) => {
    if (!head) return null
    const count = await worktreeShell.run(`git rev-list --count ${head.replace(/[^\w]/g, '')}..HEAD`, dir)
    return count && /^\d+$/.test(count) ? Number(count) : null
  }

  orca.panels.handle('worktree.get', async input => {
    const { dir } = await focused()
    const worktree = readWorktree(dir)
    return {
      worktree,
      behind: await behindSummary(dir, worktree.summary?.head),
      previews: previews(dir, worktree, input?.have),
    }
  })

  orca.panels.handle('worktree.summarize', async () => {
    const { dir } = await focused()
    const facts = await gitFacts(dir, worktreeShell.run)
    const text = await worktreeShell.ask(facts.context, dir)
    // Re-read: a to-do may have changed while Claude was writing.
    const worktree = readWorktree(dir)
    worktree.summary = { text, at: Date.now(), head: facts.head, commits: facts.commits, files: facts.files }
    writeWorktree(dir, worktree)
    return { worktree, behind: 0 }
  })

  /** The worktrees of the focused one's project (itself included), focused first. */
  const siblings = async () => {
    const { workspaceId } = await focused()
    const { workspaces } = await orca.host.call('workspace.list')
    const here = workspaces.find(w => w.id === workspaceId)!
    const same = workspaces.filter(w => w.id === workspaceId || (here.projectId && w.projectId === here.projectId))
    return same
      .sort((a, b) => Number(b.id === workspaceId) - Number(a.id === workspaceId))
      .map(w => ({ ...w, current: w.id === workspaceId }))
  }

  /** The worktree a to-do request names, or the focused one; only worktrees of the focused project. */
  const target = async (workspaceId?: string) => {
    if (!workspaceId) return focused()
    const found = (await siblings()).find(w => w.id === workspaceId)
    if (!found) throw new Error('Not a worktree of this project')
    return { workspaceId: found.id, dir: found.path }
  }

  orca.panels.handle('worktree.all', async input => {
    const groups = (await siblings()).map(w => {
      const worktree = readWorktree(w.path)
      return {
        workspaceId: w.id,
        name: w.name,
        branch: w.branch,
        current: w.current,
        todos: worktree.todos,
        previews: previews(w.path, worktree, input?.have),
      }
    })
    return { groups }
  })

  /** Reads worktree.json, applies `change`, writes it back and answers it. */
  const changeWorktree = async (change: (worktree: ReturnType<typeof readWorktree>) => void, workspaceId?: string) => {
    const { dir } = await target(workspaceId)
    const worktree = readWorktree(dir)
    change(worktree)
    writeWorktree(dir, worktree)
    return { worktree }
  }

  orca.panels.handle('todo.add', async ({ text, notes, images, kind, prio, workspaceId }) => {
    const { dir } = await target(workspaceId)
    // Checked before the screenshots are written, so a bad title leaves no files behind.
    addTodo(readWorktree(dir), String(text ?? ''), 'you', { notes, kind, prio })
    const paths = saveImages(dir, (images ?? []).slice(0, 6), Date.now())
    return changeWorktree(
      w => void addTodo(w, String(text ?? ''), 'you', { notes, images: paths, kind, prio }),
      workspaceId,
    )
  })

  orca.panels.handle('todo.set', ({ id, status, workspaceId }) => {
    if (status !== 'todo' && status !== 'done') throw new Error(`Unknown status: ${status}`)
    return changeWorktree(w => void (findTodo(w, id).status = status), workspaceId)
  })

  orca.panels.handle('todo.remove', ({ id, workspaceId }) =>
    changeWorktree(w => {
      findTodo(w, id)
      w.todos = w.todos.filter(t => t.id !== id)
    }, workspaceId),
  )

  orca.panels.handle('todo.start', async ({ id, as, workspaceId: named }) => {
    // A to-do of another worktree starts there, in a new session of that worktree.
    const { workspaceId, dir } = await target(named)
    const todo = findTodo(readWorktree(dir), id)
    // Always a new session: an idle one would carry its whole past context into every turn of the to-do.
    const terminalId = await launchClaude(workspaceId, dir, as === 'issue' ? issuePrompt(todo) : todoPrompt(todo))
    const { worktree } = await changeWorktree(w => void (findTodo(w, id).status = 'doing'), workspaceId)
    return { worktree, terminalId }
  })

  orca.panels.handle('board.get', async () => {
    follow(await rootOf(orca, (await orca.host.call('workspace.readContext'))?.workspaceId))
    // A panel opened after the launch has not seen session.changed yet.
    orca.panels.post('session.changed', { terminals, pending: launches })
    return { boards: readBoards(root) }
  })

  orca.panels.handle('board.clear', ({ id }) => {
    // The id names a file: refuse anything that could leave the boards folder.
    if (root && /^[\w-]+$/.test(id)) rmSync(join(boardsDir(root), `${id}.json`), { force: true })
    return { boards: readBoards(root) }
  })
}

export function deactivate(): void {
  clearTimeout(pushSoon)
  watcher?.close()
  watcher = null
  worktreeWatcher?.close()
  worktreeWatcher = null
}
