/**
 * Builds core once in dev mode, then runs play-component.mjs with the same arguments. For a server
 * that does not watch; with the `pnpm start:test` dev server it skips the build, because that
 * server rebuilds on its own and play-component.mjs waits for it.
 *
 * Usage: pnpm play:rebuild <component> [test-name filter] [--suite component|a11y|ssr]
 */
import { spawnSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readState } from './dev-server-state.mjs'
import { pnpm } from './pnpm-command.mjs'

const scriptsDir = dirname(fileURLToPath(import.meta.url))
const coreRoot = resolve(scriptsDir, '../packages/core')
const buildTimeoutMs = 5 * 60_000

if (readState(coreRoot)) {
  console.error('play:rebuild: the dev server is watching and rebuilds on its own, no extra build')
} else {
  const build = spawnSync(...pnpm(['exec', 'stencil', 'build', '--dev']), {
    cwd: coreRoot,
    stdio: ['ignore', 'ignore', 'inherit'],
    timeout: buildTimeoutMs,
    env: { ...process.env, DS_DEVELOPMENT: 'true', DS_SSR_TESTING: 'true', DS_SILENT: 'true' },
  })
  if (build.status !== 0) {
    console.error(
      `play:rebuild: dev build failed (${build.status ?? build.signal}); run "pnpm exec stencil build --dev" in packages/core for the full log`,
    )
    process.exit(build.status ?? 1)
  }
}

const run = spawnSync(process.execPath, [resolve(scriptsDir, 'play-component.mjs'), ...process.argv.slice(2)], {
  stdio: 'inherit',
})
process.exit(run.status ?? 1)
