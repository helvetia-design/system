/**
 * Format changelog — post-processes the top version block of packages/core/CHANGELOG.md
 * right after `changeset version` runs (root CHANGELOG.md is only populated later, by
 * scripts/pre-publish.mjs copying this file). Renames the bump-level headers to their
 * emoji equivalents, splits `**deps**:`-scoped bullets out of Fixes into their own section,
 * and appends a deduped Thank You list built from `<!-- author:name -->` markers left by
 * `.changeset/my-changelog-config.js` (which are stripped from the final output).
 * Features/Fixes/Breaking lines are regrouped by their `**scope**:` label across changesets
 * (one list item per component), and lines a changeset marks with `⭐` are repeated on top
 * as `### 🌟 Highlights`. Lines marked `⚠️` (the consumer must act: rename, removal, changed
 * default — whatever the bump) are repeated, with their link and sorted by scope, in `### ⚠️ Migration` below it.
 * `.changeset/release-intro.txt` (headline + intro, written at release time) goes on top of
 * the block and is then deleted, so the Release PR commit removes it from main.
 *
 * The `## <version>` heading itself is left untouched (no date) — changesets/action reads
 * this file right after this script runs to build the Release PR description, and its
 * extraction does an exact `headingText === version` match. Stamping a date here would
 * break that match and make it fall back to dumping the whole file. The date is added
 * later by scripts/pre-publish.mjs, once changesets/action no longer needs the bare heading.
 */
import { readFile, rm, writeFile } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const workspaceRoot = resolve(__dirname, '..')
const changelogPath = resolve(workspaceRoot, 'packages/core/CHANGELOG.md')
// Headline + intro written at release time (ds-release-notes skill). Not `.md`, so changesets
// never reads it as a changeset. Consumed once: deleted after it is put into the version block.
const introPath = resolve(workspaceRoot, '.changeset/release-intro.txt')

const HEADER_RENAMES = [
  ['### Major Changes', '### 💥 Breaking Change'],
  ['### Minor Changes', '### ✨ Features'],
  ['### Patch Changes', '### 🩹 Fixes'],
]

const SECTION_ORDER = ['### 💥 Breaking Change', '### ✨ Features', '### 🩹 Fixes', '### 🧱 Updated Dependencies']

// `⭐` / `⚠️` markers, in any order, before the `**scope**:` label or before the text.
const MARKERS_RE = /^(?:(?:⭐|⚠\uFE0F?)\s*)+/u

const AUTHOR_MARKER_RE = /<!-- author:([^>]*?) -->/g

/**
 * Splits a section body into individual bullet entries. Bullets are separated by blank
 * lines and each starts with `- `; continuation lines are indented.
 */
function splitBullets(body) {
  return body
    .split(/\n(?=- )/)
    .map(entry => entry.trim())
    .filter(Boolean)
}

/**
 * Extracts sections (heading -> bullet list) from a version block, in the order found.
 */
function parseSections(block) {
  const sections = []
  const headingRe = /^### .+$/gm
  const headings = [...block.matchAll(headingRe)]

  for (let i = 0; i < headings.length; i++) {
    const heading = headings[i][0]
    const start = headings[i].index + heading.length
    const end = i + 1 < headings.length ? headings[i + 1].index : block.length
    const body = block.slice(start, end)
    sections.push({ heading, bullets: splitBullets(body) })
  }

  return sections
}

const SCOPED_RE = /^\*\*(.+?)\*\*:\s*(.*)$/
// The ` ( [#1](url))` / ` ( null)` suffix my-changelog-config.js puts on a changeset's first line.
const LINK_RE = /\s*\(\s(\[[^\]]*\]\([^)]*\)|null)\)$/

/**
 * Regroups changeset bullets (one per changeset, one `**scope**: text` per line) into one
 * bullet per scope, sorted by scope. Every line keeps its changeset's PR/commit link.
 * `⭐` lines (before the label or before the text) are also pushed to `highlights`, without
 * the link; `⚠️` lines to `migrations`, with it. A text repeated within a scope
 * ("Internal improvements.") is listed once.
 */
