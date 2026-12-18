// Reads the generated dist/ — turbo runs `build` before `test` (packages/tokens/turbo.json).
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const dist = (file: string) => readFileSync(resolve(__dirname, '../dist', file), 'utf-8')

const CSS_FILES = [
  'css/base.tokens.css',
  'css/base.override.css',
  'css/orange-vacations.tokens.css',
  'css/orange-vacations.override.css',
]

/** Device var names declared at top level and inside each `@media` block, keyed by its condition. */
const deviceVarsByBlock = (css: string) => {
  const blocks: Record<string, string[]> = {}
  const mediaStart = css.indexOf('@media')
  const names = (chunk: string) => [...chunk.matchAll(/^\s*(--ds-device-[\w-]+):/gm)].map(m => m[1]).sort()
  blocks.base = names(mediaStart === -1 ? css : css.slice(0, mediaStart))
  for (const m of css.matchAll(/@media (\(width[^{]+)\{([\s\S]*?)\n\}\n/g)) blocks[m[1].trim()] = names(m[2])
  return blocks
}

describe('S0 · build output (Base + OrangeVacations)', () => {
  it.each(CSS_FILES)('%s declares the device vars at base, md and lg', file => {
    const blocks = deviceVarsByBlock(dist(file))
    expect(Object.keys(blocks)).toEqual(['base', '(width >= 48em)', '(width >= 64em)'])
    expect(blocks.base.length).toBeGreaterThan(0)
    expect(blocks['(width >= 48em)']).toEqual(blocks['(width >= 64em)'])
  })

  it('brand files declare the same device vars as Base', () => {
    const base = deviceVarsByBlock(dist('css/base.tokens.css'))
    for (const file of CSS_FILES.slice(1)) expect(deviceVarsByBlock(dist(file))).toEqual(base)
  })
})

describe('S1 · stepped device blocks use em range syntax', () => {
  it.each(CSS_FILES)('%s has no px media query', file => {
    const css = dist(file)
    expect(css).not.toMatch(/@media[^{]*px/)
    expect(css).toContain('@media (width >= 48em)')
    expect(css).toContain('@media (width >= 64em)')
  })
})

describe('S2 · breakpoint tokens in sass and JS', () => {
  const expected = { sm: 0, md: 768, lg: 1024, xl: 1600 }

  it('sass resolves $ds-alias-breakpoint-* to px', () => {
    const scss = dist('sass/base.tokens.scss')
    const vars = Object.fromEntries([...scss.matchAll(/^\$([\w-]+): ([^;]+);/gm)].map(m => [m[1], m[2].trim()]))
    const resolveVar = (name: string): string => {
      const value = vars[name]
      return value?.startsWith('$') ? resolveVar(value.slice(1)) : value
    }
    for (const [key, px] of Object.entries(expected)) {
      expect(resolveVar(`ds-alias-breakpoint-${key}`), key).toBe(px === 0 ? '0px' : `${px}px`)
    }
  })

  it('JS exports DsAliasBreakpoint* as px numbers', async () => {
    const js = await import('../dist/js/base.tokens.js')
    expect({
      sm: js.DsAliasBreakpointSm,
      md: js.DsAliasBreakpointMd,
      lg: js.DsAliasBreakpointLg,
      xl: js.DsAliasBreakpointXl,
    }).toEqual(expected)
  })

  it('no longer ships the removed tablet/desktop breakpoint tokens', async () => {
    const js = await import('../dist/js/base.tokens.js')
    for (const name of ['Tablet', 'Desktop', 'DesktopLg', 'DesktopXl', 'Desktop2Xl']) {
      expect((js as Record<string, unknown>)[`DsAliasBreakpoint${name}`], name).toBeUndefined()
    }
    expect(dist('sass/base.tokens.scss')).not.toMatch(/\$ds-alias-breakpoint-(tablet|desktop)/)
    expect(dist('css/base.tokens.css')).not.toMatch(/--ds-alias-breakpoint-(tablet|desktop)/)
  })
})

describe('S1 · breakpointQuery reads Alias MD/LG from the token tree', () => {
  const dict = (md: string, lg: string) =>
    ({
      allTokens: [
        { path: ['🔗 Alias', '📐 Breakpoint', 'MD'], $value: md },
        { path: ['🔗 Alias', '📐 Breakpoint', 'LG'], $value: lg },
      ],
    }) as never

  it('derives em from the token value, not a hardcoded px', async () => {
    const { breakpointQuery } = await import('../src/formatter')
    expect(breakpointQuery(dict('800px', '1200px'), 'MD')).toBe('(width >= 50em)')
    expect(breakpointQuery(dict('800px', '1200px'), 'LG')).toBe('(width >= 75em)')
  })

  it('throws when the token is missing or not px', async () => {
    const { breakpointQuery } = await import('../src/formatter')
    expect(() => breakpointQuery(dict('50em', '1024px'), 'MD')).toThrow(/must resolve to px/)
    expect(() => breakpointQuery({ allTokens: [] } as never, 'LG')).toThrow(/must resolve to px/)
  })
})
