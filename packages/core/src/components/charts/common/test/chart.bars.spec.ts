import { describe, expect, it } from 'vitest'
import { getBarPath, getBarRect } from '../chart.bars'

const vertical = (value: number) => 200 - 2 * value
const horizontal = (value: number) => 100 + 2 * value

describe('getBarRect', () => {
  it('grows a positive vertical bar up from the zero line', () => {
    expect(getBarRect(50, 10, 40, vertical, 'vertical')).toEqual({ x: 10, y: 100, width: 40, height: 100, end: 'top' })
  })

  it('grows a negative vertical bar down from the zero line', () => {
    expect(getBarRect(-25, 10, 40, vertical, 'vertical')).toEqual({
      x: 10,
      y: 200,
      width: 40,
      height: 50,
      end: 'bottom',
    })
  })

  it('grows a horizontal bar right for positive and left for negative values', () => {
    expect(getBarRect(50, 10, 40, horizontal, 'horizontal')).toEqual({
      x: 100,
      y: 10,
      width: 100,
      height: 40,
      end: 'right',
    })
    expect(getBarRect(-25, 10, 40, horizontal, 'horizontal')).toEqual({
      x: 50,
      y: 10,
      width: 50,
      height: 40,
      end: 'left',
    })
  })

  it('gives a zero value no length', () => {
    expect(getBarRect(0, 10, 40, vertical, 'vertical').height).toBe(0)
  })
})

describe('getBarPath', () => {
  const rect = { x: 10, y: 100, width: 40, height: 100 }

  it('rounds the two corners at the value end and keeps the baseline square', () => {
    expect(getBarPath({ ...rect, end: 'top' }, 4)).toBe('M10,200V104A4,4 0 0 1 14,100H46A4,4 0 0 1 50,104V200Z')
    expect(getBarPath({ ...rect, end: 'bottom' }, 4)).toBe('M10,100V196A4,4 0 0 0 14,200H46A4,4 0 0 0 50,196V100Z')
    expect(getBarPath({ ...rect, end: 'right' }, 4)).toBe('M10,100H46A4,4 0 0 1 50,104V196A4,4 0 0 1 46,200H10Z')
    expect(getBarPath({ ...rect, end: 'left' }, 4)).toBe('M50,100H14A4,4 0 0 0 10,104V196A4,4 0 0 0 14,200H50Z')
  })

  it('limits the radius to half the thickness and to the length', () => {
    expect(getBarPath({ x: 0, y: 0, width: 4, height: 100, end: 'top' }, 5)).toContain('A2,2')
    expect(getBarPath({ x: 0, y: 0, width: 40, height: 3, end: 'top' }, 5)).toContain('A3,3')
  })

  it('draws a plain rectangle without a radius, and nothing without a length', () => {
    expect(getBarPath({ ...rect, end: 'top' }, 0)).toBe('M10,100H50V200H10Z')
    expect(getBarPath({ x: 0, y: 0, width: 40, height: 0, end: 'top' }, 4)).toBe('')
  })
})
