import { describe, expect, it } from 'vitest'
import { scaleLinear, scalePoint } from 'd3-scale'
import { fitAxisLabel, getTickCount, getTickStep, getTickValues, getYAxisWidth, layoutXTicks } from '../chart.ticks'
import { formatNumberTick } from '../chart.format'

const measure = (text: string) => text.length * 6

const base = { spacing: 60, rotate: true, wrap: false, trim: true, maxLength: 16, measure }

describe('tick layout (S8)', () => {
  it('trims labels at maxXAxisTickLength only when trimming is on', () => {
    const long = '12345678901234567890'
    expect(layoutXTicks([long], { ...base, spacing: 500 }).labels[0]).toBe('123456789012345…')
    expect(layoutXTicks([long], { ...base, spacing: 500, trim: false }).labels[0]).toBe(long)
  })

  it('keeps labels flat when they fit', () => {
    expect(layoutXTicks(['Jan', 'Feb'], base).angle).toBe(0)
  })

  it('rotates on overlap when rotation is allowed', () => {
    expect(layoutXTicks(['January 2024', 'February 2024'], base).angle).toBe(-30)
  })

  it('stays flat on overlap when rotation is off', () => {
    expect(layoutXTicks(['January 2024', 'February 2024'], { ...base, rotate: false }).angle).toBe(0)
  })

  it('wraps to at most two lines with wrapTicks instead of rotating', () => {
    const layout = layoutXTicks(['Alpha Beta Gamma Delta'], { ...base, wrap: true, spacing: 80 })
    expect(layout.angle).toBe(0)
    expect(layout.lines[0]).toHaveLength(2)
  })

  it('derives the tick count from the plot size', () => {
    expect(getTickCount('x', 800)).toBe(10)
    expect(getTickCount('x', 100)).toBe(2)
    expect(getTickCount('y', 400)).toBe(10)
    expect(getTickCount('y', 20)).toBe(2)
  })

  it('lets explicit ticks win and uses scale ticks otherwise', () => {
    const scale = scaleLinear().domain([0, 100]).range([0, 500])
    expect(getTickValues(scale, [1, 2, 3], 5)).toEqual([1, 2, 3])
    expect(getTickValues(scale, undefined, 5)).toEqual([0, 20, 40, 60, 80, 100])
  })

  it('thins ordinal ticks to the tick count', () => {
    const scale = scalePoint<string>().domain(['a', 'b', 'c', 'd', 'e', 'f']).range([0, 100])
    expect(getTickValues(scale, undefined, 3)).toEqual(['a', 'c', 'e'])
  })

  it('sizes the y axis from the widest label', () => {
    expect(getYAxisWidth(['1', '1,000', '10'], measure)).toBe(30 + 8)
  })
})

describe('tick step for uneven ticks (G5)', () => {
  it('uses the decimals of every tick, so 2.5 does not show as 3', () => {
    const ticks = [0, 1, 2.5, 10]
    expect(ticks.map(tick => formatNumberTick(tick, getTickStep(ticks), 'en-US'))).toEqual([
      '0.0',
      '1.0',
      '2.5',
      '10.0',
    ])
  })

  it('keeps the plain step for even ticks', () => {
    expect(getTickStep([0, 500, 1000])).toBe(500)
    expect(getTickStep([0, 0.5, 1])).toBe(0.5)
    expect(getTickStep([])).toBe(1)
  })
})

describe('fitAxisLabel', () => {
  it('keeps a label that fits into 90% of the axis', () => {
    expect(fitAxisLabel('Revenue', 100, measure)).toBe('Revenue')
    expect(fitAxisLabel(undefined, 100, measure)).toBeUndefined()
    expect(fitAxisLabel('', 100, measure)).toBe('')
  })

  it('shortens a label in proportion to the space', () => {
    expect(fitAxisLabel('Revenue in francs', 60, measure)).toBe('Revenue…')
  })

  it('scales the measured width by the font size ratio', () => {
    expect(fitAxisLabel('Revenue', 50, measure, 2)).toBe('Re…')
  })

  it('keeps the label when there is no space to fit into', () => {
    expect(fitAxisLabel('Revenue', 0, measure)).toBe('Revenue')
  })
})
