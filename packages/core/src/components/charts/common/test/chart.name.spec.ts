import { describe, expect, it, vi } from 'vitest'
import { createNameWarning, getAxisName, getChartName } from '../chart.name'

const root = (texts: Record<string, string>) =>
  ({ getElementById: (id: string) => (id in texts ? { textContent: texts[id] } : null) }) as unknown as Document

describe('getChartName', () => {
  it('prefers aria-label', () => {
    expect(
      getChartName({ 'aria-label': ' Sales ', 'aria-labelledby': 'a' }, 'Heading', root({ a: 'A' }), 'Chart'),
    ).toEqual({ name: 'Sales', fallback: false, fromHeading: false })
  })

  it('joins the texts of the aria-labelledby elements and skips missing ids', () => {
    const name = getChartName({ 'aria-labelledby': 'a  missing b' }, 'Heading', root({ a: ' One ', b: 'Two' }), 'Chart')
    expect(name).toEqual({ name: 'One Two', fallback: false, fromHeading: false })
  })

  it('uses the heading when no label resolves', () => {
    expect(getChartName({ 'aria-labelledby': 'missing' }, ' Revenue ', root({}), 'Chart')).toEqual({
      name: 'Revenue',
      fallback: false,
      fromHeading: true,
    })
  })

  it('falls back to the translated name', () => {
    expect(getChartName({}, '  ', root({}), 'Chart')).toEqual({ name: 'Chart', fallback: true, fromHeading: false })
  })
})

describe('getAxisName', () => {
  it('adds the axis label in brackets', () => {
    expect(getAxisName('Y axis', ' Revenue ')).toBe('Y axis (Revenue)')
  })

  it('uses the word alone without a label', () => {
    expect(getAxisName('Y axis', '  ')).toBe('Y axis')
    expect(getAxisName('Y axis', undefined)).toBe('Y axis')
  })
})

describe('createNameWarning', () => {
  it('warns once, and only for the fallback name', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const check = createNameWarning('ds-bar-chart')
    check({ name: 'Sales', fallback: false, fromHeading: false })
    expect(warn).not.toHaveBeenCalled()
    check({ name: 'Chart', fallback: true, fromHeading: false })
    check({ name: 'Chart', fallback: true, fromHeading: false })
    expect(warn).toHaveBeenCalledOnce()
    expect(warn).toHaveBeenCalledWith(
      '[ds-bar-chart] The chart has no accessible name. Set `aria-label` or `aria-labelledby`.',
    )
    warn.mockRestore()
  })
})
