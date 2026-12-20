import { describe, expect, it } from 'vitest'
import { fluidDimensionValueToCss } from '../../packages/tokens/src/css-value.js'
import { mergeTokenTree } from '../../packages/tokens/src/config.brand.js'
import { registerCustomFormatters } from '../../packages/tokens/src/formatter.js'

const px = (value: number) => ({ value, unit: 'px' })

describe('fluidDimensionValueToCss', () => {
  // Evaluates `a + b·vw` from the emitted clamp at a viewport width, in px.
  const at = (css: string, vw: number) => {
    const [, min, mid, max] = /^clamp\(([^,]+), ([^,]+), ([^)]+)\)$/.exec(css)!
    const rem = (s: string) => (s.endsWith('rem') ? parseFloat(s) * 16 : parseFloat(s))
    const [, a, b] = /^(-?[\d.]+)rem \+ (-?[\d.]+)vw$/.exec(mid)!
    return Math.min(Math.max(parseFloat(a) * 16 + (parseFloat(b) / 100) * vw, rem(min)), rem(max))
  }
  const { clamp, rounded } = fluidDimensionValueToCss('48px', '80px')!

  it('is min at 360, max at 1440, linear between, fixed outside', () => {
    expect(at(clamp, 360)).toBeCloseTo(48)
    expect(at(clamp, 1440)).toBeCloseTo(80)
    expect(at(clamp, 900)).toBeCloseTo(64)
    expect(at(clamp, 320)).toBeCloseTo(48)
    expect(at(clamp, 2560)).toBeCloseTo(80)
  })

  it('writes a plain clamp and a round() wrapper', () => {
    expect(clamp).toBe('clamp(48px, 2.3333rem + 2.963vw, 80px)')
    expect(rounded).toBe(`round(nearest, ${clamp}, 2px)`)
  })

  it('accepts rem and returns null for anything else', () => {
    expect(fluidDimensionValueToCss('1rem', '2rem')!.clamp).toMatch(/^clamp\(1rem, /)
    expect(fluidDimensionValueToCss('var(--x)', '2rem')).toBeNull()
  })

  it('keeps min and max in order when mobile is larger than desktop', () => {
    expect(fluidDimensionValueToCss('32px', '16px')!.clamp).toMatch(/^clamp\(16px, .*, 32px\)$/)
  })
})

describe('CSS formatters with a fluid token', () => {
  const formats: Record<string, (args: unknown) => Promise<string>> = {}
  registerCustomFormatters({ registerFormat: (f: any) => (formats[f.name] = f.format) } as any)

  const token = (name: string, path: string[], value: unknown, extensions?: Record<string, unknown>) => ({
    name,
    path,
    $type: 'dimension',
    $value: value,
    value,
    original: { $value: value, $extensions: extensions },
  })
  const run = (format: string, fluid: boolean, mobile: unknown = px(16)) =>
    formats[format]({
      dictionary: {
        allTokens: [
          token('ds-alias-breakpoint-md', ['🔗 Alias', '📐 Breakpoint', 'Md'], '768px'),
          token('ds-alias-breakpoint-lg', ['🔗 Alias', '📐 Breakpoint', 'Lg'], '1024px'),
          token('ds-global-dimension-space16', ['🌐 Global', 'Space16'], '1rem'),
          token('ds-device-space-lg', ['📱 Device', 'Space', 'LG'], '1rem', {
            ...(fluid && { 'com.helvetia.fluid': true }),
            'com.helvetia.responsive': {
              mobile,
              tablet: px(24),
              desktop: px(32),
            },
          }),
        ],
      },
      file: { destination: 'x.css' },
      options: { outputReferences: true, selector: ':root' },
    })

  for (const format of ['ds/css/variables-responsive', 'ds/css/variables-brand']) {
    it(`${format}: emits clamp, @supports round(), fixed variants and no media override`, async () => {
      const css = await run(format, true)
      expect(css).toContain('--ds-device-space-lg: clamp(16px, 0.6667rem + 1.4815vw, 32px);')
      expect(css).toMatch(/@supports \(width: round\(1px, 1px\)\) \{[^@]*--ds-device-space-lg: round\(nearest, clamp\(/)
      expect(css).toContain('--ds-device-space-lg-mobile: 16px;')
      expect(css).toContain('--ds-device-space-lg-tablet: 24px;')
      expect(css).toContain('--ds-device-space-lg-desktop: 32px;')
      expect(css).toContain('@media (min-width: 768px)')
      expect(css).toContain('@media (min-width: 1024px)')
      expect(css).not.toMatch(/--ds-device-space-lg: 24px/)
      expect(css).not.toMatch(/--ds-device-space-lg: 32px/)
    })

    it(`${format}: resolves a referenced min to a literal`, async () => {
      const css = await run(format, true, '{🌐 Global.Space16}')
      expect(css).not.toContain('var(--ds-global-dimension-space16)')
      expect(css).toContain('clamp(1rem')
    })

    it(`${format}: a stepped token is unchanged`, async () => {
      const css = await run(format, false)
      expect(css).not.toContain('clamp(')
      expect(css).not.toContain('@supports')
      expect(css).toMatch(/--ds-device-space-lg: 24px/)
    })
  }
})

describe('mergeTokenTree', () => {
  const leaf = (extensions: Record<string, unknown>) => ({ $value: '1rem', $extensions: extensions })

  it("keeps Base's fluid flag when a brand overrides the responsive values", () => {
    const base = { Space: { LG: leaf({ 'com.helvetia.fluid': true, 'com.helvetia.responsive': { mobile: 1 } }) } }
    const brand = { Space: { LG: leaf({ 'com.helvetia.responsive': { mobile: 2 } }) } }
    const merged = mergeTokenTree(base, brand) as any
    expect(merged.Space.LG.$extensions).toEqual({
      'com.helvetia.responsive': { mobile: 2 },
      'com.helvetia.fluid': true,
    })
  })

  it('lets the brand set its own fluid flag', () => {
    const base = { LG: leaf({ 'com.helvetia.fluid': true }) }
    const brand = { LG: leaf({ 'com.helvetia.fluid': false }) }
    expect((mergeTokenTree(base, brand) as any).LG.$extensions['com.helvetia.fluid']).toBe(false)
  })
})
