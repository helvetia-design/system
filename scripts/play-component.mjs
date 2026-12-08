/**
 * Runs one component's Playwright tests in the projects of one suite, with a line reporter and a 4-minute cap.
 *
 * Usage: pnpm play:component <component> [test-name filter] [--suite component|a11y|ssr] [--list]
 * Exit code: Playwright's; 2 = bad arguments or no test file, 3 = no server on :4000 (DS_PORT), 124 = hard timeout.
 */
import { spawn } from 'node:child_process'
import { globSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const coreRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../packages/core')
const serverUrl = `http://localhost:${process.env.DS_PORT ?? '4000'}`
const globalTimeoutMs = 4 * 60_000
const hardTimeoutMs = globalTimeoutMs + 30_000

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

const { component, grep, suite, list } = parseArgs(process.argv.slice(2))

// A file over the plan's size rule is split by seam group into <name>.<group>.<suite>.play.ts.
const files = globSync([`src/**/${component}.${suite}.play.ts`, `src/**/${component}.*.${suite}.play.ts`], {
  cwd: coreRoot,
})
if (files.length === 0) fail(2, `no src/**/${component}.${suite}.play.ts in packages/core`)

if (!list && !(await serverIsUp())) {
  fail(
    3,
    `no server on ${serverUrl}. The orchestrator starts the dev server once per run (pnpm start); report blocked instead of starting it.`,
  )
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
  ...(grep ? [`--grep=${grep}`] : []),
  ...(list ? ['--list'] : []),
]

// Own process group, so the hard timeout also stops Playwright and its browsers, not only pnpm.
const child = spawn('pnpm', args, {
  cwd: coreRoot,
  stdio: 'inherit',
  detached: true,
  env: { ...process.env, CI: '1' },
})
const stopGroup = signal => {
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
