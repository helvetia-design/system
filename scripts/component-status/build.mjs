#!/usr/bin/env node
// Builds docs/component-status.html from docs/component-status.md, so the table is readable in a
// browser (filter, sort, status dots). The Markdown file stays the only source; the HTML is
// generated, git-ignored and rebuilt on every run.
//
//   pnpm component-status          build and open in the browser
//   pnpm component-status --no-open  build only

import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../..')
const source = resolve(root, 'docs/component-status.md')
const output = resolve(root, 'docs/component-status.html')

const md = readFileSync(source, 'utf8')
const lines = md.split('\n')

const fail = message => {
  console.error(`component-status: ${message}`)
  process.exit(1)
}

const status = (cell, label) => {
  if (cell.startsWith('✅')) return 'done'
  if (cell.startsWith('⬜ / ✅')) return 'partial'
  if (cell.startsWith('⬜')) return 'open'
  return fail(`unknown ${label} status "${cell}"`)
}

const data = []
let scope = null
let tableLines = 0

for (const line of lines) {
  if (line.startsWith('## ')) {
    scope = line.includes('Website-relevant') ? 'web' : 'other'
    continue
  }
  if (!line.startsWith('|') || !scope) continue
  const cells = line
    .split('|')
    .slice(1, -1)
    .map(c => c.trim())
  if (cells[0] === 'Level' || /^-+$/.test(cells[0])) continue
  tableLines += 1
  if (cells.length !== 8) fail(`expected 8 columns, got ${cells.length} in: ${line}`)

  const [level, comp, category, nested, statusCell, css, usage, cms] = cells
  const nameMatch = comp.match(/`([^`]+)`\s*(?:\((.*)\))?/)
  if (!nameMatch) fail(`no component name in: ${line}`)
  const [figma, material, cmsDone] = statusCell.split(/<br>/).map(s => s.trim())
  const usageText = usage.replace('&lt;', '<')
  const mode = cms.includes('CSS-first')
    ? 'css'
    : cms.includes('Scoped')
      ? 'scoped'
      : cms.includes('Shadow DOM')
        ? 'shadow'
        : fail(`unknown CMS mode "${cms}"`)

  data.push({
    name: nameMatch[1],
    note: nameMatch[2] || '',
    poc: comp.includes('⭐'),
    scope,
    level: Number(level),
    category,
    nested: [...nested.matchAll(/`([^`]+)`/g)].map(x => x[1]),
    figma: status(figma || '', 'Figma'),
    material: status(material || '', 'Material + App Gap'),
    cmsDone: status(cmsDone || '', 'CMS'),
    css: css === '–' ? null : Number(css),
    usage: usageText === '–' ? -1 : usageText === '<1' ? 0.5 : Number(usageText),
    usageText: usageText === '–' ? '' : usageText,
    mode,
  })
}

if (data.length === 0 || data.length !== tableLines) {
  fail(`parsed ${data.length} rows from ${tableLines} table lines`)
}
if (data.some(d => Number.isNaN(d.level) || (d.css !== null && Number.isNaN(d.css)))) {
  fail('a level or CSS KB value is not a number')
}

const measured = (md.match(/measured (\d{4}-\d{2}-\d{2})/) || [])[1] || 'unknown'
const built = new Date().toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

const html = readFileSync(resolve(here, 'template.html'), 'utf8')
  .replace('/*DATA*/', () => JSON.stringify(data))
  .replace('/*MEASURED*/', () => JSON.stringify(measured))
  .replace('/*BUILT*/', () => JSON.stringify(built))
writeFileSync(output, html)
console.log(`component-status: ${data.length} components -> ${output}`)

if (!process.argv.includes('--no-open')) {
  const [cmd, ...args] =
    process.platform === 'darwin' ? ['open'] : process.platform === 'win32' ? ['cmd', '/c', 'start', ''] : ['xdg-open']
  try {
    execFileSync(cmd, [...args, output], { stdio: 'ignore' })
  } catch {
    console.log('component-status: could not open the browser, open the file by hand.')
  }
}
