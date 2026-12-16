// Runs src/worker.ts's activate(orca) over a mock host and a real board file in a temp folder.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { assert, mockHost, mountWorker, test } from 'orca/testing'
import { SCRIPTS } from './actions'
import * as main from './worker'

const board = { playbook: 'fix', name: 'Bug fix', component: 'ds-progress-bar', steps: [], updatedAt: 1 }
const newer = { ...board, component: 'ds-tag', updatedAt: 2 }

test('answers every session board of the focused workspace, newest first, and clears them when focus leaves', async () => {
  const root = mkdtempSync(join(tmpdir(), 'playbook-'))
  mkdirSync(join(root, '.playbook', 'boards'), { recursive: true })
  writeFileSync(join(root, '.playbook', 'boards', 's1.json'), JSON.stringify(board))
  writeFileSync(join(root, '.playbook', 'boards', 's2.json'), JSON.stringify(newer))
  const host = mockHost({
    results: {
      'workspace.readContext': { workspaceId: 'w1', branch: 'main', displayName: 'main', terminals: [] },
      'workspace.list': {
        workspaces: [{ id: 'w1', kind: 'folder', name: 'main', path: root, branch: 'main', hostId: 'local' }],
        truncated: false,
      },
    },
  })
  const worker = await mountWorker(main, { host, events: ['workspace.changed'] })
  assert.deepEqual(await worker.request('board.get'), {
    boards: [
      { ...newer, id: 's2' },
      { ...board, id: 's1' },
    ],
  })

  await worker.emit('workspace.changed', { context: null })
  assert.deepEqual(worker.posts.at(-1), { event: 'board.changed', payload: { boards: [] } })
  assert.ok(worker.posts.some(p => p.event === 'focus.changed'))
  assert.deepEqual(worker.refusals, [])
  await worker.deactivate()
})

test('board.clear deletes one board and ignores ids that leave the boards folder', async () => {
  const root = mkdtempSync(join(tmpdir(), 'playbook-'))
  mkdirSync(join(root, '.playbook', 'boards'), { recursive: true })
  writeFileSync(join(root, '.playbook', 'boards', 's1.json'), JSON.stringify(board))
  writeFileSync(join(root, '.playbook', 'secret.json'), '{}')
  const host = mockHost({
    results: {
      'workspace.readContext': { workspaceId: 'w1', branch: 'main', displayName: 'main', terminals: [] },
      'workspace.list': {
        workspaces: [{ id: 'w1', kind: 'folder', name: 'main', path: root, branch: 'main', hostId: 'local' }],
        truncated: false,
      },
    },
  })
  const worker = await mountWorker(main, { host, events: ['workspace.changed'] })
  await worker.request('board.get')
  await worker.request('board.clear', { id: '../secret' })
  assert.ok(existsSync(join(root, '.playbook', 'secret.json')))
  assert.deepEqual(await worker.request('board.clear', { id: 's1' }), { boards: [] })
  await worker.deactivate()
})

main.agentShell.chat = async () => null

const PNG = 'data:image/png;base64,iVBORw0KGgo='

function launchSetup() {
  const root = mkdtempSync(join(tmpdir(), 'playbook-'))
  mkdirSync(join(root, 'packages', 'core', 'src', 'components', 'data', 'card'), { recursive: true })
  mkdirSync(join(root, 'packages', 'core', 'src', 'components', 'data', 'tag'), { recursive: true })
  const host = mockHost({
    results: {
      'workspace.readContext': { workspaceId: 'w1', branch: 'main', displayName: 'main', terminals: [] },
      'workspace.list': {
        workspaces: [{ id: 'w1', kind: 'folder', name: 'main', path: root, branch: 'main', hostId: 'local' }],
        truncated: false,
      },
      'agent.launch': { terminalId: 't1' },
      'terminal.focus': { focused: true },
      'agent.resume': { terminalId: 't8', started: true },
      'terminal.create': { terminalId: 't3' },
      'terminal.list': { terminals: [{ id: 't3' }], truncated: false },
      'terminal.close': { closed: true },
    },
  })
  return { root, host }
}

