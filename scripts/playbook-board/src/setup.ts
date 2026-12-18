// The setup dialog's checklist: what CONTRIBUTING.md ("Getting Started", "Claude Code Setup") asks of a
// contributor's machine, how the worker checks each item and the command that fixes it.
import { exec, execFile } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export type CheckState = 'ok' | 'missing'
export type Check = {
  id: string
  label: string
  group: 'Repository' | 'Claude Code plugins' | 'Tools'
  state: CheckState
  /** What was found, such as a version, or why it is missing. */
  detail: string
  /** Shell command run in a terminal of the focused workspace to fix it. */
  fix?: string
}

/** The plugins CONTRIBUTING.md lists, with the marketplace each comes from (none: the official one). */
export const PLUGINS: { name: string; id: string; marketplace?: string }[] = [
  { name: 'mattpocock-skills', id: 'mattpocock-skills@claude-plugins-official' },
  { name: 'caveman', id: 'caveman@akramsystems-plugins', marketplace: 'akramsystems/caveman' },
  { name: 'humanizer', id: 'humanizer@humanizer', marketplace: 'blader/humanizer' },
  { name: 'ponytail', id: 'ponytail@ponytail', marketplace: 'DietrichGebert/ponytail' },
  {
    name: 'andrej-karpathy-skills',
    id: 'andrej-karpathy-skills@karpathy-skills',
    marketplace: 'forrestchang/andrej-karpathy-skills',
  },
  { name: 'claude-mem', id: 'claude-mem@thedotmack', marketplace: 'thedotmack/claude-mem' },
]

/**
 * Runs a command in the person's login shell (so nvm, uv and ~/.local/bin are on PATH); null when it fails.
 * A `git …` command skips the login files: git is on the default PATH, and a login zsh costs ~0.7 s of CPU.
 * Windows has no login shell and no /bin/zsh: cmd.exe runs it with the PATH Orca already has.
 */
export function sh(command: string, cwd: string): Promise<string | null> {
  return new Promise(resolve => {
    if (process.platform === 'win32') {
      exec(command, { cwd, timeout: 20000, maxBuffer: 8 * 1024 * 1024 }, (error, stdout) =>
        resolve(error ? null : stdout.trim()),
      )
      return
    }
    execFile(
      process.env.SHELL || '/bin/zsh',
      [command.startsWith('git ') ? '-c' : '-lc', command],
      { cwd, timeout: 20000, maxBuffer: 8 * 1024 * 1024 },
      (error, stdout) => resolve(error ? null : stdout.trim()),
    )
  })
}

/** The version in an orca-plugin.json, or null. */
export function manifestVersion(file: string): string | null {
  try {
    return JSON.parse(readFileSync(file, 'utf8')).version ?? null
  } catch {
    return null
  }
}

/** The version of the plugin running this worker: its own orca-plugin.json, one folder up. */
export function installedVersion(): string | null {
  try {
    return manifestVersion(join(dirname(fileURLToPath(import.meta.url)), '..', 'orca-plugin.json'))
  } catch {
    return null
  }
}

/** The content hash of the installed copy running this worker: Orca names its folder after it. Null when
 *  not run from an installed copy (a dev load, tests). */
export function installedHash(): string | null {
  try {
    const name = basename(dirname(dirname(fileURLToPath(import.meta.url))))
    return /^[0-9a-f]{64}$/.test(name) ? name : null
  } catch {
    return null
  }
}

/** The hash `orca plugin inspect <dir>` prints, or null. */
export function inspectHash(output: string | null): string | null {
  return /Content hash: ([0-9a-f]{64})/.exec(output ?? '')?.[1] ?? null
}

/** The commands behind "Update all", in order: Claude Code plugins in the scope each is installed in
 *  (synced claude.ai skills update themselves), graphify, dependencies, then this panel last, since
 *  reinstalling it restarts the worker. */
