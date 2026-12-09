// Run by `orca plugin test .` (node:test).
import assert from 'node:assert/strict'
import { execFile, execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { applyHook, next, parsePlaybook, PLAYBOOK_ICONS, setStep } from './board.mjs'

const cli = new URL('./board.mjs', import.meta.url).pathname
const repo = new URL('../../', import.meta.url).pathname

const playbook = [
  '---',
  'name: fix',
  'description: Bug fix. Use when …',
  '---',
  '',
  '## Steps',
  '',
  '1. review: a11y — `ds-a11y-audit` · if: the report is an a11y defect',
  '2. fix (red → green) — `ds-component-modify`',
  '3. code review — `mattpocock-skills:code-review`',
  '4. review: tokens — `ds-tokens-audit` ∥ review: coverage — `ds-test-visual`',
  '5. isolate: figma drift — `ds-figma-review` · if: `<name>.figma.md` exists',
  '6. gate: approve drafts, then post',
  '',
  '## Notes',
  '',
  '1. not a step',
].join('\n')

/** A session transcript whose last reply used `n` tokens of context. */
function transcript(n) {
  const file = join(mkdtempSync(join(tmpdir(), 'fellowship-')), 'session.jsonl')
  const usage = { input_tokens: 1, cache_creation_input_tokens: 0, cache_read_input_tokens: n - 1, output_tokens: 0 }
  writeFileSync(file, [{ message: { usage } }, { attachment: {} }].map(l => JSON.stringify(l)).join('\n'))
  return file
}

test('parses kind, label, skill, condition and parallel items from ## Steps only', () => {
  const steps = parsePlaybook(playbook)
  assert.equal(steps.length, 6)
  assert.deepEqual(
    steps.map(s => s.items.map(i => [i.kind, i.label, i.skill, i.cond])),
    [
      [['review', 'a11y', 'ds-a11y-audit', 'the report is an a11y defect']],
      [['main', 'fix (red → green)', 'ds-component-modify', '']],
      [['main', 'code review', 'mattpocock-skills:code-review', '']],
      [
        ['review', 'tokens', 'ds-tokens-audit', ''],
        ['review', 'coverage', 'ds-test-visual', ''],
      ],
      [['isolate', 'figma drift', 'ds-figma-review', '`<name>.figma.md` exists']],
      [['gate', 'approve drafts, then post', '', '']],
    ],
  )
  assert.throws(() => parsePlaybook('# no steps'))
})

test('every playbook skill in the repo parses', () => {
  const skills = join(repo, '.claude', 'skills')
  const playbooks = readdirSync(skills).filter(d => {
    try {
      return readFileSync(join(skills, d, 'SKILL.md'), 'utf8').includes('\n## Steps\n')
    } catch {
      return false
    }
  })
  assert.equal(playbooks.length, 13, playbooks.join())
  for (const p of playbooks) {
    assert.ok(parsePlaybook(readFileSync(join(skills, p, 'SKILL.md'), 'utf8')).length > 3, p)
    assert.ok(PLAYBOOK_ICONS[p], `${p} has an icon`)
  }
})

test('a Skill call starts its main step and finishes the working one with the session context', () => {
  const board = { steps: parsePlaybook(playbook) }
  const [, fix, review] = board.steps.map(s => s.items[0])
  const skill = (name, extra) => ({
    hook_event_name: 'PreToolUse',
    tool_name: 'Skill',
    tool_input: { skill: name },
    transcript_path: transcript(42_000),
    ...extra,
  })
  assert.ok(applyHook(board, skill('ds-component-modify')))
  assert.equal(fix.status, 'working')
  assert.ok(fix.startedAt > 0)
  // A skill a step loads on the way (tdd) changes nothing; nor does one run inside a subagent.
  assert.equal(applyHook(board, skill('mattpocock-skills:tdd')), false)
  assert.equal(applyHook(board, skill('mattpocock-skills:code-review', { agent_id: 'a1' })), false)
  assert.ok(applyHook(board, skill('mattpocock-skills:code-review')))
  assert.equal(fix.status, 'done')
  assert.equal(fix.tokens, 42_000)
  assert.equal(board.tokens, 42_000)
  assert.equal(review.status, 'working')
})

test('a dispatch starts the review item its description names; its stop finishes that one', () => {
  const board = { steps: parsePlaybook(playbook) }
  const [tokens, coverage] = board.steps[3].items
  board.steps[2].items[0].status = 'working'
  const dispatch = d => ({
    hook_event_name: 'PreToolUse',
    tool_name: 'Agent',
    tool_input: { subagent_type: 'reviewer', description: d },
    transcript_path: transcript(80_000),
  })
  assert.ok(applyHook(board, dispatch('Coverage review ds-tag')))
  assert.ok(applyHook(board, dispatch('tokens audit ds-tag')))
  assert.equal(board.steps[2].items[0].status, 'done', 'the main step before a review is finished')
  assert.equal(applyHook(board, dispatch('Explore the repo')), false)
  assert.deepEqual([tokens.status, coverage.status], ['working', 'working'])

  // SubagentStop carries no description: it is read from the transcript's .meta.json.
  const dir = mkdtempSync(join(tmpdir(), 'fellowship-'))
  const agent = join(dir, 'agent-x.jsonl')
  writeFileSync(agent, JSON.stringify({ message: { usage: { input_tokens: 7 } } }))
  writeFileSync(join(dir, 'agent-x.meta.json'), JSON.stringify({ description: 'Coverage review ds-tag' }))
  assert.ok(applyHook(board, { hook_event_name: 'SubagentStop', agent_type: 'reviewer', agent_transcript_path: agent }))
  assert.deepEqual([tokens.status, coverage.status], ['working', 'done'])
  assert.equal(coverage.tokens, 7)
  // No meta: the first working review item.
  assert.ok(applyHook(board, { hook_event_name: 'SubagentStop', agent_type: 'reviewer', agent_transcript_path: 'x' }))
  assert.equal(tokens.status, 'done')
})

test('next finishes the active step and starts the first untouched one; a gate waits for the human', () => {
  const board = { steps: parsePlaybook(playbook) }
  setStep(board, 1, 'skipped')
  assert.equal(next(board).items[0].label, 'fix (red → green)')
  assert.equal(board.steps[1].items[0].status, 'working')
  next(board, 'repro')
  assert.equal(board.steps[1].items[0].status, 'done')
  assert.equal(board.steps[1].items[0].info, 'repro')
  setStep(board, 3, 'done')
  setStep(board, 4, 'done')
  setStep(board, 5, 'skipped')
  next(board)
  assert.equal(board.steps[5].items[0].status, 'human')
  assert.equal(next(board), null)
  assert.equal(board.steps[5].items[0].status, 'done')
})

test('set marks a whole step or one item and refuses unknown refs and statuses', () => {
  const board = { steps: parsePlaybook(playbook) }
  setStep(board, '4.2', 'skipped')
  assert.deepEqual(
    board.steps[3].items.map(i => i.status),
    ['todo', 'skipped'],
  )
  setStep(board, 6, 'human', 'approve')
  assert.equal(board.steps[5].items[0].info, 'approve')
  assert.throws(() => setStep(board, 9, 'done'))
  assert.throws(() => setStep(board, 1, 'nope'))
})

test('each Claude session gets its own board, hooks route by session_id, resume moves a board', () => {
  const project = mkdtempSync(join(tmpdir(), 'fellowship-cli-'))
  mkdirSync(join(project, '.claude', 'skills', 'fix'), { recursive: true })
  writeFileSync(join(project, '.claude', 'skills', 'fix', 'SKILL.md'), playbook)
  const run = (session, args, input) =>
    execFileSync('node', [cli, ...args], {
      input,
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PROJECT_DIR: project, CLAUDE_CODE_SESSION_ID: session, ORCA_APP_VERSION: '' },
    })
  const path = session => join(project, '.ds-team', 'boards', `${session}.json`)
  const read = session => JSON.parse(readFileSync(path(session), 'utf8'))

  assert.match(run('s1', ['start', 'fix', 'ds-progress-bar']), /6\. ⛔ approve drafts/)
  run('s2', ['start', 'fix', 'ds-tag'])
  const skill = { hook_event_name: 'PreToolUse', tool_name: 'Skill', tool_input: { skill: 'ds-component-modify' } }
  run('', ['hook'], JSON.stringify({ ...skill, session_id: 's2' }))
  assert.equal(read('s1').steps[1].items[0].status, 'todo')
  assert.equal(read('s2').steps[1].items[0].status, 'working')
  assert.equal(read('s2').playbook, 'fix')

  const out = run('s3', ['resume', 'ds-tag'])
  assert.match(out, /▶ 2\. fix \(red → green\)/)
  assert.throws(() => read('s2'), 'the old session file is gone')
  assert.equal(read('s3').component, 'ds-tag')
  assert.match(run('s3', ['next']), /3\. code review/)

  run('s1', ['clear'])
  assert.throws(() => read('s1'))
  run('s4', ['start', 'fix', 'ds-tag'])
  assert.throws(() => read('s3'), 'same component: old session board replaced')
})