test('action.catalog answers the actions and the component names from the repo', async () => {
  const { host } = launchSetup()
  const worker = await mountWorker(main, { host, events: ['workspace.changed', 'agent.status.changed'] })
  try {
    const catalog = await worker.request('action.catalog')
    assert.deepEqual(catalog.components, ['ds-card', 'ds-tag'])
    assert.ok(catalog.actions.some(a => a.id === 'fix'))
  } finally {
    await worker.deactivate()
  }
})

test('action.launch saves screenshots, builds the prompt and starts claude in the focused workspace', async () => {
  const { root, host } = launchSetup()
  const worker = await mountWorker(main, { host, events: ['workspace.changed', 'agent.status.changed'] })
  try {
    const out = await worker.request('action.launch', {
      action: 'feature',
      name: 'ds-card',
      issue: '12',
      notes: 'Add a compact variant',
      images: [PNG],
    })
    assert.deepEqual(out, { terminalId: 't1' })
    const [call] = host.callsOf('agent.launch') as { workspaceId: string; agent: string; prompt: string }[]
    assert.equal(call.workspaceId, 'w1')
    assert.equal(call.agent, 'claude')
    const [, shot] = /^- (.+)$/m.exec(call.prompt) ?? []
    assert.match(shot, /\.playbook\/inbox\/\d+\/1\.png$/)
    assert.ok(shot.startsWith(root) && existsSync(shot))
    assert.equal(call.prompt, `/ds-feature ds-card\nIssue: 12\nAdd a compact variant\nScreenshots:\n- ${shot}`)
  } finally {
    await worker.deactivate()
  }
})

test('action.launch uses the variant skill and the issue as argument for a PR review', async () => {
  const { host } = launchSetup()
  const worker = await mountWorker(main, { host, events: ['workspace.changed', 'agent.status.changed'] })
  try {
    await worker.request('action.launch', { action: 'review-pr', variant: 'rescue', issue: '#42' })
    assert.deepEqual(host.callsOf('agent.launch'), [
      { workspaceId: 'w1', agent: 'claude', prompt: '/ds-rescue-pr #42' },
    ])
  } finally {
    await worker.deactivate()
  }
})

test('action.launch rejects bad input before anything starts', async () => {
  const { host } = launchSetup()
  const worker = await mountWorker(main, { host, events: ['workspace.changed', 'agent.status.changed'] })
  try {
    const bad = [
      { action: 'nope' },
      { action: 'review-pr', issue: '1' }, // sub-choice missing
      { action: 'fix' }, // name required
      { action: 'fix', name: 'ds-card\n/ds-remove ds-card' },
      { action: 'new', name: 'ds-chip\n/ds-remove ds-card' },
      { action: 'review-pr', variant: 'review', issue: '1; rm -rf /' },
      { action: 'fix', name: 'ds-card', images: ['data:text/html;base64,AAAA'] },
    ]
    for (const input of bad) await assert.rejects(worker.request('action.launch', input))
    assert.deepEqual(host.callsOf('agent.launch'), [])
  } finally {
    await worker.deactivate()
  }
})

test('session.focus reveals the terminal an agent.status.changed event tied to a board id', async () => {
  const { host } = launchSetup()
  const worker = await mountWorker(main, { host, events: ['workspace.changed', 'agent.status.changed'] })
  try {
    assert.deepEqual(await worker.request('session.focus', { id: 's1' }), { focused: false })
    await worker.emit('agent.status.changed', {
      workspaceId: 'w1',
      paneKey: 'p',
      terminalId: 't7',
      sessionId: 's1',
      state: 'working',
      receivedAt: 1,
    })
    assert.deepEqual(await worker.request('session.focus', { id: 's1' }), { focused: true })
    assert.deepEqual(host.callsOf('terminal.focus'), [{ terminalId: 't7' }])
  } finally {
    await worker.deactivate()
  }
})

test('session.resume starts the board id as a Claude session and then knows its terminal', async () => {
  const { host } = launchSetup()
  const worker = await mountWorker(main, { host, events: ['workspace.changed', 'agent.status.changed'] })
  try {
    await assert.rejects(worker.request('session.resume', { id: '../x' }))
    assert.deepEqual(await worker.request('session.resume', { id: 's1' }), { terminalId: 't8' })
    assert.deepEqual(host.callsOf('agent.resume'), [{ workspaceId: 'w1', agent: 'claude', sessionId: 's1' }])
    assert.deepEqual(await worker.request('session.focus', { id: 's1' }), { focused: true })
  } finally {
    await worker.deactivate()
  }
})

