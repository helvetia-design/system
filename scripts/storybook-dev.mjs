// Starts Storybook on the first free port from 6006 (DS_DOCS_PORT to force one): worktrees run side by side.
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'

const free = port =>
  new Promise(resolve => {
    const s = createServer().once('error', () => resolve(false))
    s.listen(port, '127.0.0.1', () => s.close(() => resolve(true)))
  })

let port = Number(process.env.DS_DOCS_PORT ?? 6006)
if (!process.env.DS_DOCS_PORT) while (!(await free(port))) port++
console.log(`Storybook on http://localhost:${port}`)
const child = spawn('storybook', ['dev', '-p', String(port), ...process.argv.slice(2)], { stdio: 'inherit' })
child.on('exit', code => process.exit(code ?? 1))
