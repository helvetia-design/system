// Runs a Tools-tab dev server (`node serve.mjs pnpm run docs`): keeps the system browser shut and
// opens the server's URL once, in an Orca browser tab of this worktree, split to the right of the chat.
// When the run stops (Stop in the panel closes the terminal), it closes that tab too, unless it has
// navigated away from the server.
import { execFile, spawn } from 'node:child_process'
import { promisify } from 'node:util'
import { pathToFileURL } from 'node:url'

const orca = async (...args) => JSON.parse((await promisify(execFile)('orca', [...args, '--json'])).stdout).result

/** The URL a ready line announces: Stencil's `dev server started:`, Storybook's and Next's `Local:`. */
export const urlOf = line =>
  line.replace(/\x1b\[[\d;]*m/g, '').match(/(?:dev server started:|Local:)\s+(https?:\/\/[^\s│]+)/)?.[1]

/** Whether the tab we opened (`pageId`) still shows the server at `url`, so closing it loses nothing. */
export const stillOurs = (tabs, pageId, url) => {
  const tab = tabs.find(t => t.browserPageId === pageId)
  try {
    return !!tab && new URL(tab.url).origin === new URL(url).origin
  } catch {
    return false
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, ...args] = process.argv.slice(2)
  const worktree = `path:${process.cwd()}`
  const child = spawn(cmd, args, {
    stdio: ['inherit', 'pipe', 'inherit'],
    // BROWSER=none stops Storybook, DS_SILENT Stencil's openBrowser; FORCE_COLOR keeps colors through the pipe.
    env: { ...process.env, BROWSER: 'none', DS_SILENT: 'true', FORCE_COLOR: '1' },
  })
  // The terminal may already be gone when the run stops.
  process.stdout.on('error', () => {})
  process.stderr.on('error', () => {})

  let opened // { url, pageId } once the tab is created
  let opening // the pending `tab create`, awaited before cleanup
  child.stdout.on('data', chunk => {
    process.stdout.write(chunk)
    const url = !opened && !opening && chunk.toString().split('\n').map(urlOf).find(Boolean)
    if (!url) return
    opening = orca('tab', 'create', '--url', url, '--worktree', worktree, '--split', 'right', '--focus')
      .then(r => (opened = { url, pageId: r.browserPageId }))
      .catch(err => console.error(`Could not open ${url} in Orca: ${err.message}`))
  })

  let stopping
  const stop = async code => {
    if (stopping) return
    stopping = true
    await opening
    if (opened) {
      try {
        const { tabs } = await orca('tab', 'list', '--worktree', worktree)
        if (stillOurs(tabs, opened.pageId, opened.url)) await orca('tab', 'close', '--page', opened.pageId)
      } catch {}
    }
    process.exit(code)
  }
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'])
    process.on(signal, () => {
      child.kill(signal)
      stop(1)
    })
  child.on('exit', code => stop(code ?? 1))
}
