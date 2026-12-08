#!/usr/bin/env node
// Writes this Claude session's DS-team board to <project>/.ds-team/boards/<session id>.json;
// the Orca plugin in this folder draws every board of the workspace. Steps come from the
// workflow's step line in docs/agents/ds-team.md.
//
//   node scripts/fellowship-board/board.mjs start B ds-progress-bar   # steps from AGENTS.md
//   node scripts/fellowship-board/board.mjs set 3 human "approve the plan"   # step 3, all items
//   node scripts/fellowship-board/board.mjs set 6.2 done                     # step 6, item 2
//   node scripts/fellowship-board/board.mjs clear
//   (stdin hook JSON) | node scripts/fellowship-board/board.mjs hook
// A dispatch covering several steps names them in its description: "reproduce + fix [steps 1-2]".
// A SendMessage to an agent that already returned reopens its step and adds to its time.
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const STATUSES = ['todo', 'working', 'waiting', 'human', 'done', 'blocked', 'skipped']

/** Step-line emoji (without variation selectors) → agent `name`. */
const EMOJI = {
  '👑': 'orchestrator',
  '⚔': 'architect',
  '🧙': 'component-engineer',
  '🧪': 'test-engineer',
  '🛡': 'a11y-expert',
  '🧝': 'token-engineer',
  '📜': 'documentation-engineer',
  '🧚': 'ux-designer',
  '🗺': 'issue-manager',
  '🐦‍⬛': 'magpie',
  '⛔': 'human',
}

/** Workflow letter → emoji, so a board is recognizable without remembering the letters. */
export const WORKFLOW_ICONS = {
  'A': '🏗️',
  'B': '🐛',
  'C': '✨',
  'D': '🎨',
  'E': '⚠️',
  'E′': '🗑️',
  'F': '🏷️',
  'G': '🪞',
  'H': '🔍',
  'I': '🛟',
  'J': '🚦',
  'K': '🧹',
  'L': '📝',
}

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd()
export const BOARDS = join(root, '.ds-team', 'boards')
/** Boards untouched this long are dropped on the next `start`: their session is long gone. */
const STALE_MS = 24 * 60 * 60 * 1000
/** One board per Claude session, so parallel sessions in one checkout never clash. */
const fileOf = session => join(BOARDS, `${session || 'default'}.json`)
const teamMd = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'docs', 'agents', 'ds-team.md')
const LOCK_STALE_MS = 10_000
const LOCK_WAIT_MS = 5_000