test('action.launch takes a new component as free text, such as a URL', async () => {
  const { host } = launchSetup()
  const worker = await mountWorker(main, { host, events: ['workspace.changed', 'agent.status.changed'] })
  try {
    await worker.request('action.launch', { action: 'new', name: ' https://material.angular.io/components/chips ' })
    assert.deepEqual(host.callsOf('agent.launch'), [
      { workspaceId: 'w1', agent: 'claude', prompt: '/ds-new https://material.angular.io/components/chips' },
    ])
  } finally {
    await worker.deactivate()
  }
})

test('script.run posts a GitHub comment on the PR with gh, no terminal, the components whitelisted', async () => {
  const { host } = launchSetup()
  // A fake `gh` first on PATH: logs its arguments, prints a comment URL like the real one.
  const bin = mkdtempSync(join(tmpdir(), 'gh-'))
  const log = join(bin, 'calls.log')
  writeFileSync(
    join(bin, 'gh'),
    `#!/bin/sh\necho "$@" >> "${log}"\necho https://github.com/o/r/pull/1#issuecomment-1\n`,
    { mode: 0o755 },
  )
  const path = process.env.PATH
  process.env.PATH = `${bin}:${path}`
  const worker = await mountWorker(main, { host, events: ['workspace.changed', 'agent.status.changed'] })
  try {
    for (const arg of ['; rm -rf /', "button' && x", 'button $(id)', 'Button', 'button\n/snapshot'])
      await assert.rejects(worker.request('script.run', { id: 'update-screenshots', arg }), arg)
    const answer = await worker.request('script.run', { id: 'preview' })
    assert.deepEqual(answer, { running: {}, posted: { preview: 'https://github.com/o/r/pull/1#issuecomment-1' } })
    await worker.request('script.run', { id: 'snapshot' })
    await worker.request('script.run', { id: 'update-screenshots' })
    await worker.request('script.run', { id: 'update-screenshots', arg: ' button, popup --all ' })
    await worker.request('script.run', { id: 'update-screenshots', arg: 'ds-button,ds-input-text' })
    assert.deepEqual(readFileSync(log, 'utf8').trim().split('\n'), [
      'pr comment --body /preview',
      'pr comment --body /snapshot',
      'pr comment --body /update-screenshots',
      'pr comment --body /update-screenshots button, popup --all',
      'pr comment --body /update-screenshots button,input-text',
    ])
    assert.deepEqual(host.callsOf('terminal.create'), [])
  } finally {
    process.env.PATH = path
    await worker.deactivate()
  }
})

test('script.run starts only catalog scripts in a terminal, then focuses and stops it', async () => {
  const { host } = launchSetup()
  const worker = await mountWorker(main, { host, events: ['workspace.changed', 'agent.status.changed'] })
  try {
    const list = await worker.request('script.list')
    assert.ok(list.scripts.some(s => s.id === 'toky'))
    assert.deepEqual(list.running, {})
    await assert.rejects(worker.request('script.run', { id: 'rm -rf /' }))
    assert.deepEqual(await worker.request('script.run', { id: 'docs' }), { running: { docs: 't3' } })
    assert.deepEqual(host.callsOf('terminal.create'), [
      { workspaceId: 'w1', title: 'Storybook', command: 'node scripts/playbook-board/serve.mjs pnpm run docs' },
    ])
    assert.deepEqual(await worker.request('script.focus', { id: 'docs' }), { focused: true })
    assert.deepEqual(await worker.request('script.stop', { id: 'docs' }), { running: {} })
    assert.deepEqual(host.callsOf('terminal.close'), [{ terminalId: 't3' }])
  } finally {
    await worker.deactivate()
  }
})

