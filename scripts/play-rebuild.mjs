/**
 * Builds core once in dev mode, then runs play-component.mjs with the same arguments.
 *
 * Usage: pnpm play:rebuild <component> [test-name filter] [--suite component|a11y|ssr]
 */
import { spawnSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptsDir = dirname(fileURLToPath(import.meta.url))
const coreRoot = resolve(scriptsDir, '../packages/core')

const build = spawnSync('pnpm', ['exec', 'stencil', 'build', '--dev'], {
  cwd: coreRoot,
  stdio: ['ignore', 'ignore', 'inherit'],
  env: { ...process.env, DS_DEVELOPMENT: 'true', DS_SSR_TESTING: 'true', DS_SILENT: 'true' },
})
if (build.status !== 0) {
  console.error(
    `play:rebuild: dev build failed (${build.status ?? build.signal}); run "pnpm exec stencil build --dev" in packages/core for the full log`,
  )
  process.exit(build.status ?? 1)
}

const run = spawnSync(process.execPath, [resolve(scriptsDir, 'play-component.mjs'), ...process.argv.slice(2)], {
  stdio: 'inherit',
})
process.exit(run.status ?? 1)