function groupByScope(bullets, highlights, migrations) {
  const groups = new Map()
  for (const bullet of bullets) {
    const [first, ...rest] = bullet
      .replace(/^-\s*/, '')
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean)
    const link = first.match(LINK_RE)?.[1]
    const suffix = link && link !== 'null' ? ` (${link})` : ''
    let entry
    for (const rawLine of [first.replace(LINK_RE, ''), ...rest]) {
      const lead = rawLine.match(MARKERS_RE)?.[0] ?? ''
      const line = rawLine.slice(lead.length)
      const [, scope, text] = line.match(SCOPED_RE) ?? []
      if (scope === undefined && entry) {
        entry.text += ` ${line}` // wrapped line of the previous entry
        continue
      }
      const body = text ?? line
      const key = scope ?? 'core'
      const markers = lead + (body.match(MARKERS_RE)?.[0] ?? '')
      entry = { text: body.replace(MARKERS_RE, ''), suffix }
      if (markers.includes('⭐')) highlights.push({ scope: key, entry })
      if (markers.includes('⚠')) migrations.push({ scope: key, entry })
      if (groups.get(key)?.some(e => e.text === entry.text)) continue
      groups.set(key, [...(groups.get(key) ?? []), entry])
    }
  }
  return [...groups]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([scope, entries]) => {
      const lines = entries.map(e => `${e.text}${e.suffix}`)
      return lines.length === 1
        ? `- **${scope}**: ${lines[0]}`
        : `- **${scope}**\n${lines.map(l => `  - ${l}`).join('\n')}`
    })
}

export function formatVersionBlock(block, intro = '') {
  let renamed = block
  for (const [from, to] of HEADER_RENAMES) {
    renamed = renamed.replaceAll(from, to)
  }

  const sections = parseSections(renamed)
  const bySection = new Map()
  for (const { heading, bullets } of sections) {
    bySection.set(heading, [...(bySection.get(heading) ?? []), ...bullets])
  }

  const fixes = bySection.get('### 🩹 Fixes') ?? []
  const deps = fixes.filter(bullet => bullet.replace(/^-\s*/, '').startsWith('**deps**:'))
  const remainingFixes = fixes.filter(bullet => !deps.includes(bullet))
  bySection.set('### 🩹 Fixes', remainingFixes)
  bySection.set('### 🧱 Updated Dependencies', [...(bySection.get('### 🧱 Updated Dependencies') ?? []), ...deps])

  const authors = new Set()
  for (const bullets of bySection.values()) {
    for (const bullet of bullets) {
      for (const match of bullet.matchAll(AUTHOR_MARKER_RE)) {
        if (match[1]) authors.add(match[1])
      }
    }
  }

  const stripMarkers = bullet => bullet.replace(AUTHOR_MARKER_RE, '').trimEnd()

  const preamble = renamed.slice(0, renamed.search(/^### /m) === -1 ? renamed.length : renamed.search(/^### /m))
  const parts = [preamble.trimEnd()]
  const highlights = []
  const migrations = []

  for (const heading of SECTION_ORDER) {
    let bullets = (bySection.get(heading) ?? []).map(stripMarkers)
    if (bullets.length === 0) continue
    if (heading !== '### 🧱 Updated Dependencies') bullets = groupByScope(bullets, highlights, migrations)
    parts.push(`${heading}\n\n${bullets.join('\n')}`)
  }

  if (migrations.length > 0) {
    const lines = migrations
      .sort((a, b) => a.scope.localeCompare(b.scope))
      .map(({ scope, entry }) => `- **${scope}**: ${entry.text}${entry.suffix}`)
    parts.splice(1, 0, `### ⚠️ Migration\n\n${lines.join('\n')}`)
  }

  if (highlights.length > 0) {
    const lines = highlights.map(({ scope, entry }) => `- **${scope}**: ${entry.text}`)
    parts.splice(1, 0, `### 🌟 Highlights\n\n${lines.join('\n')}`)
  }

  if (intro.trim()) parts.splice(1, 0, intro.trim())

  if (authors.size > 0) {
    const thankYou = [...authors]
      .sort((a, b) => a.localeCompare(b))
      .map(name => `- [@${name}](https://github.com/${name})`)
    parts.push(`### ❤️ Thank You\n\n${thankYou.join('\n')}`)
  }

  return parts.join('\n\n') + '\n\n'
}

async function main() {
  const content = await readFile(changelogPath, 'utf-8')

  const firstHeadingMatch = content.match(/^## .+$/m)
  if (!firstHeadingMatch) {
    console.log('✔ No version block found in packages/core/CHANGELOG.md, nothing to format')
    return
  }

  const blockStart = firstHeadingMatch.index
  const nextHeadingMatch = content.slice(blockStart + firstHeadingMatch[0].length).match(/^## .+$/m)
  const blockEnd = nextHeadingMatch ? blockStart + firstHeadingMatch[0].length + nextHeadingMatch.index : content.length

  const block = content.slice(blockStart, blockEnd)
  const intro = await readFile(introPath, 'utf-8').catch(() => '')
  const formattedBlock = formatVersionBlock(block, intro)

  const updated = content.slice(0, blockStart) + formattedBlock + content.slice(blockEnd)
  await writeFile(changelogPath, updated, 'utf-8')
  if (intro) await rm(introPath)
  console.log('✔ Formatted packages/core/CHANGELOG.md')
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main()
}