test('running scripts survive a worker restart and drop out once their terminal is gone', async () => {
  const { host, root } = launchSetup()
  const first = await mountWorker(main, { host, events: ['workspace.changed', 'agent.status.changed'] })
  await first.request('script.run', { id: 'start' })
  await first.deactivate()
  assert.deepEqual(main.readRunning(root), { start: 't3' })

  const second = await mountWorker(main, { host, events: ['workspace.changed', 'agent.status.changed'] })
  try {
    assert.deepEqual((await second.request('script.list')).running, { start: 't3' })
    main.writeRunning(root, { start: 't3', docs: 'gone' })
    assert.deepEqual((await second.request('script.list')).running, { start: 't3' })
    assert.deepEqual(main.readRunning(root), { start: 't3' })
  } finally {
    await second.deactivate()
  }
})

const fakeShell = (answers: Record<string, string | null>) => async (command: string) => answers[command] ?? null

test('setup.status reports versions, tools and plugins; synced plugins count as installed', async () => {
  const { host, root } = launchSetup()
  mkdirSync(join(root, 'node_modules'), { recursive: true })
  writeFileSync(join(root, 'node_modules', '.modules.yaml'), '')
  main.setupShell.run = fakeShell({
    'node --version': 'v24.15.0',
    'pnpm --version': '10.0.0',
    'claude --version': '2.1.0 (Claude Code)',
    'claude plugin list --json': JSON.stringify([
      { id: 'caveman@synced', enabled: true },
      { id: 'ponytail@ponytail', enabled: true },
      { id: 'humanizer@humanizer', enabled: false },
    ]),
  })
  const worker = await mountWorker(main, { host, events: ['workspace.changed', 'agent.status.changed'] })
  try {
    const { version, checks } = await worker.request('setup.status')
    assert.equal(version, '0.5.1')
    const state = Object.fromEntries(checks.map(c => [c.id, c.state]))
    assert.equal(state.node, 'ok')
    assert.equal(state.pnpm, 'missing')
    assert.equal(state.deps, 'ok')
    assert.equal(state['plugin:caveman'], 'ok')
    assert.equal(state['plugin:ponytail'], 'ok')
    assert.equal(state['plugin:humanizer'], 'missing')
    assert.equal(state.graphify, 'missing')
    assert.equal(state.graph, 'missing')
    assert.equal(state.plugin, 'ok')
  } finally {
    await worker.deactivate()
  }
})

test('setup.fix runs only failing checks, in one terminal', async () => {
  const { host } = launchSetup()
  main.setupShell.run = fakeShell({ 'claude plugin list --json': '[]' })
  const worker = await mountWorker(main, { host, events: ['workspace.changed', 'agent.status.changed'] })
  try {
    await worker.request('setup.fix', { ids: ['plugin:humanizer', 'graphify', 'graph', 'claude', 'bogus'] })
    assert.deepEqual(host.callsOf('terminal.create'), [
      {
        workspaceId: 'w1',
        title: 'Setup',
        command:
          'claude plugin marketplace add blader/humanizer ; claude plugin install humanizer@humanizer ; uv tool install graphifyy ; pnpm graph',
      },
    ])
    assert.deepEqual(host.callsOf('agent.launch'), [])
    await assert.rejects(worker.request('setup.fix', { ids: ['plugin'] }))
  } finally {
    await worker.deactivate()
  }
})

test('setup.update updates each plugin in its own scope, skips synced ones and reinstalls the panel last', async () => {
  const { host, root } = launchSetup()
  main.setupShell.run = fakeShell({
    'claude plugin list --json': JSON.stringify([
      { id: 'caveman@synced', scope: 'synced', enabled: true },
      { id: 'ponytail@ponytail', scope: 'project', projectPath: '/elsewhere', enabled: true },
      { id: 'mattpocock-skills@claude-plugins-official', scope: 'project', projectPath: '/elsewhere', enabled: true },
      { id: 'mattpocock-skills@claude-plugins-official', scope: 'user', enabled: true },
      { id: 'claude-mem@thedotmack', scope: 'project', projectPath: root, enabled: true },
    ]),
  })
  const worker = await mountWorker(main, { host, events: ['workspace.changed', 'agent.status.changed'] })
  try {
    await worker.request('setup.update')
    const [call] = host.callsOf('terminal.create') as { title: string; command: string }[]
    assert.equal(call.title, 'Update')
    assert.deepEqual(call.command.split(' ; '), [
      'claude plugin marketplace update',
      'claude plugin update mattpocock-skills@claude-plugins-official',
      'claude plugin update ponytail@ponytail -s project',
      'claude plugin update claude-mem@thedotmack -s project',
      'uv tool upgrade graphifyy',
      'pnpm install --frozen-lockfile',
      'orca plugin install ./scripts/playbook-board',
    ])
  } finally {
    await worker.deactivate()
  }
})

