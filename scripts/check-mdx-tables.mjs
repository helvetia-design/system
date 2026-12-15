/**
 * Fail on Markdown pipe tables in Storybook MDX that are not wrapped in the `Markdown` block.
 *
 * Storybook's MDX renders a raw GFM table as one run of text with pipes (apps/storybook/CONTEXT.md,
 * "Tables"). `--fix` wraps each one in `<Markdown>{`...`}</Markdown>`, escapes backticks and `${`
 * for the template literal, and imports `Markdown` from `@storybook/addon-docs/blocks`.
 *
 * Run with: node scripts/check-mdx-tables.mjs [--fix]
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const isRow = line => /^\s*\|.*\|\s*$/.test(line)
const isSeparator = line => /^\s*\|(\s*:?-+:?\s*\|)+\s*$/.test(line)

/** Raw tables in an MDX source, as `{ start, end }` line ranges (end exclusive), outside fences and `<Markdown>`. */
export const rawTables = source => {
  const lines = source.split('\n')
  const tables = []
  let fence = false
  let markdown = false
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (/^\s*(```|~~~)/.test(line)) fence = !fence
    if (fence) continue
    if (/<Markdown[\s>]/.test(line)) markdown = true
    if (/<\/Markdown>/.test(line)) markdown = false
    if (markdown || !isRow(line) || !isSeparator(lines[i + 1] ?? '')) continue
    let end = i + 2
    while (end < lines.length && isRow(lines[end])) end++
    tables.push({ start: i, end })
    i = end - 1
  }
  return tables
}

/** The source with every raw table wrapped in `<Markdown>` and `Markdown` imported. */
export const fix = source => {
  const tables = rawTables(source)
  if (!tables.length) return source
  const lines = source.split('\n')
  for (const { start, end } of tables.reverse()) {
    const body = lines
      .slice(start, end)
      .map(l => l.trimStart().replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${'))
    lines.splice(start, end - start, '<Markdown>', '  {`', ...body, '`}', '</Markdown>')
  }
  let out = lines.join('\n')
  const blocks = out.match(/^import \{([^}]*)\} from '@storybook\/addon-docs\/blocks'/m)
  if (!blocks) out = `import { Markdown } from '@storybook/addon-docs/blocks'\n${out}`
  else if (!/\bMarkdown\b/.test(blocks[1])) {
    const names = [
      ...blocks[1]
        .split(',')
        .map(n => n.trim())
        .filter(Boolean),
      'Markdown',
    ].sort()
    out = out.replace(blocks[0], `import { ${names.join(', ')} } from '@storybook/addon-docs/blocks'`)
  }
  return out
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const write = process.argv.includes('--fix')
  const files = execFileSync('git', ['ls-files', '*.mdx'], { encoding: 'utf8' }).split('\n').filter(existsSync)
  const found = []
  for (const file of files) {
    const source = readFileSync(file, 'utf8')
    const tables = rawTables(source)
    if (!tables.length) continue
    if (write) writeFileSync(file, fix(source))
    else found.push(...tables.map(t => `${file}:${t.start + 1}`))
  }
  // Annotates the PR diff at the table's line
  if (process.env.GITHUB_ACTIONS)
    for (const f of found) {
      const [file, line] = f.split(':')
      console.log(
        `::error file=${file},line=${line}::Wrap this Markdown table in <Markdown>, it renders as plain text.`,
      )
    }
  if (found.length) {
    console.error(
      `Raw Markdown tables in MDX render as plain text. Wrap them in <Markdown> (apps/storybook/CONTEXT.md, "Tables"),\nor run node scripts/check-mdx-tables.mjs --fix:\n${found.map(f => `  ${f}`).join('\n')}`,
    )
    process.exit(1)
  }
}
