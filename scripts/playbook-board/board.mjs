#!/usr/bin/env node
// Writes this Claude session's playbook board to <project>/.playbook/boards/<session id>.json;
// the Orca plugin in this folder draws every board of the workspace. Steps come from the
// playbook skill's `## Steps` list (.claude/skills/<playbook>/SKILL.md).
//
//   node scripts/playbook-board/board.mjs start ds-fix ds-progress-bar
//   node scripts/playbook-board/board.mjs next ["what the finished step left"]
//   node scripts/playbook-board/board.mjs set 3 skipped "no token needed"   # step 3, all items
//   node scripts/playbook-board/board.mjs set 11.2 done                      # step 11, item 2
//   node scripts/playbook-board/board.mjs resume ds-progress-bar             # after /clear
//   node scripts/playbook-board/board.mjs clear
//   node scripts/playbook-board/board.mjs todo add "rename stale ids"        # Worktree tab to-do
//   node scripts/playbook-board/board.mjs todo done 3
//   node scripts/playbook-board/board.mjs todo list
//   (stdin hook JSON) | node scripts/playbook-board/board.mjs hook
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'

export const STATUSES = ['todo', 'working', 'waiting', 'human', 'done', 'blocked', 'skipped']

/** Item kind → icon, as the panel draws it. A main step prints without one. */
const KIND_ICONS = { main: '▶', review: '🔍', isolate: '📦', gate: '⛔' }

/** Playbook → emoji, so a board is recognizable at a glance. */
export const PLAYBOOK_ICONS = {
  'ds-fix': '🐛',
  'ds-feature': '✨',
  'ds-new': '🏗️',
  'ds-figma': '🎨',
  'ds-deprecate': '⚠️',
  'ds-remove': '🗑️',
  'ds-triage': '🏷️',
  'ds-recreate': '🪞',
  'ds-review-pr': '🔍',
  'ds-rescue-pr': '🛟',
  'ds-ci-triage': '🚦',
  'ds-audit-sweep': '🧹',
  'ds-spec': '📝',
}

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd()
export const BOARDS = join(root, '.playbook', 'boards')
/** Boards untouched this long are dropped on the next `start`: their session is long gone. */
const STALE_MS = 24 * 60 * 60 * 1000
/** One board per Claude session, so parallel sessions in one checkout never clash. */
const fileOf = session => join(BOARDS, `${session || 'default'}.json`)

/**
 * Reads a playbook's `## Steps` list: `N. [review:|isolate:|gate:]<label>[ — `<skill>`][ · if: <cond>]`,
 * with ` ∥ ` between parallel items.
 */