test('the panel check flags repo changes since install by content hash, even without a version bump', async () => {
  const { host } = launchSetup()
  const installed = 'a'.repeat(64)
  main.setupShell.installedHash = () => installed
  main.setupShell.run = fakeShell({
    'orca plugin inspect ./scripts/playbook-board': `Content hash: ${'b'.repeat(64)} (21 files)`,
  })
  const worker = await mountWorker(main, { host, events: ['workspace.changed', 'agent.status.changed'] })
  try {
    let panel = (await worker.request('setup.status')).checks.find(c => c.id === 'plugin')!
    assert.equal(panel.state, 'missing')
    assert.equal(panel.detail, 'repo has changes since it was installed')
    main.setupShell.run = fakeShell({
      'orca plugin inspect ./scripts/playbook-board': `Content hash: ${installed} (21 files)`,
    })
    panel = (await worker.request('setup.status')).checks.find(c => c.id === 'plugin')!
    assert.equal(panel.state, 'ok')
  } finally {
    main.setupShell.installedHash = () => null
    await worker.deactivate()
  }
})

test('script.run starts a skill in a Claude session and checks its input', async () => {
  const { host } = launchSetup()
  const worker = await mountWorker(main, { host, events: ['workspace.changed', 'agent.status.changed'] })
  try {
    await assert.rejects(
      worker.request('script.run', { id: 'ponytail-audit', arg: 'packages/core\n/ds-remove ds-card' }),
    )
    assert.deepEqual(host.callsOf('agent.launch'), [])

    await worker.request('script.run', { id: 'ponytail-audit', arg: ' packages/core ' })
    await worker.request('script.run', { id: 'ci-fix' })
    assert.deepEqual(
      (host.callsOf('agent.launch') as { prompt: string }[]).map(c => c.prompt),
      ['/ponytail:ponytail-audit packages/core', '/ds-ci-fix'],
    )
    assert.deepEqual(host.callsOf('terminal.create'), [])
  } finally {
    await worker.deactivate()
  }
})

test('the check script runs lint, tests, format check and spell check together', () => {
  const check = SCRIPTS.find(s => s.id === 'check')
  assert.equal(check?.command, 'pnpm lint && pnpm test && pnpm format:check && pnpm spell')
})

