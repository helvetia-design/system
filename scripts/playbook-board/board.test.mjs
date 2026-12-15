// Run by `orca plugin test .` (node:test).
import assert from 'node:assert/strict'
import { execFile, execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { stillOurs, urlOf } from './serve.mjs'
import { fileURLToPath } from 'node:url'
import {
  applyHook,
  newerHalf,
  next,
  nudgeOf,
  parsePlaybook,
  PLAYBOOK_ICONS,
  preflight,
  savedOf,
  setStep,
  stopReason,
  CLEAR_AT,
  CLEAR_AT_PHASE,
  todo,
  usageOf,
} from './board.mjs'

// fileURLToPath, not URL.pathname: on Windows pathname is '/C:/…', which Node reads as 'C:\C:\…'
const cli = fileURLToPath(new URL('./board.mjs', import.meta.url))
const repo = fileURLToPath(new URL('../../', import.meta.url))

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
  '5. isolate: figma review — `ds-figma-review` · if: `<name>.figma.md` exists',
  '6. gate: approve drafts, then post',
  '',
  '## Notes',
  '',
  '1. not a step',
].join('\n')

/** A session transcript whose last reply used `n` tokens of context. */
function transcript(n) {
  const file = join(mkdtempSync(join(tmpdir(), 'playbook-')), 'session.jsonl')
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
      [['isolate', 'figma review', 'ds-figma-review', '`<name>.figma.md` exists']],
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
  assert.equal(playbooks.length, 14, playbooks.join())
  for (const p of playbooks) {
    assert.ok(parsePlaybook(readFileSync(join(skills, p, 'SKILL.md'), 'utf8')).length > 3, p)
    assert.ok(PLAYBOOK_ICONS[p], `${p} has an icon`)
  }
})