/** Reads workflow `letter`'s step line from ds-team.md markdown into `{ name, steps }`. */
export function parseWorkflow(markdown, letter) {
  for (const line of markdown.split('\n')) {
    const m = line.match(/^- \*\*(\S+) — ([^*]+?)(?::)?\*\*[^`]*`([^`]+)`/)
    if (!m || m[1] !== letter) continue
    let agent = 'orchestrator'
    const steps = m[3].split('→').map(step => ({
      items: step.split('∥').map(raw => {
        const text = raw.trim().replace(/\uFE0F/g, '')
        const emoji = Object.keys(EMOJI).find(e => text.startsWith(e))
        // An item without an emoji ("pr-body ∥ reply") belongs to the agent before it.
        if (emoji) agent = EMOJI[emoji]
        const action = (emoji ? text.slice(emoji.length) : text).trim()
        return { agent, action, status: 'todo', info: '', at: 0 }
      }),
    }))
    return { name: m[2].trim(), steps }
  }
  throw new Error(`workflow "${letter}" not found in docs/agents/ds-team.md`)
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
  // Write then rename so the Orca worker never reads half a file; a unique name per writer.
  const tmp = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`
  writeFileSync(tmp, JSON.stringify(board, null, 2))
  renameSync(tmp, file)
}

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

/** Runs `fn` while holding `<file>.lock`, so hooks that fire together read and write one after another. */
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
 * A subagent's tokens as Claude's Agent result counts them (`totalTokens`): input, cache and
 * output of its last reply. 0 when the transcript is missing or has no usage.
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

const STEPS_TAG = /\s*\[steps? ([\d.,\s-]+)\]/

/** "1-3, 5.2" → ['1', '2', '3', '5.2']. */
function expandRefs(list) {
  return list
    .split(',')
    .map(part => part.trim())
    .filter(Boolean)
    .flatMap(part => {
      const range = part.match(/^(\d+)\s*-\s*(\d+)$/)
      if (!range) return [part]
      const [from, to] = [Number(range[1]), Number(range[2])]
      return Array.from({ length: to - from + 1 }, (_, n) => String(from + n))
    })
}

function itemsOf(board, ref) {
  const [s, i] = String(ref).split('.').map(Number)
  const step = board.steps[s - 1]
  if (!step) return []
  return (i ? [step.items[i - 1]] : step.items).filter(Boolean)
}

/** "…/subagents/agent-a1b2c3.jsonl" → "a1b2c3", the id a later SendMessage addresses. */
const agentIdOf = transcript => transcript?.match(/agent-([^/.]+)\.jsonl$/)?.[1]

// Back to working with the time already spent kept, so the total covers every stretch of the agent.
function resume(entry, now) {
  entry.startedAt = now - Math.max(0, (entry.at || now) - (entry.startedAt || now))
  entry.at = now
}

/** Marks the items of `refs` working as one group of `agent`; null when the refs name no item. */
function startGroup(board, refs, agent, info, agentId) {
  const covered = refs.flatMap(ref => itemsOf(board, ref))
  if (!covered.length) return null
  board.groups ??= {}
  const id = `g${Object.keys(board.groups).length + 1}`
  const now = Date.now()
  board.groups[id] = { agent, refs, startedAt: now, at: now, ...(agentId && { agentId }) }
  for (const item of covered) {
    mark(item, 'working', info)
    delete item.startedAt
    delete item.agentId
    item.group = id
  }
  return id
}

/** Applies a Claude Code hook event; false when it changes nothing. */
export function applyHook(board, e) {
  const items = board.steps.flatMap(s => s.items)
  const groups = board.groups ?? {}
  if (e.hook_event_name === 'PreToolUse' && e.tool_name === 'Agent') {
    const agent = e.tool_input?.subagent_type
    const description = e.tool_input?.description || ''
    const tag = description.match(STEPS_TAG) || (e.tool_input?.prompt || '').match(STEPS_TAG)
    const info = description.replace(STEPS_TAG, '')
    if (tag && startGroup(board, expandRefs(tag[1]), agent, info)) return true
    const item = items.find(i => i.agent === agent && ['todo', 'waiting'].includes(i.status))
    if (!item) return false
    mark(item, 'working', info)
    // A fresh agent: nothing of an earlier dispatch on this item may route its stop.
    delete item.group
    delete item.agentId
    return true
  }
  // A SendMessage continues an agent that already returned. With `[steps …]` in it, the agent takes
  // those steps; without, its last step is working again, not done.
  if (e.hook_event_name === 'PreToolUse' && e.tool_name === 'SendMessage') {
    const to = e.tool_input?.to
    if (!to) return false
    const now = Date.now()
    const owners = [
      ...Object.entries(groups)
        .filter(([, g]) => g.agentId === to)
        .map(([groupId, g]) => ({ groupId, group: g, agent: g.agent, at: g.at || 0 })),
      ...items.filter(i => !i.group && i.agentId === to).map(i => ({ item: i, agent: i.agent, at: i.at || 0 })),
    ].sort((a, b) => b.at - a.at)
    const last = owners[0]
    if (!last) return false
    const tag = `${e.tool_input?.message || ''}\n${e.tool_input?.summary || ''}`.match(STEPS_TAG)
    if (tag) {
      // The step it came from stays done; the agent id moves to the new group.
      if (last.group) delete last.group.agentId
      else delete last.item.agentId
      if (startGroup(board, expandRefs(tag[1]), last.agent, '', to)) return true
      if (last.group) last.group.agentId = to
      else last.item.agentId = to
    }
    if (last.group) {
      const members = items.filter(i => i.group === last.groupId && i.status === 'done')
      if (!members.length) return false
      for (const member of members) {
        mark(member, 'working')
        delete member.startedAt
      }
      resume(last.group, now)
      return true
    }
    const item = last.item
    if (item.status !== 'done') return false
    const spent = { startedAt: item.startedAt, at: item.at }
    mark(item, 'working')
    Object.assign(item, spent)
    resume(item, now)
    return true
  }
  if (e.hook_event_name === 'SubagentStop' && e.agent_type) {
    const agentId = agentIdOf(e.agent_transcript_path)
    // A group belongs to the agent it was dispatched to, whatever agents its steps name.
    const ownerOf = i => (i.group ? groups[i.group] : i)
    const working = items.filter(i => i.status === 'working' && ownerOf(i)?.agent === e.agent_type)
    // Two agents of one type can run at once: the id picks a resumed one; a fresh one has no id yet.
    // Without a transcript there is no id to tell them apart, and closing some card beats a stuck one.
    const item = agentId
      ? (working.find(i => ownerOf(i).agentId === agentId) ?? working.find(i => !ownerOf(i).agentId))
      : (working.find(i => !ownerOf(i).agentId) ?? working[0])
    if (!item) return false
    const tokens = tokensOf(e.agent_transcript_path)
    const group = item.group && groups[item.group]
    if (group) {
      for (const member of items.filter(i => i.group === item.group && i.status === 'working')) mark(member, 'done')
      group.at = Date.now()
      if (tokens) group.tokens = tokens
      if (agentId) group.agentId = agentId
      return true
    }
    mark(item, 'done')
    if (tokens) item.tokens = tokens
    if (agentId) item.agentId = agentId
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

function main([cmd, ...args]) {
  if (cmd === 'hook') {
    // A hook must never break the session: no board or a foreign agent is a no-op, other errors only log.
    try {
      const e = JSON.parse(readFileSync(0, 'utf8'))
      const file = fileOf(e.session_id)
      withLock(file, () => {
        const board = load(file)
        if (board && applyHook(board, e)) save(file, board)
      })
    } catch (err) {
      console.error(`board hook: ${err.message}`)
    }
    return
  }

  const file = fileOf(process.env.CLAUDE_CODE_SESSION_ID)
  if (cmd === 'start') {
    const [workflow, component] = args
    if (!workflow || !component) throw new Error('usage: start <workflow> <component>')
    const { name, steps } = parseWorkflow(readFileSync(teamMd, 'utf8'), workflow)
    mkdirSync(BOARDS, { recursive: true })
    for (const old of readdirSync(BOARDS, { withFileTypes: true }).filter(d => d.isFile())) {
      const path = join(BOARDS, old.name)
      // A component has one run: a restarted session's board replaces the one it left behind.
      if (Date.now() - statSync(path).mtimeMs > STALE_MS || load(path)?.component === component)
        rmSync(path, { force: true })
    }
    withLock(file, () => save(file, { workflow, icon: WORKFLOW_ICONS[workflow], name, component, steps }))
    // The orchestrator reads this line to pick its board (docs/agents/ds-team.md → Status board).
    console.log(
      process.env.ORCA_APP_VERSION
        ? 'board: live — Orca draws it in the 🧱 Fellowship panel; keep it current with `set`'
        : 'board: written, but no Orca to draw it — print the markdown status board too',
    )
    return
  }
  if (cmd === 'clear') return withLock(file, () => rmSync(file, { force: true }))

  if (cmd === 'set') {
    return withLock(file, () => {
      const board = load(file)
      if (!board) throw new Error(`no board at ${file}; run "start" first`)
      save(file, setStep(board, args[0], args[1], args.slice(2).join(' ')))
    })
  }
  throw new Error(`unknown command "${cmd}" (start|set|clear|hook)`)
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    main(process.argv.slice(2))
  } catch (err) {
    console.error(`board: ${err.message}`)
    process.exit(1)
  }
}