test('graph.stats ranks files by links, and measures graphify answers against the files they name', async () => {
  const root = mkdtempSync(join(tmpdir(), 'playbook-'))
  mkdirSync(join(root, 'graphify-out'), { recursive: true })
  mkdirSync(join(root, '.playbook'), { recursive: true })
  const node = (id: string, file: string) => ({
    id,
    label: id,
    source_file: file,
    file_type: 'code',
    community_name: 'X',
  })
  writeFileSync(
    join(root, 'graphify-out', 'graph.json'),
    JSON.stringify({
      built_at_commit: 'abc',
      nodes: [node('a1', 'a.ts'), node('a2', 'a.ts'), node('b', 'b.ts'), node('c', 'c.ts'), node('t', 'types.d.ts')],
      links: [
        { source: 'a1', target: 'a2', confidence: 'EXTRACTED' },
        { source: 'a1', target: 'b', confidence: 'EXTRACTED' },
        { source: 'a2', target: 'c', confidence: 'INFERRED' },
        { source: 'b', target: 't', confidence: 'EXTRACTED' },
      ],
    }),
  )
  const now = Date.now()
  writeFileSync(
    join(root, '.playbook', 'graphify-usage.jsonl'),
    [
      { t: now, s: 's1', k: 'graph', c: 'query', v: 2 },
      { t: now, s: 's1', k: 'raw', v: 2, sym: 'Foo' },
      { t: now, s: 's2', k: 'raw', v: 2 },
      { t: now, s: 's2', k: 'read', v: 2 },
      // Logged before the v2 classifier (counted every grep): skipped.
      { t: now, s: 's3', k: 'raw' },
      { t: now - 9 * 864e5, s: 's4', k: 'raw', v: 2 },
      { t: now, k: 'saved', c: 'query', out: 400, src: 8000, f: ['a.ts', 'b.ts'] },
      { t: now, k: 'saved', c: 'explain', out: 100, src: 2000, f: ['a.ts'] },
    ]
      .map(l => JSON.stringify(l))
      .join('\n') + '\nnot json\n',
  )
  const host = mockHost({
    results: {
      'workspace.readContext': { workspaceId: 'w1', branch: 'main', displayName: 'main', terminals: [] },
      'workspace.list': {
        workspaces: [{ id: 'w1', kind: 'folder', name: 'main', path: root, branch: 'main', hostId: 'local' }],
        truncated: false,
      },
    },
  })
  const worker = await mountWorker(main, { host, events: ['workspace.changed'] })
  const out = (await worker.request('graph.stats')) as any
  assert.equal(out.graph.nodes, 5)
  assert.equal(out.graph.extracted, 0.75)
  // a.ts links to b.ts and c.ts; b.ts to a.ts and (generated) types.d.ts, which is left out of the ranking.
  assert.deepEqual(out.graph.files, [
    { file: 'a.ts', links: 2, symbols: 2 },
    { file: 'b.ts', links: 2, symbols: 1 },
    { file: 'c.ts', links: 1, symbols: 1 },
  ])
  assert.deepEqual(out.usage.total, { graph: 1, raw: 3, read: 1, sym: 1 })
  assert.equal(out.usage.days.length, 7)
  // Today holds the lookup and two searches; the 9-day-old search is outside the week.
  assert.deepEqual([out.usage.days[6].graph, out.usage.days[6].raw], [1, 2])
  assert.equal(
    out.usage.days.reduce((n: number, d: any) => n + d.raw, 0),
    2,
  )
  assert.deepEqual([out.usage.sessions, out.usage.graphFirst], [3, 1])
  assert.deepEqual(out.usage.saved, { answers: 2, answered: 500, files: 3, sourceChars: 10000 })
  assert.deepEqual(out.usage.pointed, [
    { file: 'a.ts', count: 2 },
    { file: 'b.ts', count: 1 },
  ])
  await worker.deactivate()
})

test('graph.open opens graphify-out/graph.html in an Orca browser tab of the worktree, or says it is missing', async () => {
  const { root, host } = launchSetup()
  const run = main.setupShell.run
  let command = ''
  main.setupShell.run = async (c: string) => ((command = c), '{"ok":true}')
  const worker = await mountWorker(main, { host, events: ['workspace.changed', 'agent.status.changed'] })
  try {
    await assert.rejects(worker.request('graph.open'), /No graph page yet/)
    mkdirSync(join(root, 'graphify-out'), { recursive: true })
    writeFileSync(join(root, 'graphify-out', 'graph.html'), '<html></html>')
    assert.deepEqual(await worker.request('graph.open'), { opened: true })
    assert.equal(
      command,
      `orca tab create --url 'file://${root}/graphify-out/graph.html' --worktree 'path:${root}' --focus --json`,
    )
  } finally {
    main.setupShell.run = run
    await worker.deactivate()
  }
})