test('every playbook holds to the playbook rules: real skills, labels not numbers, shared run, short', () => {
  const skills = join(repo, '.claude', 'skills')
  const playbooks = readdirSync(skills).filter(d => {
    try {
      return readFileSync(join(skills, d, 'SKILL.md'), 'utf8').includes('\n## Steps\n')
    } catch {
      return false
    }
  })
  for (const p of playbooks) {
    const md = readFileSync(join(skills, p, 'SKILL.md'), 'utf8')
    const items = parsePlaybook(md).flatMap(s => s.items)
    for (const { skill } of items.filter(i => i.skill && !i.skill.includes(':')))
      assert.ok(existsSync(join(skills, skill, 'SKILL.md')), `${p}: no skill ${skill}`)
    for (const { cond } of items) assert.doesNotMatch(cond, /\bsteps? \d/i, `${p}: if: names a step number`)
    const prose = md.split('\n## Steps\n')[0] + (md.split('\n## Notes\n')[1] || '')
    assert.doesNotMatch(prose, /\b(steps?|gates?) \d/i, `${p}: prose names a step number`)
    assert.match(md, /^!`cat "\$\{CLAUDE_PROJECT_DIR\}\/docs\/agents\/playbook-run\.md"`$/m, `${p}: shared run`)
    assert.match(md, /^allowed-tools: Bash\(cat:\*\)$/m, `${p}: allowed-tools for the shared run`)
    assert.match(md, /^description: Use /m, `${p}: description leads with when to use it`)
    assert.ok(md.trimEnd().split('\n').length <= 80, `${p}: over 80 lines`)
  }
  assert.ok(existsSync(join(repo, 'docs', 'agents', 'playbook-run.md')))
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
  const dir = mkdtempSync(join(tmpdir(), 'playbook-'))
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

test('a skill reloaded mid-step does not jump to a later step with the same skill', () => {
  const board = { steps: parsePlaybook('## Steps\n\n1. implement — `m`\n2. tests — `t`\n3. repair — `m`\n') }
  const load = skill => applyHook(board, { hook_event_name: 'PreToolUse', tool_name: 'Skill', tool_input: { skill } })
  assert.ok(load('m'))
  assert.equal(load('m'), false)
  assert.deepEqual(
    board.steps.map(s => s.items[0].status),
    ['working', 'todo', 'todo'],
  )
  load('t')
  assert.ok(load('m'), 'after another step, the same skill starts the repair')
  assert.deepEqual(
    board.steps.map(s => s.items[0].status),
    ['done', 'done', 'working'],
  )
})

test('set takes a step label, the kind-prefixed one first', () => {
  const board = {
    steps: parsePlaybook('## Steps\n\n1. plan — `p`\n2. review: plan — `r` ∥ review: tokens — `t`\n3. repair — `m`\n'),
  }
  setStep(board, 'repair', 'skipped', 'clean')
  setStep(board, 'review: plan', 'done')
  setStep(board, 'plan', 'done')
  setStep(board, 'tokens', 'skipped')
  assert.deepEqual(
    board.steps.flatMap(s => s.items.map(i => i.status)),
    ['done', 'done', 'skipped', 'skipped'],
  )
  assert.throws(() => setStep(board, 'nope', 'done'), /names 0 items/)
})

test('set takes a step range', () => {
  const board = { steps: parsePlaybook(playbook) }
  setStep(board, '1-3', 'skipped', 'plan exists')
  assert.deepEqual(
    board.steps.slice(0, 4).map(s => s.items[0].status),
    ['skipped', 'skipped', 'skipped', 'todo'],
  )
  assert.throws(() => setStep(board, '5-9', 'done'))
})

test('set takes a phase, so a playbook can skip one without naming step numbers', () => {
  const board = {
    steps: parsePlaybook('## Steps\n\n### Plan\n\n1. grill\n2. gate: approve\n\n### Build\n\n3. implement\n'),
  }
  setStep(board, 'phase:Plan', 'skipped', 'plan exists')
  assert.deepEqual(
    board.steps.map(s => s.items[0].status),
    ['skipped', 'skipped', 'todo'],
  )
  assert.throws(() => setStep(board, 'phase:Ship', 'done'))
})

test('ds-rules.md and playbook-run.md name only skills that exist', () => {
  const skills = join(repo, '.claude', 'skills')
  for (const doc of ['ds-rules.md', 'playbook-run.md']) {
    const names =
      readFileSync(join(repo, 'docs', 'agents', doc), 'utf8').match(
        /`ds-(?:component|a11y|tokens|test|docs|figma|github|ci|design|issue)-[a-z0-9*-]+`/g,
      ) ?? []
    for (const name of new Set(names.map(n => n.slice(1, -1))))
      assert.ok(
        existsSync(join(skills, name, 'SKILL.md')) || name === 'ds-figma-*' || name === 'ds-github-*',
        `${doc}: no skill ${name}`,
      )
  }
})

test('next stamps the context size; a Skill load restarts the clock of the step next started', () => {
  const board = { steps: parsePlaybook(playbook) }
  setStep(board, 1, 'skipped')
  const fix = next(board).items[0]
  fix.startedAt = 1
  assert.ok(
    applyHook(board, {
      hook_event_name: 'PreToolUse',
      tool_name: 'Skill',
      tool_input: { skill: 'ds-component-modify' },
    }),
  )
  assert.equal(fix.status, 'working')
  assert.ok(fix.startedAt > 1, 'clock restarted at the skill load')
  // A second load of the same skill mid-step changes nothing.
  assert.equal(
    applyHook(board, {
      hook_event_name: 'PreToolUse',
      tool_name: 'Skill',
      tool_input: { skill: 'ds-component-modify' },
    }),
    false,
  )
  next(board, '', 55_000)
  assert.equal(fix.tokens, 55_000)
  assert.equal(board.tokens, 55_000)
})

test('the Stop hook keeps a run going until a gate, once per board state', () => {
  const board = { playbook: 'ds-fix', steps: parsePlaybook(playbook) }
  // Not started: step 1 is next.
  assert.match(stopReason(board), /step 1 \(a11y\) is next/)
  // Same state again: let the turn end, a stuck run must reach the human.
  assert.equal(stopReason(board), null)
  setStep(board, 1, 'skipped')
  next(board)
  assert.match(stopReason(board), /finish step 2/)
  // A main step marked human (a question) lets the turn end.
  setStep(board, 2, 'human', 'which variant?')
  assert.equal(stopReason(board), null)
  setStep(board, 2, 'done')
  setStep(board, '4.1', 'working')
  assert.equal(stopReason(board), null, 'reviewers running: their notification wakes the session')
  setStep(board, 3, 'done')
  setStep(board, 4, 'done')
  setStep(board, 5, 'skipped')
  assert.equal(stopReason(board), null, 'only a gate is left')
  next(board)
  assert.equal(stopReason(board), null, 'a gate waits for the human')
  next(board)
  assert.equal(stopReason(board), null, 'playbook through')
})

test('over CLEAR_AT, next leaves the next step unstarted and the turn may end for a /clear', () => {
  const board = { playbook: 'ds-fix', steps: parsePlaybook(playbook) }
  setStep(board, 1, 'skipped')
  next(board)
  next(board, '', CLEAR_AT + 1)
  assert.equal(board.clear, true)
  assert.equal(board.steps[2].items[0].status, 'todo', 'left for the next session')
  assert.equal(stopReason(board), null)
})

test('### headings group steps into phases; a phase boundary is a checkpoint from CLEAR_AT_PHASE', () => {
  const board = {
    steps: parsePlaybook('## Steps\n\n### Build\n\n1. a — `x`\n2. b — `y`\n\n### Ship\n\n3. c — `z`\n'),
  }
  assert.deepEqual(
    board.steps.map(s => s.phase),
    ['Build', 'Build', 'Ship'],
  )
  next(board)
  next(board, '', CLEAR_AT_PHASE + 1)
  assert.equal(board.clear, undefined, 'same phase: under CLEAR_AT')
  next(board, '', CLEAR_AT_PHASE + 1)
  assert.equal(board.clear, true, 'Build → Ship')
  next(board, '', 1000)
  assert.equal(board.clear, undefined, 'recomputed on every next')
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
  const project = mkdtempSync(join(tmpdir(), 'playbook-cli-'))
  mkdirSync(join(project, '.claude', 'skills', 'fix'), { recursive: true })
  writeFileSync(join(project, '.claude', 'skills', 'fix', 'SKILL.md'), playbook)
  const run = (session, args, input) =>
    execFileSync('node', [cli, ...args], {
      input,
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PROJECT_DIR: project, CLAUDE_CODE_SESSION_ID: session, ORCA_APP_VERSION: '' },
    })
  const path = session => join(project, '.playbook', 'boards', `${session}.json`)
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
  assert.match(out, /playbook: \.claude\/skills\/fix\/SKILL\.md/)
  assert.throws(() => read('s2'), 'the old session file is gone')
  assert.equal(read('s3').component, 'ds-tag')
  assert.match(run('s3', ['next']), /3\. code review/)

  run('s1', ['clear'])
  assert.throws(() => read('s1'))
  run('s4', ['start', 'fix', 'ds-tag'])
  assert.throws(() => read('s3'), 'same component: old session board replaced')
})

test('hooks that fire together leave valid JSON with every update', async () => {
  const project = mkdtempSync(join(tmpdir(), 'playbook-lock-'))
  mkdirSync(join(project, '.claude', 'skills', 'fix'), { recursive: true })
  writeFileSync(join(project, '.claude', 'skills', 'fix', 'SKILL.md'), playbook)
  const env = { ...process.env, CLAUDE_PROJECT_DIR: project, CLAUDE_CODE_SESSION_ID: 's1', ORCA_APP_VERSION: '' }
  execFileSync('node', [cli, 'start', 'fix', 'ds-tag'], { env })
  execFileSync('node', [cli, 'set', '3', 'working'], { env })
  // Six reviewer stops at once: two for the real items, four foreign ones that change nothing.
  const dir = mkdtempSync(join(tmpdir(), 'playbook-'))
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
  const board = JSON.parse(readFileSync(join(project, '.playbook', 'boards', 's1.json'), 'utf8'))
  assert.deepEqual(
    board.steps[3].items.map(i => [i.status, i.tokens]),
    [
      ['done', 5],
      ['done', 5],
    ],
  )
  assert.deepEqual(readdirSync(join(project, '.playbook', 'boards')), ['s1.json'], 'no lock or tmp left behind')
})

test('usageOf counts graphify lookups and the code searches the graph could have answered', () => {
  const bash = command => usageOf({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command } })
  const grep = tool_input => usageOf({ hook_event_name: 'PreToolUse', tool_name: 'Grep', tool_input })
  assert.deepEqual(bash('graphify query "x"'), { k: 'graph', c: 'query', v: 2 })
  assert.deepEqual(bash('cd a && graphify callers Foo --depth 3'), { k: 'graph', c: 'callers', v: 2 })
  assert.equal(bash('graphify update .'), null)
  // Searches over code; a name is kept for the nudge.
  assert.deepEqual(bash('rg readGraph src'), { k: 'raw', v: 2, sym: 'readGraph' })
  assert.deepEqual(bash('cd x && grep -rn -A 3 "graph\\." src'), { k: 'raw', v: 2 })
  assert.deepEqual(bash("grep -rn '\\bds-button\\b' packages/core/src/*.tsx"), { k: 'raw', v: 2, sym: 'ds-button' })
  assert.deepEqual(bash('find . -name "button*.tsx"'), { k: 'raw', v: 2 })
  assert.deepEqual(grep({ pattern: 'DsConfig', path: 'packages' }), { k: 'raw', v: 2, sym: 'DsConfig' })
  // Not questions for the graph: output filters, one named file, non-code paths, listings, help.
  assert.equal(bash('ls | grep x'), null)
  assert.equal(bash('orca --help 2>&1 | grep -i browser'), null)
  assert.equal(bash('grep -n ".check" src/panel.html'), null)
  assert.equal(bash('grep -rn hook-guard .claude/settings.json'), null)
  assert.equal(bash('rg foo graphify-out/'), null)
  assert.equal(bash('find . -type f'), null)
  assert.equal(grep({ pattern: 'x', path: 'src/panel.html' }), null)
  assert.equal(grep({ pattern: 'x', glob: '**/*.md' }), null)
  assert.equal(usageOf({ hook_event_name: 'PreToolUse', tool_name: 'Glob', tool_input: { pattern: '**/*.ts' } }), null)
  assert.equal(bash('pnpm test'), null)
  assert.deepEqual(usageOf({ hook_event_name: 'PreToolUse', tool_name: 'Read' }), { k: 'read', v: 2 })
  assert.equal(usageOf({ hook_event_name: 'PostToolUse', tool_name: 'Read' }), null)
})

