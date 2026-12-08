import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  CHART_COLOR_SCHEMES,
  CHART_DEFAULT_COLORS,
  createColorScale,
  getDashArray,
  getNamedSchemePalette,
  getValueColorStops,
  getSeriesColor,
  getSeriesStyle,
} from '../chart.colors'

const BRAND_GUIDE_COLORS = ['#000d6e', '#d9304c', '#1b5951', '#6c2273', '#b24a00', '#99172d', '#9f52cc', '#ff596f']

describe('built-in fallback colors (visual gate item 16)', () => {
  it('follow the brand guide order in TypeScript', () => {
    expect([...CHART_DEFAULT_COLORS]).toEqual(BRAND_GUIDE_COLORS)
  })

  it('follow the same order in the SCSS fallbacks', () => {
    const scss = readFileSync(resolve(process.cwd(), 'src/components/charts/common/chart.mixin.scss'), 'utf8')
    const list = scss
      .match(/\$default-colors:\s*([^;]+);/)?.[1]
      .replace(/'/g, '')
      .split(/,\s*/)
    expect(list).toEqual(BRAND_GUIDE_COLORS)
  })
})

const palette = Array.from({ length: 8 }, (_, i) => `var(--c${i + 1})`)

describe('series style (S6)', () => {
  it('cycles the color index at 8', () => {
    expect(getSeriesStyle(0).colorIndex).toBe(1)
    expect(getSeriesStyle(7).colorIndex).toBe(8)
    expect(getSeriesStyle(8).colorIndex).toBe(1)
  })

  it('gives series 1 to 8 a unique marker shape and fill pair', () => {
    const pairs = Array.from({ length: 8 }, (_, i) => {
      const style = getSeriesStyle(i)
      return `${style.marker}-${style.markerFilled}`
    })
    expect(new Set(pairs).size).toBe(8)
  })

  it('changes the dash pattern per cycle of eight', () => {
    expect([0, 7, 8, 16, 24, 32].map(i => getSeriesStyle(i).dash)).toEqual([0, 0, 1, 2, 3, 0])
  })

  it('makes every series unique by marker, fill and dash up to 32', () => {
    const keys = Array.from({ length: 32 }, (_, i) => {
      const style = getSeriesStyle(i)
      return `${style.marker}-${style.markerFilled}-${style.dash}`
    })
    expect(new Set(keys).size).toBe(32)
  })

  it('derives the dash array from the line width, solid has none', () => {
    expect(getDashArray(0, 2)).toBeUndefined()
    expect(getDashArray(1, 2)).toBe('8 4')
    expect(getDashArray(2, 2)).toBe('2 4')
    expect(getDashArray(3, 2)).toBe('8 4 2 4')
  })
})

describe('series color (S6)', () => {
  it('uses the palette by index and wraps', () => {
    expect(getSeriesColor('a', 0, { palette })).toBe('var(--c1)')
    expect(getSeriesColor('a', 9, { palette })).toBe('var(--c2)')
  })

  it('lets scheme.domain replace the palette', () => {
    expect(getSeriesColor('a', 1, { palette, scheme: { domain: ['#111', '#222'] } })).toBe('#222')
    expect(getSeriesColor('a', 2, { palette, scheme: { domain: ['#111', '#222'] } })).toBe('#111')
  })

  it('lets a customColors list win by series name', () => {
    const customColors = [{ name: 'b', value: '#abc' }]
    expect(getSeriesColor('b', 0, { palette, customColors })).toBe('#abc')
    expect(getSeriesColor('a', 0, { palette, customColors })).toBe('var(--c1)')
  })

  it('lets a customColors function win and falls through on an empty result', () => {
    const customColors = (name: string) => (name === 'b' ? '#def' : '')
    expect(getSeriesColor('b', 0, { palette, customColors })).toBe('#def')
    expect(getSeriesColor('a', 0, { palette, customColors })).toBe('var(--c1)')
  })
})

describe('color scales (S6)', () => {
  it('interpolates a linear scale between the colors', () => {
    const scale = createColorScale('linear', [0, 10], ['#000000', '#ffffff'])
    expect(scale(0)).toBe('rgb(0, 0, 0)')
    expect(scale(10)).toBe('rgb(255, 255, 255)')
  })

  it('buckets a quantile scale', () => {
    const scale = createColorScale('quantile', [0, 25, 50, 75, 100], ['#a', '#b', '#c', '#d'])
    expect(scale(5)).toBe('#a')
    expect(scale(95)).toBe('#d')
  })

  it('puts one gradient stop per color across the value domain for a linear scheme', () => {
    expect(getValueColorStops('linear', [10, 30, 20], ['#000000', '#888888', '#ffffff'])).toEqual([
      { value: 10, color: '#000000' },
      { value: 20, color: '#888888' },
      { value: 30, color: '#ffffff' },
    ])
  })

  it('puts hard gradient stops at the quantile thresholds for a quantile scheme', () => {
    expect(getValueColorStops('quantile', [10, 20, 30, 40], ['#a', '#b'])).toEqual([
      { value: 10, color: '#a' },
      { value: 25, color: '#a' },
      { value: 25, color: '#b' },
      { value: 40, color: '#b' },
    ])
  })

  it('maps an ordinal scale by name', () => {
    const scale = createColorScale('ordinal', ['x', 'y'], ['#1', '#2'])
    expect(scale('y')).toBe('#2')
  })
})

describe('named schemes (gate decision 26)', () => {
  it('lists the four family names', () => {
    expect([...CHART_COLOR_SCHEMES]).toEqual(['red', 'green', 'purple', 'tangerine'])
  })

  it('builds five family tokens and the primary accent as sixth color', () => {
    expect(getNamedSchemePalette('green', '--_x-')).toEqual([
      'var(--_x-scheme-green-color-1)',
      'var(--_x-scheme-green-color-2)',
      'var(--_x-scheme-green-color-3)',
      'var(--_x-scheme-green-color-4)',
      'var(--_x-scheme-green-color-5)',
      'var(--_x-color-1)',
    ])
  })

  it('cycles color and dash at the size of a six-color scheme', () => {
    expect(getSeriesStyle(5, 6).dash).toBe(0)
    expect(getSeriesStyle(6, 6).dash).toBe(1)
    expect(getSeriesStyle(6, 6).colorIndex).toBe(1)
  })
})
