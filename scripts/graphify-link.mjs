#!/usr/bin/env node
// Adds what graphify's AST pass cannot see in this repo, so one component leads to all its files:
//   - Storybook stories/MDX and changesets name a component by its tag string ('ds-button'),
//     and MDX imports are not parsed at all;
//   - tests, variants and figma docs reach a component through the DOM, not through an import;
//   - SCSS files and design tokens (Base.tokens.json) are not indexed at all.
// Run after `graphify update .` (pnpm graph). Idempotent: replaces its own nodes and edges on every run.
import assert from 'node:assert'
import { existsSync, globSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, posix } from 'node:path'
import { tokenNameToCssVar } from '../packages/tokens/src/css-naming.ts'

const GRAPH = 'graphify-out/graph.json'
const TOKENS = 'packages/tokens/tokens/Base.tokens.json'
const LINKER = 'ds-link'
const CORE = 'packages/core/src/components/'
const DOCS = /^(apps\/storybook\/src\/.*\.(mdx|tsx?)|\.changeset\/.*\.md)$/
const TEST = /\.(play|spec)\.ts$/
// A token that only exists per breakpoint is used in CSS without the suffix.
const RESPONSIVE_SUFFIX = /-(mobile|tablet|desktop)$/

const graph = JSON.parse(readFileSync(GRAPH, 'utf8'))
const nodes = graph.nodes.filter(node => node._linker !== LINKER)
const links = graph.links.filter(link => link._linker !== LINKER)
const nodesByFile = Map.groupBy(nodes, node => node.source_file)
const count = {}
const lineOf = (text, index) => `L${text.slice(0, index).split('\n').length}`

// "semantic" is the tier `graphify update` keeps when it re-extracts a source file.
const own = { _origin: 'semantic', _linker: LINKER }

const addNode = (id, label, file, location, extra = {}) => {
  const node = { id, label, norm_label: label.toLowerCase(), file_type: 'code', ...extra, ...own }
  Object.assign(node, { source_file: file, source_location: location })
  nodes.push(node)
  nodesByFile.set(file, [...(nodesByFile.get(file) ?? []), node])
  return node
}

const seen = new Set()
const addLink = (source, target, relation, file, location = 'L1') => {
  const key = `${source.id}>${target.id}>${relation}`
  if (source.id === target.id || seen.has(key)) return
  seen.add(key)
  count[relation] = (count[relation] ?? 0) + 1
  const edge = { source: source.id, target: target.id, relation, ...own }
  Object.assign(edge, { confidence: 'EXTRACTED', confidence_score: 1.0, weight: 1.0 })
  links.push({ ...edge, source_file: file, source_location: location })
}

// The node that stands for a whole file: a doc's page node, or the code node labelled like the file.
const fileNode = file => nodesByFile.get(file)?.find(node => node.node_kind === 'page' || node.label === basename(file))

// --- Components: tag -> class node, read from the Stencil decorator -------------------------
const components = new Map()
const styleUrls = []
for (const file of nodesByFile.keys()) {
  if (!file?.startsWith(CORE) || !file.endsWith('.tsx') || !existsSync(file)) continue
  const source = readFileSync(file, 'utf8')
  const tag = source.match(/tag:\s*'(ds-[a-z0-9-]+)'/)?.[1]
  const className = source.match(/export class (\w+)/)?.[1]
  const node = nodesByFile.get(file).find(n => n.label === className) ?? fileNode(file)
  if (!tag || !node) continue
  components.set(tag, node)
  for (const match of source.matchAll(/['"]([\w./-]+\.scss)['"]/g)) {
    styleUrls.push([node, posix.normalize(join(dirname(file), match[1])), lineOf(source, match.index)])
  }
}
assert(components.size > 0, 'no ds-* components found: run from the repo root after `graphify update .`')

// --- Design tokens: one node per token, labelled with its CSS variable minus the leading `--`
// (the graphify CLI reads a leading `--` as an option) ---------------------------------------
const tokenText = readFileSync(TOKENS, 'utf8')
const tokenLines = new Map()
const stack = []
tokenText.split('\n').forEach((line, index) => {
  const key = line.match(/^(\s*)"((?:[^"\\]|\\.)*)": \{/)
  if (!key) return
  stack.length = key[1].length / 2 - 1
  stack.push(key[2])
  tokenLines.set(stack.join('.'), `L${index + 1}`)
})

const tokensByPath = new Map()
const tokensByVar = new Map()
// Groups are nodes too (`ds-global-font-weight-*`), so a token's siblings and the whole tree
// are one lookup away and nobody has to read the JSON to see what exists.
const walkTokens = (group, path, parent) => {
  for (const [key, value] of Object.entries(group)) {
    if (key.startsWith('$') || typeof value !== 'object') continue
    const tokenPath = [...path, key]
    const name = tokenNameToCssVar(tokenPath)
    const joined = tokenPath.join('.')
    const id = name.replaceAll('-', '_')
    const location = tokenLines.get(joined)
    if (!('$value' in value)) {
      const extra = { metadata: { token_path: joined } }
      const node = addNode(`token_group_${id}_${tokenPath.length}`, `${name}-*`, TOKENS, location, extra)
      addLink(parent, node, 'contains', TOKENS, location)
      walkTokens(value, tokenPath, node)
      continue
    }
    const extra = { metadata: { token_path: joined, token_type: value.$type }, alias: JSON.stringify(value.$value) }
    const node = addNode(`token_${id}`, name, TOKENS, location, extra)
    addLink(parent, node, 'contains', TOKENS, location)
    tokensByPath.set(joined, node)
    tokensByVar.set(name, node)
    if (RESPONSIVE_SUFFIX.test(name)) tokensByVar.set(name.replace(RESPONSIVE_SUFFIX, ''), node)
  }
}
walkTokens(JSON.parse(tokenText), [], addNode('token_base_tokens_json', basename(TOKENS), TOKENS, 'L1'))
assert(tokensByPath.size > 0, `no tokens found in ${TOKENS}`)

