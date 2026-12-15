import { describe, expect, it } from 'vitest'
import { getChartName } from '../chart.name'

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
