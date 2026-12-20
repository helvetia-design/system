import { describe, expect, it, vi } from 'vitest'
import { createColorResolver, resolveColor, resolveLength, resolvePx } from '../chart.css'

describe('chart css probes', () => {
  it('returns the fallback without an element or when the property does not resolve', () => {
    expect(resolvePx(document.createElement('div'), '--x', 12)).toBe(12)
    expect(resolvePx(undefined, '--x', 12)).toBe(12)
    expect(resolveLength(undefined, '--x', 8)).toBe(8)
  })

  it('returns a color without var() as it was passed', () => {
    expect(resolveColor(document.createElement('div'), '#fff')).toBe('#fff')
    expect(resolveColor(undefined, 'var(--x)')).toBe('var(--x)')
  })
})

describe('createColorResolver', () => {
  it('resolves each color once until it is cleared', () => {
    const el = document.createElement('div')
    const getEl = vi.fn(() => el)
    const colors = createColorResolver(getEl)
    colors.resolve('var(--a)')
    colors.resolve('var(--a)')
    expect(getEl).toHaveBeenCalledTimes(1)
    colors.resolve('var(--b)')
    expect(getEl).toHaveBeenCalledTimes(2)
    colors.clear()
    colors.resolve('var(--a)')
    expect(getEl).toHaveBeenCalledTimes(3)
  })
})
