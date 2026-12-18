/**
 * Runs one component's Playwright tests in the projects of one suite, with a line reporter and a 4-minute cap.
 *
 * Usage: pnpm play:component <component> [test-name filter] [--suite component|a11y|ssr] [--list]
 * With the `pnpm start:test` dev server it first waits for the watcher's rebuild of your edits. Runs queue: a
 * second run waits until the first is done. The test-name filter is matched literally, not as a regex.
 * Off Linux, `--suite ssr` skips the screenshot comparisons: the baselines are Linux renders.
 * Exit code: Playwright's; 2 = bad arguments or no test file, 3 = no server on :4000 (DS_PORT),
 * 4 = the dev build failed, 5 = waited too long for the build or another run, 124 = hard timeout.
 */
import { spawn, spawnSync } from 'node:child_process'
import { globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { decideWait, newestSourceMtime, readState } from './dev-server-state.mjs'
import { pnpm } from './pnpm-command.mjs'

const coreRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../packages/core')
const win = process.platform === 'win32'
const serverUrl = `http://localhost:${process.env.DS_PORT ?? '4000'}`
const globalTimeoutMs = 4 * 60_000
const hardTimeoutMs = globalTimeoutMs + 30_000
const buildWaitMs = 3 * 60_000
// The holder may wait for a rebuild after it took the lock, then run up to the hard timeout.
const queueWaitMs = buildWaitMs + hardTimeoutMs + 60_000
const runLock = resolve(coreRoot, 'node_modules/.cache/ds-play.lock')

const suites = {
  component: ['⚙️ Component', '⚙️ Component / 👆 Touch'],
  a11y: ['♿️ A11Y'],
  ssr: ['🧬 SSR'],
}

function fail(code, message) {
  console.error(`play:component: ${message}`)
  process.exit(code)
}

function parseArgs(argv) {
  const positional = []
  let suite = 'component'
  let list = false
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--') continue
    if (arg === '--list') list = true
    else if (arg === '--suite') suite = argv[++i]
    else if (arg.startsWith('--suite=')) suite = arg.slice('--suite='.length)
    else if (arg.startsWith('-')) fail(2, `unknown option ${arg}`)
    else positional.push(arg)
  }
  const [component, grep] = positional
  if (!component || positional.length > 2) {
    fail(2, 'usage: pnpm play:component <component> [test-name filter] [--suite component|a11y|ssr]')
  }
  if (!(suite in suites)) fail(2, `unknown suite "${suite}", use one of ${Object.keys(suites).join(', ')}`)
  return { component: component.replace(/^ds-/, ''), grep, suite, list }
}

async function serverIsUp() {
  try {
    await fetch(serverUrl, { signal: AbortSignal.timeout(2000) })
    return true
  } catch {
    return false
  }
}

/** Waits until the watching dev server has built the newest source edit; a no-op without that server. */
async function waitForBuild() {
  const deadline = Date.now() + buildWaitMs
  let announced = false
  for (;;) {
    const state = readState(coreRoot)
    const decision = decideWait(state, state ? newestSourceMtime(coreRoot) : 0, Date.now())
    if (decision === 'run') return
    if (decision === 'failed') {
      fail(4, `the dev build failed, fix it before testing:\n${(state.log ?? []).join('\n')}`)
    }
    if (Date.now() > deadline) fail(5, `the dev build did not finish within ${buildWaitMs / 1000}s`)
    if (!announced) console.error('play:component: waiting for the dev server to rebuild')
    announced = true
    await sleep(500)
  }
}

function isAlive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch (err) {
    return err.code === 'EPERM'
  }
}

/** One Playwright run per checkout at a time: parallel agents queue here instead of sharing the cores. */
async function takeRunLock() {
  const deadline = Date.now() + queueWaitMs
  let announced = false
  mkdirSync(dirname(runLock), { recursive: true })
  for (;;) {
    try {
      mkdirSync(runLock)
      writeFileSync(resolve(runLock, 'pid'), String(process.pid))
      process.on('exit', () => rmSync(runLock, { recursive: true, force: true }))
      return
    } catch (err) {
      if (err.code !== 'EEXIST') throw err
    }
    let holder
    try {
      holder = Number(readFileSync(resolve(runLock, 'pid'), 'utf8'))
    } catch {
      holder = undefined
    }
    if (holder && !isAlive(holder)) {
      rmSync(runLock, { recursive: true, force: true })
      continue
    }
    if (Date.now() > deadline) fail(5, `another play:component run held the lock for ${queueWaitMs / 1000}s`)
    if (!announced) console.error('play:component: waiting for another run to finish')
    announced = true
    await sleep(500)
  }
}

const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const { component, grep, suite, list } = parseArgs(process.argv.slice(2))

// A file over the plan's size rule is split by seam group into <name>.<group>.<suite>.play.ts.
// Playwright reads file arguments as regular expressions, so Windows backslashes must become slashes.
const files = globSync([`src/**/${component}.${suite}.play.ts`, `src/**/${component}.*.${suite}.play.ts`], {
  cwd: coreRoot,
}).map(file => file.replaceAll('\\', '/'))
if (files.length === 0) fail(2, `no src/**/${component}.${suite}.play.ts in packages/core`)

// The build wait comes first: a dev server that is still on its first build does not listen yet.
if (!list) await waitForBuild()
if (!list && !(await serverIsUp())) {
  fail(
    3,
    `no server on ${serverUrl}. Start it once per run with "pnpm start:test" (in the background) and keep it for the whole run.`,
  )
}
if (!list) {
  await takeRunLock()
  // Edits made while this run sat in the queue start a rebuild of their own.
  await waitForBuild()
}

// The SSR baselines are Linux renders; on another OS the run checks render and hydration, CI the pixels.
const skipScreenshots = suite === 'ssr' && process.platform !== 'linux'
if (skipScreenshots) {
  console.error('play:component: SSR screenshots compare in CI only (Linux baselines); this run skips them')
}

const args = [
  'exec',
  'playwright',
  'test',
  ...files,
  ...suites[suite].map(project => `--project=${project}`),
  // Without it Playwright keeps a whole file in one worker; describe.serial blocks stay serial.
  '--fully-parallel',
  '--reporter=line',
  `--global-timeout=${globalTimeoutMs}`,
  ...(grep ? [`--grep=${escapeRegExp(grep)}`] : []),
  ...(skipScreenshots ? ['--ignore-snapshots'] : []),
  ...(list ? ['--list'] : []),
]

// Own process group, so the hard timeout also stops Playwright and its browsers, not only pnpm.
// Windows has no process groups (and a detached child gets its own console): taskkill /T stops the tree.
const child = spawn(...pnpm(args), {
  cwd: coreRoot,
  stdio: 'inherit',
  detached: !win,
  env: { ...process.env, CI: '1' },
})
const stopGroup = signal => {
  if (win) {
    spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
    return
  }
  try {
    process.kill(-child.pid, signal)
  } catch (err) {
    if (err.code !== 'ESRCH') throw err
  }
}
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => stopGroup(signal))
const timer = setTimeout(() => {
  console.error(`play:component: aborted after ${hardTimeoutMs / 1000}s without a result`)
  stopGroup('SIGTERM')
  process.exit(124)
}, hardTimeoutMs)
child.on('exit', code => {
  clearTimeout(timer)
  process.exit(code ?? 1)
})
