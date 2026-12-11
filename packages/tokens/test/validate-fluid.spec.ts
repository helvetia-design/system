import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { validateFluid } from '../src/validate-fluid'

describe('S7 · validateFluid', () => {
  const dim = (value: number) => ({ $type: 'dimension', $value: { value, unit: 'px' } })
  const tree = (min: number, max: number, mobile = min, desktop = max, step = 4) => ({
    G: { a: dim(min), b: dim(max), m: dim(mobile), d: dim(desktop) },
    T: {
      $type: 'dimension',
      $value: '{G.a}',
      $extensions: {
        'com.helvetia.fluid': { min: '{G.a}', max: '{G.b}', step: { value: step, unit: 'px' } },
        'com.helvetia.responsive': { mobile: '{G.m}', tablet: '{G.m}', desktop: '{G.d}' },
      },
    },
  })

  it('passes a valid token', () => expect(validateFluid(tree(24, 32))).toEqual([]))
  it('fails max > 2.5 × min on text', () => {
    const t = tree(16, 48)
    expect(validateFluid({ 'G': t.G, '🔤 Text': { T: t.T } })[0]).toMatch(/2\.5/)
  })
  // WCAG 1.4.4 is about text; container gutters 16→64 are allowed.
  it('allows max > 2.5 × min outside text', () => expect(validateFluid(tree(16, 64))).toEqual([]))
  it('fails min ≠ mobile', () => expect(validateFluid(tree(24, 32, 20))[0]).toMatch(/mobile/))
  it('fails max ≠ desktop', () => expect(validateFluid(tree(24, 32, 24, 40))[0]).toMatch(/desktop/))
  it('fails non-multiple of step', () => expect(validateFluid(tree(24, 30))[0]).toMatch(/step/))
  it('accepts rem values (16px root)', () => {
    const t = tree(24, 32)
    t.G.a = { $type: 'dimension', $value: { value: 1.5, unit: 'rem' } }
    t.G.m = { $type: 'dimension', $value: { value: 1.5, unit: 'rem' } }
    expect(validateFluid(t)).toEqual([])
  })
  it('fails a fluid token without com.helvetia.responsive', () => {
    const t = tree(24, 32)
    delete (t.T.$extensions as Record<string, unknown>)['com.helvetia.responsive']
    expect(validateFluid(t)[0]).toMatch(/responsive/)
  })
  it.each([
    ['absent', undefined],
    ['non-px unit', { value: 4, unit: 'rem' }],
    ['string value', { value: '4', unit: 'px' }],
    ['zero', { value: 0, unit: 'px' }],
  ])('fails %s step', (_, step) => {
    const t = tree(24, 32)
    ;(t.T.$extensions['com.helvetia.fluid'] as Record<string, unknown>).step = step
    expect(validateFluid(t)[0]).toMatch(/step/)
  })
  it('accepts a non-integer px step', () => expect(validateFluid(tree(24, 32, 24, 32, 0.5))).toEqual([]))
  it('Base.tokens.json is valid', () => {
    const base = JSON.parse(readFileSync(resolve(__dirname, '../tokens/Base.tokens.json'), 'utf-8'))
    expect(validateFluid(base)).toEqual([])
  })
})
