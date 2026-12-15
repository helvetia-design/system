/**
 * State of the watching dev server that `pnpm start:test` runs, shared with play-component.mjs
 * through a file: is a build running, did the last one fail, when did it start and finish.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

/** How long after an edit the watcher may still start its rebuild. */
export const GRACE_MS = 10_000
/** How long after a build a queued rebuild (an edit made during that build) may still start. */
export const SETTLE_MS = 3_000

export const stateFileOf = coreRoot => join(coreRoot, 'node_modules', '.cache', 'ds-dev-server.json')

const ANSI = /\u001B\[[0-9;]*m/g

/** Folds one line of Stencil's log into the state. */
export function nextState(state, line, now) {
  const text = line.replace(ANSI, '')
  if (/\b(?:re)?build, .+ mode, started/.test(text)) return { ...state, status: 'building', startedAt: now, log: [] }
  const log = [...(state.log ?? []), text].slice(-40)
  const done = text.match(/\b(?:re)?build (finished|failed)/)
  if (!done) return { ...state, log }
  return { ...state, status: done[1] === 'failed' ? 'failed' : 'ready', finishedAt: now, log }
}

/**
 * What a test run does now: 'run', 'wait' for the watcher, or 'failed' because the build is broken.
 * `newestSource` is the newest mtime among the files the watcher builds from.
 */
export function decideWait(state, newestSource, now) {
  if (!state) return 'run'
  if (state.status === 'building' || !state.finishedAt) return 'wait'
  if (newestSource > state.startedAt) {
    const duringBuild = newestSource <= state.finishedAt
    if (duringBuild ? now - state.finishedAt < SETTLE_MS : now - newestSource < GRACE_MS) return 'wait'
  }
  return state.status === 'failed' ? 'failed' : 'run'
}

function isAlive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch (err) {
    return err.code === 'EPERM'
  }
}

/** The state of a live `start:test` server, or null when none runs. */
export function readState(coreRoot) {
  try {
    const state = JSON.parse(readFileSync(stateFileOf(coreRoot), 'utf8'))
    return isAlive(state.pid) ? state : null
  } catch {
    return null
  }
}

// Tests are not part of the build, and every build rewrites components.d.ts itself.
const NOT_BUILT = /(\.(play|spec|test)\.ts|components\.d\.ts)$/

export function newestSourceMtime(coreRoot) {
  const src = join(coreRoot, 'src')
  let newest = 0
  for (const entry of readdirSync(src, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || NOT_BUILT.test(entry.name) || entry.parentPath.includes('-snapshots')) continue
    const { mtimeMs } = statSync(join(entry.parentPath, entry.name))
    if (mtimeMs > newest) newest = mtimeMs
  }
  return newest
}
