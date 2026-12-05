#!/usr/bin/env node
import { realpathSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import {
  lineAt,
  lineText,
  readTag,
  SOURCE_EXTENSIONS,
  STYLE_EXTENSIONS,
  scanSourceFiles,
  toSnippet,
} from './source-scan.mjs'

const A = '(?<![\\w-])' // attribute name start: not inside another name
const Q = '\\]?\\s*=\\s*\\{?\\s*["\']{1,2}' // `="`, `='`, `={"` and the Angular `="'` form
const ALERT = 'success|info|warning|danger'
const MID = 'purple|red|yellow|green|disabled'

// Tag-level rules: one finding per element. Attribute values are read from the raw text, tags found in the masked text.
const TAG_RE = /<(?:ds-(?:badge|tag|item|list)|Ds(?:Badge|Tag|Item|List))(?![\w-])/g
const POSITION_RE = new RegExp(`${A}\\[?position(?![\\w-])`)
const TAG_RULES = {
  badge: [POSITION_RE],
  tag: [POSITION_RE, new RegExp(`${A}\\[?color${Q}(?:${ALERT}|${MID})["']`), new RegExp(`${A}\\[?size${Q}md["']`)],
  item: [
    new RegExp(`${A}\\[?variant${Q}accordion["']`),
    new RegExp(
      `${A}\\[?(?:accordion-?(?:group|marker-?position|marker|open)|accordion(?:Group|MarkerPosition|Marker|Open))(?![\\w-])`,
    ),
  ],
  list: [new RegExp(`${A}\\[?variant${Q}(?:nested-)?accordion["']`)],
}
const ACCORDION_EVENT = '(?:ds-?accordion-?(?:toggle|opened|closed)|on-?ds-?accordion-?(?:toggle|opened|closed))'

// File-level rules, run on text with comments blanked and strings kept.
const FILE_RULES = [
  new RegExp(`${A}${ACCORDION_EVENT}(?![\\w-])`, 'gi'),
  /\bslot\s*=\s*["']accordion-content["']/g,
  /ds-item::part\(accordion(?:-content)?\)/g,
  /--ds-list-item-accordion-padding-y(?![\w-])/g,
  /\.ds-list(?![\w-])[^{};]*\bdetails\b/g,
  /--ds-tag-radius(?![\w-])/g,
  /--ds-tag-default-/g,
  /--ds-tag-close-gap(?![\w-])/g,
  /--ds-tag-size-md-/g,
  /--ds-tag-size-(?:sm|base|lg)-padding-y(?![\w-])/g,
  new RegExp(`--ds-tag-(?:${ALERT})-color-`, 'g'),
  /--ds-tag-(?:purple|red|yellow|green)-color-/g,
  /--ds-tabs-tab-badge-size(?![\w-])/g,
]
const UL_RE = /<ul\b[^>]*\bclass(?:Name)?\s*=\s*["'{][^"'>]*\bds-list\b[^>]*>/g

export function scanV1(rootDir, paths = []) {
  const found = []
  const extensions = new Set([...SOURCE_EXTENSIONS, ...STYLE_EXTENSIONS])
  const unmatched = scanSourceFiles(rootDir, source => collect(source, found), { paths, extensions })
  const result = group(found)
  return unmatched.length > 0 ? { ...result, unmatched } : result
}

export function run(rootDir, stdout, paths = []) {
  stdout.write(`${JSON.stringify(scanV1(rootDir, paths), null, 2)}\n`)
  return 0
}

function group(found) {
  const byFile = new Map()
  for (const finding of found) {
    const list = byFile.get(finding.file) ?? []
    list.push(finding)
    byFile.set(finding.file, list)
  }
  const files = [...byFile.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([file, findings]) => ({
      file,
      findings: findings.sort((a, b) => a.index - b.index).map(({ line, snippet }) => ({ line, snippet })),
    }))
  return { total: files.reduce((sum, file) => sum + file.findings.length, 0), files }
}

function collect({ file, text, masked, comments }, found) {
  const seen = new Set()
  const reportedLines = new Set()
  // Line-level hits report once per line, and not at all where anything on that line already reported.
  const push = (index, raw, isTag = false) => {
    const line = lineAt(text, index)
    if (seen.has(index) || (!isTag && reportedLines.has(line))) return
    seen.add(index)
    reportedLines.add(line)
    found.push({ file, index, line, snippet: toSnippet(raw) })
  }

  TAG_RE.lastIndex = 0
  let match
  while ((match = TAG_RE.exec(masked)) !== null) {
    const kind = match[0].slice(1).replace(/^ds-?/i, '').toLowerCase()
    const tag = readTag(text, match.index)
    if (TAG_RULES[kind].some(rule => rule.test(tag))) push(match.index, tag, true)
    else if (kind === 'badge' && !tag.endsWith('/>')) {
      // The default slot is gone: slotted content turns the badge into a dot.
      const close = new RegExp(`</${match[0].slice(1)}\\s*>`).exec(text.slice(match.index + tag.length))
      const content = close ? text.slice(match.index + tag.length, match.index + tag.length + close.index) : ''
      if (content.trim()) push(match.index, `${tag}${content}${close[0]}`, true)
    }
  }

  for (const rule of FILE_RULES) {
    rule.lastIndex = 0
    while ((match = rule.exec(comments)) !== null) {
      const index = match.index + match[0].search(/\S/)
      push(index, lineText(text, index))
    }
  }

  // CSS-only accordion: `<details>` inside `ul.ds-list`.
  UL_RE.lastIndex = 0
  while ((match = UL_RE.exec(comments)) !== null) {
    const start = match.index + match[0].length
    let depth = 1
    let end = comments.length
    for (const m of comments.slice(start).matchAll(/<(\/?)ul\b/g)) {
      depth += m[1] ? -1 : 1
      if (depth === 0) {
        end = start + m.index
        break
      }
    }
    for (const m of comments.slice(start, end).matchAll(/<details\b/g))
      push(start + m.index, lineText(text, start + m.index))
  }
}

function isMainModule() {
  const entry = process.argv[1]
  if (!entry) return false
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(resolve(entry))
  } catch {
    return pathToFileURL(resolve(entry)).href === import.meta.url
  }
}

if (isMainModule()) {
  const root = process.argv[2] ? resolve(process.argv[2]) : process.cwd()
  try {
    process.exit(run(root, process.stdout, process.argv.slice(3)))
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    process.exit(1)
  }
}