// A token whose value is `{🔗 Alias.…}` references that token: the chain Component -> Alias -> Global.
for (const node of tokensByPath.values()) {
  for (const match of node.alias.matchAll(/\{([^{}"]+)\}/g)) {
    const target = tokensByPath.get(match[1])
    if (target) addLink(node, target, 'references', TOKENS, node.source_location)
  }
  delete node.alias
}

// --- SCSS: one node per file, linked to the tokens it names and the component that loads it --
const usedTokens = new Set()
for (const file of globSync('packages/{core,styles}/src/**/*.scss')) {
  const scss = addNode(file.replace(/[^a-z0-9]+/gi, '_').toLowerCase(), basename(file), file, 'L1')
  const text = readFileSync(file, 'utf8')
  for (const match of text.matchAll(/--(ds-[a-z0-9-]+)/g)) {
    const token = tokensByVar.get(match[1])
    if (!token) continue
    usedTokens.add(token.id)
    addLink(scss, token, 'references', file, lineOf(text, match.index))
  }
}
// Sass partials: `@use '../../../vars'` is `vars.scss`, `_vars.scss` or `vars/_index.scss`.
const STYLES = ['@helvetia-design/styles/dist/scss/', 'packages/styles/src/scss/']
for (const file of globSync('packages/{core,styles}/src/**/*.scss')) {
  const text = readFileSync(file, 'utf8')
  for (const match of text.matchAll(/@(?:use|forward|import)\s+['"]([^'"]+)['"]/g)) {
    const path = match[1].startsWith(STYLES[0])
      ? match[1].replace(...STYLES)
      : posix.normalize(join(dirname(file), match[1]))
    const partial = join(dirname(path), `_${basename(path)}`)
    const target = [path, `${path}.scss`, `${partial}.scss`, `${path}/_index.scss`, `${path}/index.scss`]
      .map(fileNode)
      .find(Boolean)
    if (target) addLink(fileNode(file), target, 'imports_from', file, lineOf(text, match.index))
  }
}
for (const [component, file, location] of styleUrls) {
  if (fileNode(file)) addLink(component, fileNode(file), 'imports_from', component.source_file, location)
}

// --- Component folder: every `<name>.*` file belongs to ds-<name> --------------------------
for (const file of nodesByFile.keys()) {
  if (!file?.startsWith(CORE)) continue
  const component = components.get(`ds-${basename(file).split('.')[0]}`)
  const from = fileNode(file)
  if (!component || !from || component.source_file === file) continue
  // `graphify tests <Component>` lists call edges that start in a test file.
  addLink(from, component, TEST.test(file) ? 'indirect_call' : 'references', file)
}

// --- Storybook and changesets --------------------------------------------------------------
const undocumented = new Set(components.keys())
for (const file of nodesByFile.keys()) {
  if (!DOCS.test(file ?? '') || !existsSync(file)) continue
  const from = fileNode(file)
  if (!from) continue
  const text = readFileSync(file, 'utf8')

  // The component a Storybook folder is about: its docs "document" it, everything else "references".
  const folder = file.startsWith('apps/storybook/') ? `ds-${basename(dirname(file))}` : ''
  if (components.has(folder)) {
    addLink(from, components.get(folder), 'documents', file)
    undocumented.delete(folder)
  }
  // Lookbehind keeps CSS variables (--ds-button-color) and class names (.is-ds-…) out.
  // A changeset names its component as a bold scope: `**checkbox**: …`.
  for (const match of text.matchAll(/(?<![\w-])ds-[a-z0-9]+(?:-[a-z0-9]+)*|^\*\*([a-z-]+)\*\*:/gm)) {
    const tag = match[1] ? `ds-${match[1]}` : match[0]
    if (tag !== folder && components.has(tag)) {
      addLink(from, components.get(tag), 'references', file, lineOf(text, match.index))
    }
  }

  if (!file.endsWith('.mdx')) continue
  for (const match of text.matchAll(/from\s+['"](\.{1,2}\/[^'"]+)['"]/g)) {
    const path = posix.normalize(join(dirname(file), match[1]))
    const target = [path, `${path}.ts`, `${path}.tsx`, `${path}/index.ts`, `${path}/index.tsx`]
      .map(fileNode)
      .find(Boolean)
    if (target) addLink(from, target, 'imports_from', file, lineOf(text, match.index))
  }
}

graph.nodes = nodes
graph.links = links
writeFileSync(GRAPH, JSON.stringify(graph))
console.log(`[graphify-link] ${components.size} components, ${tokensByPath.size} tokens, edges:`, count)
console.log(`[graphify-link] tokens named in SCSS: ${usedTokens.size}/${tokensByPath.size}`)
if (undocumented.size) console.log(`[graphify-link] no Storybook folder for: ${[...undocumented].join(', ')}`)
