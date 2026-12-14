// Installs (or refreshes) the Design System panel in Orca from this checkout. Quiet no-op without Orca, so CI
// and `pnpm install` on machines without it still pass. Approves the fingerprint of THIS folder's files only.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = resolve(dirname(fileURLToPath(import.meta.url)))
const APP_CLI = '/Applications/Orca.app/Contents/Resources/bin/orca'
const cli = process.env.ORCA_CLI_COMMAND || (existsSync(APP_CLI) ? APP_CLI : null)
if (!cli) process.exit(0)

const run = args => {
  try {
    return execFileSync(cli, ['plugin', ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 60000,
    })
  } catch (e) {
    // The first install exits non-zero with approval_required and prints the fingerprint.
    return `${e.stdout ?? ''}${e.stderr ?? ''}`
  }
}

let out = run(['install', dir])
const fingerprint = /--approve (ap1-[0-9a-f]+)/.exec(out)?.[1]
if (fingerprint) out = run(['install', dir, '--approve', fingerprint])
const ok = /local\.playbook-board|installed/i.test(out) && !/approval_required|failed|error/i.test(out)
console.log(
  ok ? 'Orca: Design System panel installed from this checkout.' : `Orca: panel install did not finish.\n${out.trim()}`,
)
