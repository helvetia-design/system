import { spawnSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const script = resolve(dirname(fileURLToPath(import.meta.url)), '../play-component.mjs')

function list(...args: string[]) {
  const run = spawnSync(process.execPath, [script, ...args, '--list'], { encoding: 'utf8' })
  const projects = new Set([...run.stdout.matchAll(/^\s+\[([^\]]+)\] ›/gm)].map(m => m[1]))
  const total = Number(run.stdout.match(/Total: (\d+) tests?/)?.[1] ?? 0)
  return { status: run.status, projects: [...projects].sort(), total, stderr: run.stderr }
}

describe('play-component.mjs', { timeout: 30_000 }, () => {
  it('lists only the Component projects for one component by default', () => {
    const run = list('button')
    expect(run.status).toBe(0)
    expect(run.projects).toEqual(['⚙️ Component'])
    expect(run.total).toBeGreaterThan(10)
  })

  it('narrows the list with a test-name filter', () => {
    const all = list('button')
    const filtered = list('button', 'disabled')
    expect(filtered.total).toBeGreaterThan(0)
    expect(filtered.total).toBeLessThan(all.total)
  })

  it('switches projects by suite', () => {
    expect(list('button', '--suite', 'a11y').projects).toEqual(['♿️ A11Y'])
    expect(list('button', '--suite', 'ssr').projects).toEqual(['🧬 SSR'])
  })

  it('refuses an unknown suite or component with exit code 2', () => {
    expect(list('button', '--suite', 'visual').status).toBe(2)
    expect(list('no-such-component').status).toBe(2)
  })
})