test('nudgeOf names the graphify command once, on the second name search of a session without a lookup', () => {
  const line = l => JSON.stringify({ t: 1, v: 2, ...l })
  const one = line({ s: 'a', k: 'raw', sym: 'Foo' })
  assert.equal(nudgeOf(one, 'a', 'Foo'), null)
  const two = [one, line({ s: 'b', k: 'raw', sym: 'X' }), line({ s: 'a', k: 'raw', sym: 'Bar' })].join('\n')
  assert.match(nudgeOf(two, 'a', 'Bar'), /2 searches .* `graphify def Bar`/)
  assert.equal(nudgeOf(two + '\n' + line({ s: 'a', k: 'graph', c: 'def' }), 'a', 'Bar'), null)
  // The third search stays quiet: one nudge per session.
  assert.equal(nudgeOf(two + '\n' + line({ s: 'a', k: 'raw', sym: 'Baz' }), 'a', 'Baz'), null)
  // Lines from before the v2 classifier and literal searches do not count.
  assert.equal(
    nudgeOf([JSON.stringify({ s: 'a', k: 'raw', sym: 'Foo' }), line({ s: 'a', k: 'raw' }), one].join('\n'), 'a', 'Foo'),
    null,
  )
  assert.equal(nudgeOf(two, 'a', null), null)
})

