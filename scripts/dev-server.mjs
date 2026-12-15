/**
 * The dev server for playbook and test runs: Stencil's watching dev build with the SSR test bundle and
 * no browser window. Records each build's state so play-component.mjs can wait for a rebuild.
 *
 * Usage: pnpm start:test
 */
import { spawn } from 'node:child_process'
import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { nextState, stateFileOf } from './dev-server-state.mjs'

// pnpm is pnpm.cmd on Windows: spawn finds it only through a shell. Arguments are constants.
const shell = process.platform === 'win32'
const coreRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../packages/core')
const stateFile = stateFileOf(coreRoot)
mkdirSync(dirname(stateFile), { recursive: true })

let state = { pid: process.pid, status: 'building', startedAt: Date.now() }
function save() {
  writeFileSync(`${stateFile}.tmp`, JSON.stringify(state))
  renameSync(`${stateFile}.tmp`, stateFile)
}
save()

// The styles build runs here, after the state file exists, so a test run started now waits instead of failing.
const styles = spawn('pnpm', ['exec', 'turbo', 'run', 'build', '--filter=@helvetia-design/styles'], {
  cwd: resolve(coreRoot, '../..'),
  stdio: ['ignore', 'inherit', 'inherit'],
  shell,
})
let child = styles
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal))
const stylesCode = await new Promise(done => styles.on('exit', (code, signal) => done(code ?? signal)))
if (stylesCode !== 0) {
  rmSync(stateFile, { force: true })
  console.error(`start:test: the styles build failed (${stylesCode})`)
  process.exit(typeof stylesCode === 'number' ? stylesCode : 1)
}

child = spawn('pnpm', ['exec', 'stencil', 'build', '--dev', '--serve', '--watch'], {
  cwd: coreRoot,
  stdio: ['ignore', 'pipe', 'pipe'],
  shell,
  env: { ...process.env, DS_DEVELOPMENT: 'true', DS_SILENT: 'true', DS_SSR_TESTING: 'true' },
})
for (const [stream, out] of [
  [child.stdout, process.stdout],
  [child.stderr, process.stderr],
]) {
  createInterface({ input: stream }).on('line', line => {
    out.write(`${line}\n`)
    const next = nextState(state, line, Date.now())
    const changed = next.status !== state.status || next.finishedAt !== state.finishedAt
    state = next
    if (changed) save()
  })
}

child.on('exit', code => {
  rmSync(stateFile, { force: true })
  process.exit(code ?? 0)
})