test('todo.add saves screenshots and notes; previews come only from the inbox; Start sends both', async () => {
  const { host, root } = launchSetup()
  host.respond('agents.list', { agents: [] })
  const worker = await mountWorker(main, { host, events: ['workspace.changed', 'agent.status.changed'] })
  try {
    const png = 'data:image/png;base64,iVBORw0KGgo='
    await assert.rejects(worker.request('todo.add', { text: 'two\nlines', images: [png] }))
    assert.ok(!existsSync(join(root, '.playbook', 'inbox')))
    const { worktree } = await worker.request('todo.add', { text: 'fix card', notes: 'see shot', images: [png] })
    const [todo] = worktree.todos
    assert.equal(todo.notes, 'see shot')
    assert.equal(todo.images!.length, 1)
    assert.deepEqual((await worker.request('worktree.get')).previews, { [todo.images![0]]: png })
    // A preview the panel already holds is not sent again.
    assert.deepEqual((await worker.request('worktree.get', { have: todo.images })).previews, {})
    // A path outside the inbox (hand-edited file) is never read.
    const file = join(root, '.playbook', 'worktree.json')
    const data = JSON.parse(readFileSync(file, 'utf8'))
    data.todos[0].images.push(join(root, '.playbook', 'inbox', '..', 'worktree.png'), join(root, 'x.png'))
    writeFileSync(file, JSON.stringify(data))
    assert.deepEqual(Object.keys((await worker.request('worktree.get')).previews), [todo.images![0]])
    await worker.request('todo.start', { id: todo.id })
    const prompt = (host.callsOf('agent.launch')[0] as { prompt: string }).prompt
    assert.match(prompt, /^fix card\n\nsee shot\n\nScreenshots:\n- .+1\.png\n[\s\S]*\(To-do #1/)
  } finally {
    await worker.deactivate()
  }
})

test('to-dos: add, finish, remove, and start in a new Claude session', async () => {
  const { host, root } = launchSetup()
  host.respond('agents.list', { agents: [] })
  const worker = await mountWorker(main, { host, events: ['workspace.changed', 'agent.status.changed'] })
  try {
    await assert.rejects(worker.request('todo.add', { text: '   ' }))
    await assert.rejects(worker.request('todo.add', { text: 'x', kind: 'nope' }))
    await assert.rejects(worker.request('todo.add', { text: 'x', prio: 'urgent' }))
    await worker.request('todo.add', { text: ' rename ids ', kind: 'tooling', prio: 'high' })
    const { worktree } = await worker.request('todo.add', { text: 'add changeset', kind: '', prio: 'normal' })
    assert.deepEqual(
      worktree.todos.map(t => [t.id, t.text, t.by, t.status]),
      [
        [1, 'rename ids', 'you', 'todo'],
        [2, 'add changeset', 'you', 'todo'],
      ],
    )
    assert.deepEqual(
      worktree.todos.map(t => [t.kind, t.prio]),
      [
        ['tooling', 'high'],
        [undefined, undefined],
      ],
    )

    // No idle session: a new one starts with the to-do and how to tick it off.
    const started = await worker.request('todo.start', { id: 1 })
    assert.equal(started.terminalId, 't1')
    assert.equal(started.worktree.todos[0].status, 'doing')
    assert.match(
      (host.callsOf('agent.launch')[0] as { prompt: string }).prompt,
      /^rename ids\n[\s\S]*board\.mjs todo done 1\)$/,
    )

    // An idle Claude session is ignored: every to-do starts a fresh one.
    host.respond('agents.list', {
      agents: [{ terminalId: 't6', title: null, agent: 'claude', state: 'done', stateStartedAt: 0 }],
    })
    await worker.request('todo.start', { id: 2 })
    assert.equal(host.callsOf('terminal.sendText').length, 0)
    assert.equal(host.callsOf('agent.launch').length, 2)

    // The Issue button: a new session turns the to-do into a GitHub issue, then ticks it off.
    await worker.request('todo.start', { id: 1, as: 'issue' })
    assert.match(
      (host.callsOf('agent.launch')[2] as { prompt: string }).prompt,
      /^Create a GitHub issue from to-do #1[\s\S]*ds-github-issue[\s\S]*Title: rename ids\nCategory: tooling\nPriority: high[\s\S]*todo done 1/,
    )

    await worker.request('todo.set', { id: 1, status: 'done' })
    await assert.rejects(worker.request('todo.set', { id: 1, status: 'doing' as 'done' }))
    await assert.rejects(worker.request('todo.remove', { id: 9 }))
    await worker.request('todo.remove', { id: 2 })
    assert.deepEqual(
      (await worker.request('worktree.get')).worktree.todos.map(t => [t.id, t.status]),
      [[1, 'done']],
    )
    assert.ok(existsSync(join(root, '.playbook', 'worktree.json')))
  } finally {
    await worker.deactivate()
  }
})

test('worktree.summarize asks Claude with the git facts and saves the summary next to the to-dos', async () => {
  const { host } = launchSetup()
  const run = main.worktreeShell.run
  const ask = main.worktreeShell.ask
  main.worktreeShell.run = async (command: string) =>
    ({
      'git merge-base HEAD origin/main 2>/dev/null || git merge-base HEAD main': 'abc123',
      'git rev-parse --short HEAD': 'def456',
      'git log --oneline abc123..HEAD': 'def456 add tab\n0a1b2c3 fix',
      'git diff --name-only abc123': 'a.ts\nb.ts',
      'git ls-files --others --exclude-standard': 'b.ts\nc.ts',
      'git rev-list --count def456..HEAD': '2',
    })[command] ?? null
  let context = ''
  main.worktreeShell.ask = async c => ((context = c), 'Goal here.\n- did a\n- did b')
  const worker = await mountWorker(main, { host, events: ['workspace.changed', 'agent.status.changed'] })
  try {
    await worker.request('todo.add', { text: 'keep me' })
    const out = await worker.request('worktree.summarize')
    assert.match(context, /def456 add tab/)
    assert.deepEqual(
      { ...out.worktree.summary, at: 0 },
      { text: 'Goal here.\n- did a\n- did b', at: 0, head: 'def456', commits: 2, files: 3 },
    )
    assert.equal(out.worktree.todos.length, 1)
    assert.equal((await worker.request('worktree.get')).behind, 2)
  } finally {
    main.worktreeShell.run = run
    main.worktreeShell.ask = ask
    await worker.deactivate()
  }
})

test('to-dos follow focus; All worktrees lists the project worktrees and to-dos can target one of them', async () => {
  const a = mkdtempSync(join(tmpdir(), 'wt-a-'))
  const b = mkdtempSync(join(tmpdir(), 'wt-b-'))
  const other = mkdtempSync(join(tmpdir(), 'wt-x-'))
  const host = mockHost({
    results: {
      'workspace.readContext': { workspaceId: 'a', branch: 'main', displayName: 'main', terminals: [] },
      'workspace.list': {
        workspaces: [
          {
            id: 'b',
            kind: 'worktree',
            name: 'breakpoints',
            projectId: 'p1',
            path: b,
            branch: 'feat/bp',
            hostId: 'local',
          },
          { id: 'a', kind: 'worktree', name: 'main', projectId: 'p1', path: a, branch: 'main', hostId: 'local' },
          { id: 'x', kind: 'folder', name: 'elsewhere', projectId: 'p2', path: other, branch: null, hostId: 'local' },
        ],
        truncated: false,
      },
      'agents.list': { agents: [] },
      'agent.launch': { terminalId: 't1' },
    },
  })
  const worker = await mountWorker(main, { host, events: ['workspace.changed', 'agent.status.changed'] })
  try {
    await worker.request('todo.add', { text: 'here' })
    await worker.request('todo.add', { text: 'there', workspaceId: 'b' })
    await assert.rejects(worker.request('todo.add', { text: 'nope', workspaceId: 'x' }))
    assert.deepEqual(
      (await worker.request('worktree.get')).worktree.todos.map(t => t.text),
      ['here'],
    )

    const { groups } = await worker.request('worktree.all')
    assert.deepEqual(
      groups.map(g => [g.workspaceId, g.current, g.todos.map(t => t.text)]),
      [
        ['a', true, ['here']],
        ['b', false, ['there']],
      ],
    )

    // Starting another worktree's to-do launches Claude in that worktree.
    await worker.request('todo.start', { id: 1, workspaceId: 'b' })
    assert.equal((host.callsOf('agent.launch')[0] as { workspaceId: string }).workspaceId, 'b')
    await worker.request('todo.set', { id: 1, status: 'done', workspaceId: 'b' })

    // Focus moving to the other worktree posts its to-dos.
    await worker.emit('workspace.changed', {
      context: { workspaceId: 'b', branch: 'feat/bp', displayName: 'breakpoints', terminals: [] },
    })
    const post = worker.posts.filter(p => p.event === 'worktree.changed').at(-1)
    assert.deepEqual(
      (post?.payload as { worktree: { todos: { text: string; status: string }[] } }).worktree.todos.map(t => [
        t.text,
        t.status,
      ]),
      [['there', 'done']],
    )
  } finally {
    await worker.deactivate()
  }
})
