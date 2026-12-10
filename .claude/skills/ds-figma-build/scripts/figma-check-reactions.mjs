#!/usr/bin/env node
// Phase 4e check: compares the reactions found in Figma with the ones the rule expects.
//   node .claude/skills/ds-figma-build/scripts/figma-check-reactions.mjs <expected.json> <overview.txt>…
// <expected.json>: the `reactions` array (or the whole result) figma-check-set's `use_figma` code returned.
// <overview.txt>: per set, the output of `get_interaction_context` (nodeId = the set id, mode
// overview, limit 1000), saved as it is. Fallback only: for when `use_figma` can't read
// `node.reactions` (the MCP runtime threw `no such property` 08–09.12.2026, then worked again).
// Prints one row per set: { set, check: 'reactions', verdict, found, expected, details }.
// Exit code 1 when a set fails.
import fs from 'node:fs'

const [expectedFile, ...overviewFiles] = process.argv.slice(2)
if (!expectedFile || !overviewFiles.length) {
  console.error('Usage: figma-check-reactions.mjs <expected.json> <overview.txt>…')
  process.exit(2)
}

const json = JSON.parse(fs.readFileSync(expectedFile, 'utf8'))
const sets = Array.isArray(json) ? json : json.reactions
const triple = line => line.split('#')[0].trim()

// Found reactions per set id, from each overview's "Scope <id>" header and its interaction lines.
const found = new Map()
for (const file of overviewFiles) {
  const text = fs.readFileSync(file, 'utf8')
  const scope = text.match(/^Scope (\S+)/m)?.[1]
  if (!scope) {
    console.error(`${file}: no "Scope <id>" line — not a get_interaction_context overview`)
    process.exit(2)
  }
  if (/^Truncated:/m.test(text)) {
    console.error(`${file}: truncated — call get_interaction_context again with a higher limit`)
    process.exit(2)
  }
  const lines = [...text.matchAll(/@ node (\S+) .*\| (\S+) -> (\S+) (\S+)\s*$/gm)].map(([, from, trigger, nav, to]) =>
    nav === 'CHANGE_TO' ? `${from} ${trigger} ${to}` : `${from} ${trigger} ${nav} ${to}`,
  )
  found.set(scope, lines)
}

let failed = false
for (const s of sets) {
  const have = found.get(s.id)
  if (!have) {
    console.log(
      JSON.stringify({
        set: s.set,
        check: 'reactions',
        verdict: 'not verified',
        found: '—',
        expected: s.expected.length,
        details: `no overview for ${s.id}`,
      }),
    )
    failed = true
    continue
  }
  const want = s.expected.map(triple)
  const missing = want.filter(w => !have.includes(w))
  const extra = have.filter(h => !want.includes(h))
  const ok = !missing.length && !extra.length
  if (!ok) failed = true
  const details = [
    missing.length &&
      `missing: ${s.expected
        .filter(e => missing.includes(triple(e)))
        .slice(0, 3)
        .join('; ')}${missing.length > 3 ? ` … (+${missing.length - 3})` : ''}`,
    extra.length && `extra: ${extra.slice(0, 3).join('; ')}${extra.length > 3 ? ` … (+${extra.length - 3})` : ''}`,
  ]
    .filter(Boolean)
    .join(' | ')
  console.log(
    JSON.stringify({
      set: s.set,
      check: 'reactions',
      verdict: ok ? 'pass' : 'fail',
      found: have.length - extra.length,
      expected: want.length,
      details,
    }),
  )
}
process.exit(failed ? 1 : 0)
