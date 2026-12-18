#!/usr/bin/env node
// Reads an App Pattern Library (APL) component's public API out of the demo app's compiled Angular bundle.
// The APL demo is a client-rendered SPA: a plain fetch returns an empty shell, but main.js holds every
// component definition (`selectors`, `inputs`, `outputs`) and the demo page's docs text (`EFF(n,"…")`).
// Usage: node apl-extract.mjs <apl demo page url> <keyword>   e.g. …/theme-demo/bottom-sheet bottom-sheet
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

/** The `{…}` object literal that starts at `from` (the index of its `{`), braces balanced, strings skipped. */
export function objectAt(js, from) {
  let depth = 0
  for (let i = from; i < js.length; i++) {
    const c = js[i]
    if (c === '"') {
      i = js.indexOf('"', i + 1)
      if (i < 0) return ''
    } else if (c === '{') depth++
    else if (c === '}' && --depth === 0) return js.slice(from, i + 1)
  }
  return ''
}

/** Top-level keys of an object literal: `{title:"title",x:[1,"x"]}` → ['title', 'x']. */
export function keysOf(literal) {
  const keys = []
  let depth = 0
  for (const m of literal.matchAll(/[{}[\]]|"[^"]*"|([A-Za-z_$][\w$]*):/g)) {
    if (m[0] === '{' || m[0] === '[') depth++
    else if (m[0] === '}' || m[0] === ']') depth--
    else if (m[1] && depth === 1) keys.push(m[1])
  }
  return keys
}

/** Every component whose selector contains `keyword`, with its inputs and outputs. */
export function findComponents(js, keyword) {
  const out = []
  for (const m of js.matchAll(/selectors:\[\["([^"]+)"\]\]/g)) {
    if (!m[1].includes(keyword)) continue
    // inputs/outputs sit between the selector and the template; stop at the template so a later component's are not read
    const end = js.indexOf('template:function', m.index)
    const head = js.slice(m.index, end < 0 ? m.index + 4000 : end)
    const pick = name => {
      const at = head.indexOf(`${name}:{`)
      return at < 0 ? [] : keysOf(objectAt(head, at + name.length + 1))
    }
    const entry = { selector: m[1], inputs: pick('inputs'), outputs: pick('outputs') }
    // demo examples reuse one selector many times; keep one of each shape
    if (!out.some(o => JSON.stringify(o) === JSON.stringify(entry))) out.push(entry)
  }
  return out
}

/** The static text of a demo page component (headings, descriptions, the API table), in render order. */
export function demoText(js, selector) {
  const start = js.indexOf(`selectors:[["${selector}"]]`)
  if (start < 0) return []
  const next = js.indexOf('selectors:[["demo-', start + selector.length + 15)
  const seg = js.slice(start, next < 0 ? undefined : next)
  return [...seg.matchAll(/EFF\(\d+,"([^"]*)"\)/g)].map(m => m[1].trim()).filter(Boolean)
}

// Behind the corporate TLS proxy Node rejects the certificate chain (SELF_SIGNED_CERT_IN_CHAIN); curl uses the OS store.
async function get(url) {
  try {
    return await (await fetch(url)).text()
  } catch {
    return execFileSync('curl', ['-sSL', '--max-time', '120', String(url)], { encoding: 'utf8', maxBuffer: 64 << 20 })
  }
}

async function main([url, keyword]) {
  if (!url || !keyword) {
    console.error('usage: node apl-extract.mjs <apl demo page url> <keyword>')
    process.exit(2)
  }
  const html = await get(url)
  const base = new URL(html.match(/<base href="([^"]+)"/)?.[1] ?? '/', url)
  const src = html.match(/<script src="(main[^"]*\.js)"/)?.[1]
  if (!src) throw new Error(`no main.js in ${url}`)
  const js = await get(new URL(src, base))
  const components = findComponents(js, keyword)
  const demos = components.filter(c => c.selector.startsWith('demo-') && c.selector.endsWith(keyword))
  const result = {
    bundle: new URL(src, base).href,
    components: components.filter(c => !c.selector.startsWith('demo-')),
    demos: demos.map(d => ({ selector: d.selector, text: demoText(js, d.selector) })),
  }
  console.log(JSON.stringify(result, null, 2))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch(e => {
    console.error(e.message)
    process.exit(1)
  })
}