test('newerHalf keeps the newer lines of the usage log, whole', () => {
  assert.equal(newerHalf('aa\nbb\ncc\ndd\n'), 'dd\n')
  assert.equal(newerHalf('aaaa\nb\n'), 'b\n')
})

test('todo adds, finishes and lists the Worktree tab to-dos as Claude', () => {
  const worktree = { summary: null, todos: [{ id: 1, text: 'mine', by: 'you', status: 'todo', at: 1 }] }
  assert.equal(todo(worktree, ['add', 'rename', 'ids']), 'to-do 2 added')
  assert.deepEqual([worktree.todos[1].text, worktree.todos[1].by], ['rename ids', 'claude'])
  assert.equal(todo(worktree, ['done', '1']), 'to-do 1 done')
  assert.equal(todo(worktree, ['list']), '2. [todo] rename ids')
  assert.equal(
    todo(worktree, ['add', 'Dot target', '--notes', 'fails 2.5.8', '--kind=a11y', '--prio', 'high']),
    'to-do 3 added',
  )
  assert.deepEqual(
    [worktree.todos[2].text, worktree.todos[2].notes, worktree.todos[2].kind, worktree.todos[2].prio],
    ['Dot target', 'fails 2.5.8', 'a11y', 'high'],
  )
  assert.equal(todo(worktree, ['list']), '3. [todo] a11y · high — Dot target\n2. [todo] rename ids')
  assert.throws(() => todo(worktree, ['done', '9']))
  assert.throws(() => todo(worktree, ['add']))
  assert.throws(() => todo(worktree, ['add', 'x'.repeat(81)]), /at most 80/)
  assert.throws(() => todo(worktree, ['add', 'x', '--kind', 'nope']))
  assert.throws(() => todo(worktree, ['add', 'x', '--size', 'big']))
})

