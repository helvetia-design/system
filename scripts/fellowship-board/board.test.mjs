// Run by `pnpm test:scripts` and `orca plugin test .` (node:test).
import assert from 'node:assert/strict'
import { execFile, execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { applyHook, parseWorkflow, setStep, WORKFLOW_ICONS } from './board.mjs'

const cli = new URL('./board.mjs', import.meta.url).pathname

const md = [
  '- **B — Bug fix:** `🧙 reproduce (red) → 🧙 fix (green) → 🧚 drift check → 🗺️ pr-body ∥ reply`',
  '- **E′ — Removal** (later major): `⛔ gate → 🧙 remove`',
].join('\n')

test('parses steps, parallel items and inherited agents from a step line', () => {
  const { name, steps } = parseWorkflow(md, 'B')
  assert.equal(name, 'Bug fix')
  assert.deepEqual(
    steps.map(s => s.items.map(i => `${i.agent}:${i.action}`)),
    [
      ['component-engineer:reproduce (red)'],
      ['component-engineer:fix (green)'],
      ['ux-designer:drift check'],
      ['issue-manager:pr-body', 'issue-manager:reply'],
    ],
  )
  assert.equal(parseWorkflow(md, 'E′').steps[0].items[0].agent, 'human')
  assert.throws(() => parseWorkflow(md, 'Z'))
})

test('dispatch takes the next open item of that agent; stop finishes it', () => {
  const board = { steps: parseWorkflow(md, 'B').steps }
  const items = board.steps.flatMap(s => s.items)
  const dispatch = {
    hook_event_name: 'PreToolUse',
    tool_name: 'Agent',
    tool_input: { subagent_type: 'component-engineer', description: 'red test' },
  }
  assert.ok(applyHook(board, dispatch))
  assert.equal(items[0].status, 'working')
  const { startedAt } = items[0]
  assert.ok(startedAt > 0)
  const transcript = join(mkdtempSync(join(tmpdir(), 'fellowship-')), 'agent.jsonl')
  const usage = { input_tokens: 2, cache_creation_input_tokens: 10, cache_read_input_tokens: 100, output_tokens: 5 }
  writeFileSync(transcript, [{ message: { usage } }, { attachment: {} }].map(l => JSON.stringify(l)).join('\n'))
  const stop = { hook_event_name: 'SubagentStop', agent_type: 'component-engineer', agent_transcript_path: transcript }
  assert.ok(applyHook(board, stop))
  assert.equal(items[0].status, 'done')
  assert.equal(items[0].startedAt, startedAt)
  assert.equal(items[0].tokens, 117)
  assert.ok(applyHook(board, dispatch))
  assert.equal(items[1].status, 'working')
  assert.equal(applyHook(board, { hook_event_name: 'PreToolUse', tool_name: 'Bash' }), false)
})

test('set marks a whole step or one item and refuses unknown refs and statuses', () => {
  const board = { steps: parseWorkflow(md, 'B').steps }
  setStep(board, '4.2', 'skipped')
  assert.deepEqual(
    board.steps[3].items.map(i => i.status),
    ['todo', 'skipped'],
  )
  setStep(board, 3, 'human', 'approve')
  assert.equal(board.steps[2].items[0].info, 'approve')
  assert.throws(() => setStep(board, 9, 'done'))
  assert.throws(() => setStep(board, 1, 'nope'))
})

test('each Claude session gets its own board, and hooks route by session_id', () => {
  const project = mkdtempSync(join(tmpdir(), 'fellowship-cli-'))
  const run = (session, args, input) =>
    execFileSync('node', [cli, ...args], {
      input,
      env: { ...process.env, CLAUDE_PROJECT_DIR: project, CLAUDE_CODE_SESSION_ID: session },
    })
  const read = session => JSON.parse(readFileSync(join(project, '.ds-team', 'boards', `${session}.json`), 'utf8'))

  run('s1', ['start', 'B', 'ds-progress-bar'])
  run('s2', ['start', 'C', 'ds-tag'])
  const dispatch = {
    hook_event_name: 'PreToolUse',
    tool_name: 'Agent',
    tool_input: { subagent_type: 'component-engineer' },
  }
  run('', ['hook'], JSON.stringify({ ...dispatch, session_id: 's2' }))

  assert.equal(read('s1').steps[0].items[0].status, 'todo')
  assert.equal(read('s2').component, 'ds-tag')
  assert.ok(
    read('s2')
      .steps.flatMap(s => s.items)
      .some(i => i.status === 'working'),
  )
  run('s1', ['clear'])
  assert.throws(() => read('s1'))

  run('s3', ['start', 'D', 'ds-tag'])
  assert.throws(() => read('s2'), 'same component: old session board replaced')
  assert.equal(read('s3').workflow, 'D')
})

test('hooks that fire together leave valid JSON with every update', async () => {
  const project = mkdtempSync(join(tmpdir(), 'fellowship-race-'))
  const env = { ...process.env, CLAUDE_PROJECT_DIR: project, CLAUDE_CODE_SESSION_ID: 'race' }
  execFileSync('node', [cli, 'start', 'C', 'ds-tag'], { env })
  const agents = [
    'test-engineer',
    'a11y-expert',
    'documentation-engineer',
    'token-engineer',
    'ux-designer',
    'issue-manager',
  ]
  await Promise.all(
    agents.map(
      agent =>
        new Promise((resolve, reject) => {
          const child = execFile('node', [cli, 'hook'], { env }, err => (err ? reject(err) : resolve()))
          child.stdin.end(
            JSON.stringify({
              hook_event_name: 'PreToolUse',
              tool_name: 'Agent',
              session_id: 'race',
              tool_input: { subagent_type: agent },
            }),
          )
        }),
    ),
  )
  const board = JSON.parse(readFileSync(join(project, '.ds-team', 'boards', 'race.json'), 'utf8'))
  const working = board.steps.flatMap(s => s.items).filter(i => i.status === 'working')
  assert.deepEqual(working.map(i => i.agent).sort(), [...agents].sort())
})

test('a dispatch that declares its steps marks all of them, with time and tokens once', () => {
  const board = { steps: parseWorkflow(md, 'B').steps }
  const items = board.steps.flatMap(s => s.items)
  const dispatch = {
    hook_event_name: 'PreToolUse',
    tool_name: 'Agent',
    tool_input: { subagent_type: 'component-engineer', description: 'red, green, drift [steps 1-3]' },
  }
  assert.ok(applyHook(board, dispatch))
  assert.deepEqual(
    items.map(i => i.status),
    ['working', 'working', 'working', 'todo', 'todo'],
  )
  assert.equal(items[0].info, 'red, green, drift')
  const transcript = join(mkdtempSync(join(tmpdir(), 'fellowship-')), 'agent.jsonl')
  writeFileSync(transcript, JSON.stringify({ message: { usage: { input_tokens: 40, output_tokens: 2 } } }))
  assert.ok(
    applyHook(board, {
      hook_event_name: 'SubagentStop',
      agent_type: 'component-engineer',
      agent_transcript_path: transcript,
    }),
  )
  assert.deepEqual(
    items.map(i => i.status),
    ['done', 'done', 'done', 'todo', 'todo'],
  )
  const groups = Object.values(board.groups)
  assert.equal(groups.length, 1)
  assert.equal(groups[0].tokens, 42)
  assert.deepEqual(groups[0].refs, ['1', '2', '3'])
  assert.ok(groups[0].startedAt > 0 && groups[0].at >= groups[0].startedAt)
  assert.equal(items.filter(i => i.tokens).length, 0, 'tokens live on the group, not on each step')
})

const teamMd = readFileSync(new URL('../../docs/agents/ds-team.md', import.meta.url), 'utf8')

test('every workflow in ds-team.md has an emoji', () => {
  const letters = [...teamMd.matchAll(/^- \*\*(\S+) — /gm)].map(m => m[1])
  assert.ok(letters.length > 10)
  assert.deepEqual(
    letters.filter(l => !WORKFLOW_ICONS[l]),
    [],
  )
})

test('each workflow command repeats its ds-team.md step line verbatim', () => {
  const stepLine = text => text.split('\n').find(line => /^- \*\*\S+ — /.test(line))
  for (const [command, letter] of [
    ['new', 'A'],
    ['fix', 'B'],
    ['feature', 'C'],
    ['figma', 'D'],
  ]) {
    const md = readFileSync(new URL(`../../.claude/commands/${command}.md`, import.meta.url), 'utf8')
    const line = stepLine(md)
    assert.ok(line, `${command}.md has no step line`)
    assert.ok(teamMd.split('\n').includes(line), `${command}.md step line differs from ds-team.md`)
    assert.equal(parseWorkflow(line, letter).steps.length, parseWorkflow(teamMd, letter).steps.length)
  }
})

test('a SendMessage to a returned agent reopens its step and keeps the time already spent', () => {
  const board = { steps: parseWorkflow(md, 'B').steps }
  const items = board.steps.flatMap(s => s.items)
  const transcript = join(mkdtempSync(join(tmpdir(), 'fellowship-')), 'agent-abc123.jsonl')
  writeFileSync(transcript, JSON.stringify({ message: { usage: { input_tokens: 40, output_tokens: 2 } } }))
  const stop = { hook_event_name: 'SubagentStop', agent_type: 'component-engineer', agent_transcript_path: transcript }
  const message = to => ({ hook_event_name: 'PreToolUse', tool_name: 'SendMessage', tool_input: { to } })

  applyHook(board, {
    hook_event_name: 'PreToolUse',
    tool_name: 'Agent',
    tool_input: { subagent_type: 'component-engineer', description: 'seam group 1' },
  })
  items[0].startedAt -= 60_000
  assert.ok(applyHook(board, stop))
  assert.equal(items[0].agentId, 'abc123')
  assert.equal(applyHook(board, message('someone-else')), false)

  assert.ok(applyHook(board, message('abc123')))
  assert.equal(items[0].status, 'working')
  assert.ok(items[0].at - items[0].startedAt >= 60_000, 'the first stretch still counts')
  writeFileSync(transcript, JSON.stringify({ message: { usage: { input_tokens: 90, output_tokens: 5 } } }))
  assert.ok(applyHook(board, stop))
  assert.equal(items[0].status, 'done')
  assert.equal(items[0].tokens, 95)
  assert.equal(items[1].status, 'todo', 'the continuation did not take the next step')
})

test('a SendMessage reopens every step of a group dispatch', () => {
  const board = { steps: parseWorkflow(md, 'B').steps }
  const items = board.steps.flatMap(s => s.items)
  const transcript = join(mkdtempSync(join(tmpdir(), 'fellowship-')), 'agent-def456.jsonl')
  writeFileSync(transcript, JSON.stringify({ message: { usage: { input_tokens: 1, output_tokens: 1 } } }))
  const stop = { hook_event_name: 'SubagentStop', agent_type: 'component-engineer', agent_transcript_path: transcript }
  applyHook(board, {
    hook_event_name: 'PreToolUse',
    tool_name: 'Agent',
    tool_input: { subagent_type: 'component-engineer', description: 'red, green [steps 1-2]' },
  })
  const [group] = Object.values(board.groups)
  group.startedAt -= 30_000
  applyHook(board, stop)
  assert.ok(applyHook(board, { hook_event_name: 'PreToolUse', tool_name: 'SendMessage', tool_input: { to: 'def456' } }))
  assert.deepEqual(
    items.slice(0, 2).map(i => i.status),
    ['working', 'working'],
  )
  assert.ok(group.at - group.startedAt >= 30_000)
  applyHook(board, stop)
  assert.deepEqual(
    items.slice(0, 2).map(i => i.status),
    ['done', 'done'],
  )
})

const transcriptOf = (id, usage = { input_tokens: 1, output_tokens: 1 }) => {
  const path = join(mkdtempSync(join(tmpdir(), 'fellowship-')), `agent-${id}.jsonl`)
  writeFileSync(path, JSON.stringify({ message: { usage } }))
  return path
}
const agentCall = (agent, description) => ({
  hook_event_name: 'PreToolUse',
  tool_name: 'Agent',
  tool_input: { subagent_type: agent, description },
})
const stopOf = (agent, id) => ({
  hook_event_name: 'SubagentStop',
  agent_type: agent,
  agent_transcript_path: transcriptOf(id),
})
const sendTo = (to, message = '') => ({
  hook_event_name: 'PreToolUse',
  tool_name: 'SendMessage',
  tool_input: { to, message },
})

test('a SendMessage with [steps …] moves the agent to those steps; its last step stays done', () => {
  const board = { steps: parseWorkflow(md, 'B').steps }
  const items = board.steps.flatMap(s => s.items)
  applyHook(board, agentCall('component-engineer', 'red test'))
  applyHook(board, stopOf('component-engineer', 'abc123'))
  assert.ok(applyHook(board, sendTo('abc123', 'now the fix [step 2]')))
  assert.deepEqual(
    items.slice(0, 2).map(i => i.status),
    ['done', 'working'],
  )
  assert.ok(applyHook(board, stopOf('component-engineer', 'abc123')))
  assert.deepEqual(
    items.slice(0, 2).map(i => i.status),
    ['done', 'done'],
  )
  // A later untagged message reopens the step it worked on last, not the first one.
  assert.ok(applyHook(board, sendTo('abc123', 'one more thing')))
  assert.deepEqual(
    items.slice(0, 2).map(i => i.status),
    ['done', 'working'],
  )
})

test('a plain dispatch on a step that was in a group drops the old group', () => {
  const board = { steps: parseWorkflow(md, 'B').steps }
  const items = board.steps.flatMap(s => s.items)
  applyHook(board, agentCall('component-engineer', 'red, green [steps 1-2]'))
  applyHook(board, stopOf('component-engineer', 'old111'))
  setStep(board, '2', 'waiting')
  applyHook(board, agentCall('component-engineer', 'green again'))
  assert.equal(items[1].group, undefined)
  assert.equal(items[1].agentId, undefined)
  assert.ok(applyHook(board, stopOf('component-engineer', 'new222')))
  assert.equal(items[1].status, 'done')
  assert.equal(items[1].agentId, 'new222')
  assert.equal(Object.values(board.groups)[0].agentId, 'old111')
})

test('a fresh agent that stops first does not take the card of a resumed one of its type', () => {
  const board = { steps: parseWorkflow(md, 'B').steps }
  const items = board.steps.flatMap(s => s.items)
  applyHook(board, agentCall('component-engineer', 'red test'))
  applyHook(board, stopOf('component-engineer', 'abc123'))
  applyHook(board, sendTo('abc123'))
  applyHook(board, agentCall('component-engineer', 'fix'))
  assert.deepEqual(
    items.slice(0, 2).map(i => i.status),
    ['working', 'working'],
  )
  assert.ok(applyHook(board, stopOf('component-engineer', 'fresh9')))
  assert.deepEqual(
    items.slice(0, 2).map(i => i.status),
    ['working', 'done'],
  )
  assert.equal(items[0].agentId, 'abc123')
  assert.equal(items[1].agentId, 'fresh9')
})

test('a group closes when its steps name another agent than the one dispatched', () => {
  const board = { steps: parseWorkflow(md, 'B').steps }
  const items = board.steps.flatMap(s => s.items)
  applyHook(board, agentCall('component-engineer', 'drift [step 3]'))
  assert.equal(items[2].status, 'working')
  assert.ok(applyHook(board, stopOf('component-engineer', 'abc123')))
  assert.equal(items[2].status, 'done')
})

test('a stop without a transcript still closes a card', () => {
  const board = { steps: parseWorkflow(md, 'B').steps }
  const items = board.steps.flatMap(s => s.items)
  applyHook(board, agentCall('component-engineer', 'red test'))
  applyHook(board, stopOf('component-engineer', 'abc123'))
  applyHook(board, sendTo('abc123'))
  assert.ok(applyHook(board, { hook_event_name: 'SubagentStop', agent_type: 'component-engineer' }))
  assert.equal(items[0].status, 'done')
})
