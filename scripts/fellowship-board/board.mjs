#!/usr/bin/env node
// Writes this Claude session's DS-team board to <project>/.ds-team/boards/<session id>.json;
// the Orca plugin in this folder draws every board of the workspace. Steps come from the
// playbook skill's `## Steps` list (.claude/skills/<playbook>/SKILL.md).
//
//   node scripts/fellowship-board/board.mjs start ds-fix ds-progress-bar
//   node scripts/fellowship-board/board.mjs next ["what the finished step left"]
//   node scripts/fellowship-board/board.mjs set 3 skipped "no token needed"   # step 3, all items
//   node scripts/fellowship-board/board.mjs set 11.2 done                      # step 11, item 2
//   node scripts/fellowship-board/board.mjs resume ds-progress-bar             # after /clear
//   node scripts/fellowship-board/board.mjs clear
//   (stdin hook JSON) | node scripts/fellowship-board/board.mjs hook
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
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
export const BOARDS = join(root, '.ds-team', 'boards')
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
      ? 'board: live — Orca draws it in the 🧱 Fellowship panel; keep it current with `next` / `set`'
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

function main([cmd, ...args]) {
  if (cmd === 'hook') {
    // A hook must never break the session: no board or a foreign event is a no-op.
    try {
      const e = JSON.parse(readFileSync(0, 'utf8'))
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
    throw new Error(`unknown command "${cmd}" (start|next|set|resume|clear|hook)`)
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