test('hooks that fire together leave valid JSON with every update', async () => {
  const project = mkdtempSync(join(tmpdir(), 'fellowship-lock-'))
  mkdirSync(join(project, '.claude', 'skills', 'fix'), { recursive: true })
  writeFileSync(join(project, '.claude', 'skills', 'fix', 'SKILL.md'), playbook)
  const env = { ...process.env, CLAUDE_PROJECT_DIR: project, CLAUDE_CODE_SESSION_ID: 's1', ORCA_APP_VERSION: '' }
  execFileSync('node', [cli, 'start', 'fix', 'ds-tag'], { env })
  execFileSync('node', [cli, 'set', '3', 'working'], { env })
  // Six reviewer stops at once: two for the real items, four foreign ones that change nothing.
  const dir = mkdtempSync(join(tmpdir(), 'fellowship-'))
  const stops = ['tokens audit', 'coverage review', 'x', 'y', 'z', 'w'].map((d, i) => {
    const agent = join(dir, `agent-${i}.jsonl`)
    writeFileSync(agent, JSON.stringify({ message: { usage: { input_tokens: 5 } } }))
    writeFileSync(join(dir, `agent-${i}.meta.json`), JSON.stringify({ description: d }))
    return agent
  })
  for (const d of ['tokens audit', 'coverage review'])
    execFileSync('node', [cli, 'hook'], {
      env,
      input: JSON.stringify({
        hook_event_name: 'PreToolUse',
        tool_name: 'Agent',
        session_id: 's1',
        tool_input: { subagent_type: 'reviewer', description: d },
      }),
    })
  await Promise.all(
    stops.map(
      agent =>
        new Promise((resolve, reject) => {
          const child = execFile('node', [cli, 'hook'], { env }, err => (err ? reject(err) : resolve()))
          child.stdin.end(
            JSON.stringify({
              hook_event_name: 'SubagentStop',
              session_id: 's1',
              agent_type: 'reviewer',
              agent_transcript_path: agent,
            }),
          )
        }),
    ),
  )
  const board = JSON.parse(readFileSync(join(project, '.ds-team', 'boards', 's1.json'), 'utf8'))
  assert.deepEqual(
    board.steps[3].items.map(i => [i.status, i.tokens]),
    [
      ['done', 5],
      ['done', 5],
    ],
  )
  assert.deepEqual(readdirSync(join(project, '.ds-team', 'boards')), ['s1.json'], 'no lock or tmp left behind')
})
