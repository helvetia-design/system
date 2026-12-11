import { describe, expect, it } from 'vitest'
import { decideWait, GRACE_MS, nextState, SETTLE_MS } from '../dev-server-state.mjs'

const t0 = 1_000_000

describe('nextState', () => {
  it('follows a build from start to finish', () => {
    let state = nextState({ pid: 1 }, '[32:10.1]  build, design-system, dev mode, started ...', t0)
    expect(state).toMatchObject({ status: 'building', startedAt: t0 })
    state = nextState(state, '[32:15.0]  build finished, watching for changes... in 4.9 s', t0 + 5000)
    expect(state).toMatchObject({ status: 'ready', startedAt: t0, finishedAt: t0 + 5000 })
  })

  it('reads a coloured rebuild that fails and keeps its log', () => {
    const [dim, red, reset] = ['\u001B[2m', '\u001B[31m', '\u001B[39m']
    let state = nextState({ pid: 1 }, `${dim}[1]${reset} rebuild, design-system, dev mode, started ...`, t0)
    state = nextState(state, '[ ERROR ]  TypeScript: button.tsx:12', t0 + 10)
    state = nextState(state, `${red}rebuild failed, watching for changes...${reset} in 2 s`, t0 + 2000)
    expect(state.status).toBe('failed')
    expect(state.log.join('\n')).toContain('button.tsx:12')
  })
})

describe('decideWait', () => {
  const ready = { pid: 1, status: 'ready', startedAt: t0, finishedAt: t0 + 5000 }

  it('runs at once without a watching server', () => {
    expect(decideWait(null, 0, t0)).toBe('run')
  })

  it('waits while a build runs', () => {
    expect(decideWait({ pid: 1, status: 'building', startedAt: t0 }, 0, t0 + 100)).toBe('wait')
  })

  it('runs when the last build covers every edit', () => {
    expect(decideWait(ready, t0 - 1, t0 + 60_000)).toBe('run')
  })

  it('waits for the watcher after a fresh edit, and gives up after the grace time', () => {
    const edit = ready.finishedAt + 1000
    expect(decideWait(ready, edit, edit + 200)).toBe('wait')
    expect(decideWait(ready, edit, edit + GRACE_MS + 1)).toBe('run')
  })

  it('waits for the queued rebuild of an edit made during the build', () => {
    const edit = t0 + 2000
    expect(decideWait(ready, edit, ready.finishedAt + 100)).toBe('wait')
    expect(decideWait(ready, edit, ready.finishedAt + SETTLE_MS + 1)).toBe('run')
  })

  it('reports a failed build instead of testing it', () => {
    expect(decideWait({ ...ready, status: 'failed' }, t0 - 1, t0 + 60_000)).toBe('failed')
  })
})