export function updateCommands(pluginList: string | null, root: string): string[] {
  let list: { id: string; scope?: string; projectPath?: string }[] = []
  try {
    list = JSON.parse(pluginList ?? '[]')
  } catch {
    // claude missing or its output changed: update with the default scope.
  }
  const plugins = PLUGINS.flatMap(p => {
    const entries = list.filter(e => e.id === p.id)
    // This workspace's own install first, then the user-wide one; one not installed is left to Fix.
    const entry =
      entries.find(e => e.scope !== 'user' && e.projectPath === root) ??
      entries.find(e => e.scope === 'user') ??
      entries[0]
    if (!entry) return []
    return [`claude plugin update ${p.id}${entry.scope && entry.scope !== 'user' ? ` -s ${entry.scope}` : ''}`]
  })
  return [
    'claude plugin marketplace update',
    ...plugins,
    'uv tool upgrade graphifyy',
    'pnpm install --frozen-lockfile',
    'orca plugin install ./scripts/playbook-board',
  ]
}

/** Plugin names `claude plugin list --json` reports as enabled, synced claude.ai skills included. */
export function enabledPlugins(json: string | null): Set<string> {
  try {
    const list = JSON.parse(json ?? '') as { id: string; enabled?: boolean }[]
    return new Set(list.filter(p => p.enabled).map(p => p.id.split('@')[0]))
  } catch {
    return new Set()
  }
}

export async function runChecks(root: string, run = sh): Promise<Check[]> {
  const [node, pnpm, claude, graphify, plugins] = await Promise.all([
    run('node --version', root),
    run('pnpm --version', root),
    run('claude --version', root),
    run('graphify --version', root),
    run('claude plugin list --json', root),
  ])
  const enabled = enabledPlugins(plugins)
  const found = (value: string | null, why: string) => value?.split('\n')[0] || why
  const checks: Check[] = [
    {
      id: 'node',
      label: 'Node.js 24',
      group: 'Repository',
      state: /^v24\./.test(node ?? '') ? 'ok' : 'missing',
      detail: found(node, 'not found'),
      fix: 'nvm install ; nvm use',
    },
    {
      id: 'pnpm',
      label: 'pnpm 11',
      group: 'Repository',
      state: /^11\./.test(pnpm ?? '') ? 'ok' : 'missing',
      detail: found(pnpm, 'not found'),
      fix: 'corepack enable',
    },
    {
      id: 'deps',
      label: 'Dependencies installed',
      group: 'Repository',
      state: existsSync(join(root, 'node_modules', '.modules.yaml')) ? 'ok' : 'missing',
      detail: existsSync(join(root, 'node_modules')) ? 'node_modules' : 'run pnpm install',
      fix: 'pnpm install --frozen-lockfile',
    },
    {
      id: 'claude',
      label: 'Claude Code',
      group: 'Tools',
      state: claude ? 'ok' : 'missing',
      detail: found(claude, 'not found: see code.claude.com'),
    },
    ...PLUGINS.map((p): Check => ({
      id: `plugin:${p.name}`,
      label: p.name,
      group: 'Claude Code plugins',
      state: enabled.has(p.name) ? 'ok' : 'missing',
      detail: enabled.has(p.name) ? 'enabled' : plugins === null ? 'claude not found' : 'not installed',
      fix: [p.marketplace && `claude plugin marketplace add ${p.marketplace}`, `claude plugin install ${p.id}`]
        .filter(Boolean)
        .join(' ; '),
    })),
    {
      id: 'graphify',
      label: 'graphify CLI',
      group: 'Tools',
      state: graphify ? 'ok' : 'missing',
      detail: found(graphify, 'not found'),
      fix: 'uv tool install graphifyy',
    },
    {
      id: 'graph',
      label: 'Knowledge graph built',
      group: 'Tools',
      state: existsSync(join(root, 'graphify-out', 'graph.json')) ? 'ok' : 'missing',
      detail: existsSync(join(root, 'graphify-out', 'graph.json')) ? 'graphify-out/graph.json' : 'not built yet',
      // Builds the code graph from nothing too, with no model call; `/graphify` in Claude would add the docs.
      fix: 'pnpm graph',
    },
  ]
  return checks
}