export function parsePlaybook(markdown) {
  const section = markdown.split(/^## Steps\s*$/m)[1]
  if (!section) throw new Error('playbook has no "## Steps" section')
  const steps = []
  for (const line of section.split(/^## /m)[0].split('\n')) {
    const step = line.match(/^\d+\.\s+(.+)$/)
    if (!step) continue
    const items = step[1].split(' ∥ ').map(raw => {
      const m = raw.trim().match(/^(?:(review|isolate|gate):\s*)?(.+?)(?:\s+—\s+`([^`]+)`)?(?:\s+·\s+if:\s+(.+))?$/)
      return { label: m[2], kind: m[1] || 'main', skill: m[3] || '', cond: m[4] || '', status: 'todo', info: '', at: 0 }
    })
    steps.push({ items })
  }
  if (!steps.length) throw new Error('playbook "## Steps" lists no steps')
  return steps
}

function load(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

function save(file, board) {
  board.updatedAt = Date.now()
  mkdirSync(BOARDS, { recursive: true })
  // Write then rename so the Orca worker never reads half a file; a unique tmp name so two
  // writers never rename each other's half-written file.
  const tmp = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`
  writeFileSync(tmp, JSON.stringify(board, null, 2))
  renameSync(tmp, file)
}

/** A lock older than this belongs to a crashed writer. */
const LOCK_STALE_MS = 10_000
const LOCK_WAIT_MS = 15_000

// A crashed writer leaves its lock behind. Renaming is atomic, so of two waiters that both see it
// stale only one moves it aside; a lock that turns out fresh after the move is handed back.
function breakStaleLock(lock) {
  let age
  try {
    age = Date.now() - statSync(lock).mtimeMs
  } catch (err) {
    if (err.code === 'ENOENT') return
    throw err
  }
  if (age <= LOCK_STALE_MS) return
  const aside = `${lock}.${process.pid}.${Math.random().toString(36).slice(2)}.stale`
  try {
    renameSync(lock, aside)
  } catch (err) {
    if (err.code === 'ENOENT') return
    throw err
  }
  if (Date.now() - statSync(aside).mtimeMs > LOCK_STALE_MS) rmSync(aside, { recursive: true, force: true })
  else renameSync(aside, lock)
}

/**
 * Runs `fn` while holding `<file>.lock`: parallel reviewers stop together, and their hooks
 * would otherwise read the same board and overwrite each other's write.
 */
function withLock(file, fn) {
  mkdirSync(BOARDS, { recursive: true })
  const lock = `${file}.lock`
  const deadline = Date.now() + LOCK_WAIT_MS
  for (;;) {
    try {
      mkdirSync(lock)
      break
    } catch (err) {
      if (err.code !== 'EEXIST') throw err
      breakStaleLock(lock)
      if (Date.now() > deadline) throw new Error(`board locked: ${lock}`)
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20)
    }
  }
  try {
    return fn()
  } finally {
    rmSync(lock, { recursive: true, force: true })
  }
}

function mark(item, status, info) {
  if (!STATUSES.includes(status)) throw new Error(`status must be one of ${STATUSES.join('|')}`)
  const now = Date.now()
  // startedAt: when the item last began working, so the panel can show how long it took.
  if (status === 'working' && item.status !== 'working') item.startedAt = now
  Object.assign(item, { status, info: info || item.info, at: now })
}

/**
 * Context size of a transcript's last reply (input, cache and output), as Claude's Agent result
 * counts `totalTokens`. 0 when the transcript is missing or has no usage.
 */
export function tokensOf(transcript) {
  let lines
  try {
    lines = readFileSync(transcript, 'utf8').trimEnd().split('\n')
  } catch {
    return 0
  }
  for (const line of lines.reverse()) {
    let u
    try {
      u = JSON.parse(line).message?.usage
    } catch {
      continue
    }
    if (u) {
      return (
        (u.input_tokens || 0) +
        (u.cache_creation_input_tokens || 0) +
        (u.cache_read_input_tokens || 0) +
        (u.output_tokens || 0)
      )
    }
  }
  return 0
}

const isOpen = i => ['todo', 'waiting'].includes(i.status)
const isFanOut = i => i.kind === 'review' || i.kind === 'isolate'
const named = (description, i) => description.toLowerCase().startsWith(i.label.toLowerCase())

/** Finishes the working main step(s), stamping the main session's context size. */
function finishMain(board, transcript) {
  const tokens = tokensOf(transcript)
  if (tokens) board.tokens = tokens
  for (const item of board.steps.flatMap(s => s.items)) {
    if (item.kind !== 'main' || item.status !== 'working') continue
    mark(item, 'done')
    if (tokens) item.tokens = tokens
  }
}

/** A subagent's dispatch description, from the `.meta.json` beside its transcript. */
function descriptionOf(agentTranscript) {
  return load(String(agentTranscript).replace(/\.jsonl$/, '.meta.json'))?.description
}

/** Applies a Claude Code hook event; false when it changes nothing. */
export function applyHook(board, e) {
  const items = board.steps.flatMap(s => s.items)
  if (e.hook_event_name === 'PreToolUse' && e.tool_name === 'Skill') {
    // A skill a reviewer loads inside its own context is not a main step.
    if (e.agent_id) return false
    const item = items.find(i => i.kind === 'main' && i.skill === e.tool_input?.skill && isOpen(i))
    if (!item) return false
    finishMain(board, e.transcript_path)
    mark(item, 'working')
    return true
  }
  if (e.hook_event_name === 'PreToolUse' && e.tool_name === 'Agent') {
    const description = e.tool_input?.description || ''
    const item = items.find(i => isFanOut(i) && isOpen(i) && named(description, i))
    if (!item) return false
    finishMain(board, e.transcript_path)
    mark(item, 'working', description)
    return true
  }
  if (e.hook_event_name === 'SubagentStop') {
    const description = descriptionOf(e.agent_transcript_path)
    const working = items.filter(i => isFanOut(i) && i.status === 'working')
    // Without a description, parallel reviewers can't be told apart: the first one in order.
    const item = description ? working.find(i => named(description, i)) : working[0]
    if (!item) return false
    mark(item, 'done')
    const tokens = tokensOf(e.agent_transcript_path)
    if (tokens) item.tokens = tokens
    return true
  }
  return false
}

/** `set 3 human …` marks every item of step 3; `set 3.2 done` only its second item. */
export function setStep(board, ref, status, info) {
  const [s, i] = String(ref).split('.').map(Number)
  const step = board.steps[s - 1]
  if (!step) throw new Error(`no step ${s} (1–${board.steps.length})`)
  const items = i ? [step.items[i - 1]] : step.items
  if (!items[0]) throw new Error(`no item ${ref}`)
  for (const item of items) mark(item, status, info)
  return board
}

/**
 * Finishes the working main step and the waiting gate (`info` goes on them), then starts the
 * step after the last one that moved: a main step works, a gate waits for the human, a review or isolate item
 * stays `todo` until its dispatch. Answers that step, or null when the playbook is through.
 */
export function next(board, info) {
  for (const item of board.steps.flatMap(s => s.items)) {
    if ((item.kind === 'main' && item.status === 'working') || (item.kind === 'gate' && item.status === 'human'))
      mark(item, 'done', info)
  }
  const untouched = s => s.items.every(i => i.status === 'todo')
  // After the last step that moved, so a conditional step passed over stays behind.
  const last = board.steps.findLastIndex(s => !untouched(s))
  const step = board.steps.slice(last + 1).find(untouched)
  for (const item of step?.items || []) {
    if (item.kind === 'main') mark(item, 'working')
    if (item.kind === 'gate') mark(item, 'human')
  }
  return step || null
}

const STEP_MARK = { done: '✓', working: '▶', human: '▶', waiting: '▶', blocked: '✗', skipped: '–' }

/** One step as a line: `▶ 3. code review — `skill` · if: …`, parallel items joined by ∥. */
function line(board, step) {
  const n = board.steps.indexOf(step) + 1
  const live = step.items.find(i => i.status !== 'todo' && i.status !== 'done') || step.items[0]
  const allDone = step.items.every(i => ['done', 'skipped'].includes(i.status))
  const items = step.items.map(i =>
    [
      (i.kind === 'main' ? '' : `${KIND_ICONS[i.kind]} `) + i.label,
      i.skill ? ` — ${i.skill}` : '',
      i.cond ? ` · if: ${i.cond}` : '',
    ].join(''),
  )
  return `${allDone && live.status !== 'skipped' ? '✓' : STEP_MARK[live.status] || ' '} ${n}. ${items.join(' ∥ ')}`
}

const print = board => console.log(board.steps.map(s => line(board, s)).join('\n'))

/** Files a resumed session reads, in this order, before the next step. */
function handoffs(component) {
  return ['brief', 'plan', 'a11y-plan', 'findings']
    .map(k => join('docs', 'plans', 'components', `${component}-${k}.md`))
    .filter(p => existsSync(join(root, p)))
}

function boardLine() {
  console.log(
    process.env.ORCA_APP_VERSION
      ? 'board: live — Orca draws it in the Design System panel; keep it current with `next` / `set`'
      : 'board: written, no Orca to draw it — the steps above are the plan',
  )
}

function start(file, playbook, component) {
  const skill = join(root, '.claude', 'skills', playbook, 'SKILL.md')
  if (!existsSync(skill)) throw new Error(`no playbook at ${skill}`)
  const markdown = readFileSync(skill, 'utf8')
  // Display name: the description's first sentence ("Bug fix").
  const name = markdown.match(/^description:\s*(.+?)[.\n]/m)?.[1] || playbook
  const board = { playbook, icon: PLAYBOOK_ICONS[playbook] || '📘', name, component, steps: parsePlaybook(markdown) }
  mkdirSync(BOARDS, { recursive: true })
  for (const old of readdirSync(BOARDS, { withFileTypes: true }).filter(d => d.isFile())) {
    const path = join(BOARDS, old.name)
    // A component has one run: a restarted session's board replaces the one it left behind.
    if (Date.now() - statSync(path).mtimeMs > STALE_MS || load(path)?.component === component)
      rmSync(path, { force: true })
  }
  save(file, board)
  print(board)
  boardLine()
}

/** Moves `component`'s board to this session and prints where the run stands. */
function resume(file, component) {
  const from = existsSync(BOARDS)
    ? readdirSync(BOARDS)
        .filter(n => n.endsWith('.json'))
        .map(n => join(BOARDS, n))
        .find(p => load(p)?.component === component)
    : null
  if (!from) throw new Error(`no board for ${component}; run "start" first`)
  const board = load(from)
  if (from !== file) rmSync(from, { force: true })
  save(file, board)
  print(board)
  const files = handoffs(component)
  if (files.length) console.log(`read first: ${files.join(', ')}`)
  boardLine()
}

/** The graphify subcommands that answer a question (not update, hook-guard, install …). */
const LOOKUP =
  /(?:^|[;&|]\s*)graphify\s+(query|explain|path|def|callers|callees|chain|importers|tests|outline|section)\b/
/** Targets the graph does not cover: generated output, data, docs, logs. */
const NOT_CODE = /graphify-out|\.playbook|node_modules|(?:^|\/)dist\/|\.(?:json|md|mdx|lock|ya?ml|log|txt|png|svg)\b/
const isFile = p => /\.\w+$/.test(p) && !p.includes('*')
const words = text => (text.match(/'[^']*'|"[^"]*"|\S+/g) ?? []).map(w => w.replace(/^(['"])(.*)\1$/, '$2'))
/** A name the graph indexes (readGraph, ds-button, DsConfig), not a regex or a phrase. */
export const symbolOf = pattern => {
  const p = String(pattern ?? '').replace(/^\\b|\\b$/g, '')
  return /^[A-Za-z_$][\w$-]{2,}$/.test(p) ? p : null
}

/**
 * A content search over code that the graph could have answered: { pattern } or null. Left out: a grep
 * filtering another command's output, a search in one named file, and searches of non-code paths.
 * shortcut: shell parsing is a heuristic (quotes, first command only); good enough for a usage share.
 */
export function searchOf(e) {
  if (e.tool_name === 'Grep') {
    const { pattern = '', path = '', glob = '' } = e.tool_input ?? {}
    return NOT_CODE.test(`${path} ${glob}`) || isFile(path) ? null : { pattern: String(pattern) }
  }
  if (e.tool_name !== 'Bash') return null
  const m = String(e.tool_input?.command || '').match(/(?:^|[;&]\s*)(rg|grep|egrep|ag|find)\s+([^;&|]*)/)
  if (!m || /--help/.test(m[2]) || NOT_CODE.test(m[2])) return null
  const args = words(m[2])
  if (m[1] === 'find') {
    const at = args.findIndex(a => a === '-name' || a === '-iname')
    return at >= 0 && args[at + 1] ? { pattern: args[at + 1] } : null
  }
  const plain = []
  for (let n = 0; n < args.length; n++) {
    if (/^-[ABCmf]$/.test(args[n]))
      n++ // a flag that takes a value
    else if (args[n] === '-e') plain.push(args[++n])
    else if (!args[n].startsWith('-')) plain.push(args[n])
  }
  const [pattern, ...targets] = plain
  if (!pattern || (targets.length === 1 && isFile(targets[0]))) return null
  return { pattern }
}

/** One usage-log entry for a search/read tool call, or null: graphify lookup, code search, file read. */
export function usageOf(e) {
  if (e.hook_event_name !== 'PreToolUse') return null
  if (e.tool_name === 'Read') return { k: 'read', v: 2 }
  const graph = e.tool_name === 'Bash' && String(e.tool_input?.command || '').match(LOOKUP)
  if (graph) return { k: 'graph', c: graph[1], v: 2 }
  const search = searchOf(e)
  if (!search) return null
  const sym = symbolOf(search.pattern)
  return { k: 'raw', v: 2, ...(sym ? { sym } : {}) }
}

/**
 * The firmer hint for a symbol search: on the session's second symbol search with no graph lookup yet,
 * the exact graphify command for that name. Once per session: a repeat costs tokens and changes nothing.
 * `log` already holds this call's line. Null otherwise.
 */
export function nudgeOf(log, session, sym) {
  if (!sym) return null
  let searches = 0
  for (const text of log.split('\n')) {
    let l
    try {
      l = JSON.parse(text)
    } catch {
      continue
    }
    if (l.s !== session || l.v !== 2) continue
    if (l.k === 'graph') return null
    if (l.k === 'raw' && l.sym) searches++
  }
  if (searches !== 2) return null
  return `graphify: ${searches} searches for names this session and no graph lookup yet. For "${sym}", run \`graphify def ${sym}\` (where it is defined) or \`graphify callers ${sym}\` (who uses it): file:line answers in far fewer tokens. Use grep for literal text, not for names.`
}

/** The usage log is read whole on every Graph tab poll and name search: past this size it drops its older half. */
const LOG_MAX = 2 * 1024 * 1024
/** The newer half of a usage log, cut at a line start. */
export const newerHalf = text => text.slice(text.indexOf('\n', text.length / 2) + 1)

const WORKTREE = join(root, '.playbook', 'worktree.json')

/** The Worktree tab's to-dos in .playbook/worktree.json (the Orca worker writes the same file). */
export function todo(worktree, [sub, ...args]) {
  worktree.todos ??= []
  if (sub === 'list')
    return (
      worktree.todos
        .filter(t => t.status !== 'done')
        .map(t => `${t.id}. [${t.status}] ${t.text}`)
        .join('\n') || 'no open to-dos'
    )
  if (sub === 'add') {
    const text = args.join(' ').trim()
    if (!text) throw new Error('usage: todo add "<text>"')
    const id = Math.max(0, ...worktree.todos.map(t => t.id)) + 1
    worktree.todos.push({ id, text: text.slice(0, 1000), by: 'claude', status: 'todo', at: Date.now() })
    return `to-do ${id} added`
  }
  if (sub === 'done') {
    const item = worktree.todos.find(t => t.id === Number(args[0]))
    if (!item) throw new Error(`no to-do ${args[0]}`)
    item.status = 'done'
    return `to-do ${item.id} done`
  }
  throw new Error('usage: todo add "<text>" | todo done <id> | todo list')
}

/**
 * What a finished graphify call cost against what it points at: its answer's size, and the size of the
 * repo files it names (what Claude would read to learn the same). Null for any other call.
 * shortcut: counterfactual is "read those files whole", an upper bound; no way to see what Claude would really read.
 */
export function savedOf(e, dir) {
  if (e.hook_event_name !== 'PostToolUse' || e.tool_name !== 'Bash') return null
  const m = String(e.tool_input?.command || '').match(LOOKUP)
  if (!m) return null
  const r = e.tool_response
  const out = typeof r === 'string' ? r : [r?.stdout, r?.output].filter(Boolean).join('\n')
  const seen = new Set()
  let src = 0
  for (const [path] of out.matchAll(/(?:[\w.@-]+\/)+[\w.-]+\.\w+/g)) {
    // The answer's own header names graph.json; a Read stops near 100k characters anyway.
    if (seen.size >= 40 || seen.has(path) || path.startsWith('graphify-out/')) continue
    try {
      const st = statSync(join(dir, path))
      if (st.isFile()) (seen.add(path), (src += Math.min(st.size, 100000)))
    } catch {}
  }
  return { k: 'saved', c: m[1], out: out.length, src, f: [...seen].slice(0, 12) }
}

function main([cmd, ...args]) {
  if (cmd === 'todo') {
    const worktree = load(WORKTREE) ?? { summary: null, todos: [] }
    const out = todo(worktree, args)
    if (args[0] !== 'list') {
      mkdirSync(join(root, '.playbook'), { recursive: true })
      const tmp = `${WORKTREE}.${process.pid}.tmp`
      writeFileSync(tmp, JSON.stringify(worktree, null, 2))
      renameSync(tmp, WORKTREE)
    }
    return console.log(out)
  }

  if (cmd === 'hook') {
    // A hook must never break the session: no board or a foreign event is a no-op.
    try {
      const e = JSON.parse(readFileSync(0, 'utf8'))
      const use = usageOf(e) ?? savedOf(e, root)
      if (use) {
        mkdirSync(join(root, '.playbook'), { recursive: true })
        const log = join(root, '.playbook', 'graphify-usage.jsonl')
        appendFileSync(log, JSON.stringify({ t: Date.now(), s: e.session_id, ...use }) + '\n')
        // Read once and size the text read, not a separate stat (CodeQL js/file-system-race).
        let text = readFileSync(log, 'utf8')
        if (Buffer.byteLength(text) > LOG_MAX) {
          // shortcut: a line another session appends during the rewrite is lost; fine for usage counts
          const tmp = `${log}.${process.pid}.tmp`
          text = newerHalf(text)
          writeFileSync(tmp, text)
          renameSync(tmp, log)
        }
        const hint = use.sym && nudgeOf(text, e.session_id, use.sym)
        if (hint)
          console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: hint } }))
        return
      }
      const file = fileOf(e.session_id)
      withLock(file, () => {
        const board = load(file)
        if (board && applyHook(board, e)) save(file, board)
      })
    } catch {}
    return
  }

  const file = fileOf(process.env.CLAUDE_CODE_SESSION_ID)
  if (cmd === 'start') {
    const [playbook, component] = args
    if (!playbook || !component) throw new Error('usage: start <playbook> <component>')
    return start(file, playbook, component)
  }
  if (cmd === 'resume') {
    if (!args[0]) throw new Error('usage: resume <component>')
    return resume(file, args[0])
  }
  if (cmd === 'clear') return rmSync(file, { force: true })

  return withLock(file, () => {
    const board = load(file)
    if (!board) throw new Error(`no board at ${file}; run "start" or "resume" first`)
    if (cmd === 'set') return save(file, setStep(board, args[0], args[1], args.slice(2).join(' ')))
    if (cmd === 'next') {
      const step = next(board, args.join(' '))
      save(file, board)
      return console.log(step ? line(board, step) : 'playbook complete')
    }
    throw new Error(`unknown command "${cmd}" (start|next|set|resume|clear|hook|todo)`)
  })
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    main(process.argv.slice(2))
  } catch (err) {
    console.error(`board: ${err.message}`)
    process.exit(1)
  }
}