test('savedOf sizes a graphify answer and the repo files it names, and ignores other calls', () => {
  const dir = mkdtempSync(join(tmpdir(), 'saved-'))
  mkdirSync(join(dir, 'src'))
  writeFileSync(join(dir, 'src', 'a.ts'), 'x'.repeat(1000))
  const post = (command, stdout) => ({
    hook_event_name: 'PostToolUse',
    tool_name: 'Bash',
    tool_input: { command },
    tool_response: { stdout },
  })
  const out = 'NODE A [src=src/a.ts loc=L1]\nsee src/a.ts:12 and src/missing.ts and https://x.dev/y.html'
  assert.deepEqual(savedOf(post('graphify query "a"', out), dir), {
    k: 'saved',
    c: 'query',
    out: out.length,
    src: 1000,
    f: ['src/a.ts'],
  })
  assert.equal(savedOf(post('pnpm test', out), dir), null)
  assert.equal(savedOf({ ...post('graphify query a', out), hook_event_name: 'PreToolUse' }, dir), null)
})

test('preflight refuses a checkout without node_modules and names a busy dev-server port', () => {
  const project = mkdtempSync(join(tmpdir(), 'playbook-preflight-'))
  const withServer = 'Then start the dev server once: `pnpm start:test` (port 4000).'
  assert.deepEqual(
    preflight(project, withServer, () => false),
    {},
  )
  writeFileSync(join(project, 'package.json'), '{}')
  assert.match(preflight(project, withServer, () => false).error, /pnpm install --frozen-lockfile/)
  mkdirSync(join(project, 'node_modules'))
  assert.deepEqual(
    preflight(project, withServer, () => false),
    {},
  )
  assert.match(preflight(project, withServer, () => true).warning, /DS_PORT/)
  assert.deepEqual(
    preflight(project, 'No dev server.', () => true),
    {},
  )
})

test('urlOf finds the ready URL of Stencil, Storybook and Next, and nothing else', () => {
  assert.equal(urlOf('[12:00.1]  dev server started: http://localhost:4001/ in 5 ms'), 'http://localhost:4001/')
  assert.equal(urlOf('│   - Local:                http://localhost:6007/   │'), 'http://localhost:6007/')
  assert.equal(urlOf('\x1b[1m   - Local:\x1b[22m         http://localhost:3000'), 'http://localhost:3000')
  assert.equal(urlOf('Storybook on http://localhost:6006'), undefined)
})

test('stillOurs closes the started tab only while it shows the server', () => {
  const tab = url => [{ browserPageId: 'p1', url }]
  assert.equal(stillOurs(tab('http://localhost:6006/?path=/docs/x'), 'p1', 'http://localhost:6006/'), true)
  assert.equal(stillOurs(tab('https://www.google.com/'), 'p1', 'http://localhost:6006/'), false)
  assert.equal(stillOurs(tab('http://localhost:4000/'), 'p1', 'http://localhost:6006/'), false)
  assert.equal(stillOurs(tab('http://localhost:6006/'), 'p2', 'http://localhost:6006/'), false)
})
