// Shared helpers for the ds-figma-build check scripts: find a component's files and read the
// YAML block of its `<name>.figma.md` mapping file.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { load as loadYaml } from 'js-yaml'

const require = createRequire(import.meta.url)
const { resolveComponentPath } = require('../../../_shared/component-categories.js')

// fileURLToPath, not URL.pathname: pathname keeps `%20` for spaces in the folder path.
export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..')

/** `button` → its folder; also accepts a path to the folder or to the mapping file. */
export function resolveComponentDir(arg) {
  const asPath = path.resolve(REPO_ROOT, arg)
  if (fs.existsSync(asPath)) return fs.statSync(asPath).isDirectory() ? asPath : path.dirname(asPath)
  const dir = resolveComponentPath(REPO_ROOT, arg.replace(/^ds-/, '')) // playbooks say `ds-tag`, folders `tag`
  if (!dir) throw new Error(`No component folder found for "${arg}"`)
  return dir
}

/**
 * The first ```yaml block of a mapping file, parsed one top-level key at a time, so one broken
 * section (e.g. an unquoted `{size}` inside a flow map) doesn't hide the rest. Sections that
 * don't parse are listed in `__errors` as { key, message }.
 */
export function readMapping(file) {
  const text = fs.readFileSync(file, 'utf8')
  const match = text.match(/```yaml\n([\s\S]*?)\n```/)
  if (!match) throw new Error(`No yaml block in ${path.relative(REPO_ROOT, file)}`)
  const out = { __errors: [] }
  const sections = match[1].split(/\n(?=[A-Za-z_][\w-]*:)/)
  for (const section of sections) {
    const key = section.match(/^([A-Za-z_][\w-]*):/)?.[1]
    if (!key) continue
    try {
      Object.assign(out, loadYaml(section))
    } catch (e) {
      out.__errors.push({ key, message: e.reason || e.message, line: e.mark?.line })
    }
  }
  return out
}

/** Every `.tsx` with an `@Component({ tag })` under a folder (excluding `test/`). */
export function findMembers(folder) {
  const out = []
  const walk = dir => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        if (entry.name !== 'test' && entry.name !== 'node_modules') walk(full)
      } else if (entry.name.endsWith('.tsx') && !/\.(util|icons|data|interfaces)\.tsx$/.test(entry.name)) {
        const tag = fs.readFileSync(full, 'utf8').match(/@Component\(\{[\s\S]*?tag:\s*'([^']+)'/)
        if (tag) out.push({ tag: tag[1], file: full, name: path.basename(full, '.tsx') })
      }
    }
  }
  walk(folder)
  return out
}

/**
 * Mapped props that code no longer has. Text and excluded rows are skipped: they also name slot
 * content (`label`) and generated text, which are no props; a `deprecated` row is expected.
 */
export function goneProps(mapProps, codeProps) {
  return (mapProps || [])
    .filter(p => !['text', 'excluded', 'deprecated'].includes(p.figmaPropertyType))
    .flatMap(p => String(p.name).split(/\s*\/\s*/))
    .filter(n => /^[a-z]\w*$/i.test(n) && !codeProps.includes(n))
}

/**
 * An enum prop's code values against its mapping row.
 * - absent: a code value in neither `options` nor `figmaOptions` (Figma names the implicit default `default` on a colour axis, `base` on a size axis).
 * - stale: an option code no longer has and Figma still shows. A value dropped from `figmaOptions`
 *   but kept in `options` is a deprecated one that already left Figma (ds-figma-review → Drift mode).
 */
export function compareValues(codeValues, options, figmaOptions) {
  const mapped = (options || []).map(String)
  const inFigma = figmaOptions && figmaOptions.map(String)
  return {
    absent: codeValues.filter(v => !mapped.includes(v) && !(inFigma || []).includes(v)),
    stale: mapped.filter(v => !codeValues.includes(v) && (!inFigma || inFigma.includes(v))),
  }
}

/**
 * A component's .tsx source: its public props (`@Prop()` fields), each prop's declared type when
 * that is one word (`size?: TagSize` → `TagSize`; an inline `{…}`, union or function type → undefined),
 * the `@deprecated` props and the `@part` JSDoc tags.
 */
export function parseSource(text) {
  // `@Prop(…)`, then any other decorators, comments and whitespace (same line or the next ones),
  // then the field: covers both `@Prop() readonly x` on one line and the multi-line form.
  const args = String.raw`\((?:[^()]|\([^()]*\))*\)`
  const between = String.raw`(?:\s|@\w+${args}|\/\/[^\n]*|\/\*[\s\S]*?\*\/)*`
  // The `:` always ends the name; the type is captured only when one word follows it, so a prop
  // typed `{ a: string }` or `'a' | 'b'` is still a prop.
  const field = String.raw`(?:(?:readonly|public|protected|private)\s+)*(\w+)[?!]?\s*(?::\s*(\w+\b(?![.<[(]))?|[=;])`
  // Commented-out props (`// @Prop() dsPopup …` in button.tsx) are not props: drop comments first.
  const code = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
  const decls = [...code.matchAll(new RegExp(`@Prop${args}${between}${field}`, 'g'))]
  const props = decls.map(m => m[1])
  const types = Object.fromEntries(decls.map(m => [m[1], m[2]]))
  const jsdoc = String.raw`\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*`
  const deprecated = [...text.matchAll(new RegExp(`${jsdoc}@Prop${args}${between}${field}`, 'g'))]
    .filter(m => /@deprecated\b/.test(m[1]))
    .map(m => m[2])
    .filter(n => props.includes(n))
  const parts = [...text.matchAll(/@part\s+([\w-]+)/g)].map(m => m[1])
  return { props, parts, deprecated, types }
}

/**
 * The values behind a type declared `export type T = (typeof CONST)[number]`, read from the
 * `export const CONST = [...] as const` in the given source texts. null if it does not resolve
 * (no such type, a literal union, an array built from other arrays).
 */
export function resolveEnum(type, sources) {
  if (!type) return null
  const find = re => sources.map(text => text.match(re)?.[1]).find(m => m !== undefined)
  const constName = find(new RegExp(`export type ${type}\\s*=\\s*\\(typeof (\\w+)\\)\\[number\\]`))
  if (!constName) return null
  const list = find(new RegExp(`export const ${constName}\\s*=\\s*\\[([^\\]]*)\\]\\s*as const`))
  if (list === undefined || /\.\.\./.test(list)) return null
  return [...list.matchAll(/['"]([^'"]+)['"]/g)].map(m => m[1])
}
