import { describe, expect, it } from 'vitest'
import {
  buildValueAxis,
  getAxisLabelOffsets,
  getAxisTextSizes,
  getRoughPlotHeight,
  getXTickHeight,
  pickAxisInput,
  pickTextMetrics,
  sameInput,
  type ValueAxisInput,
} from '../chart.model'
import { TICK_MARK } from '../chart-axis'
import { CHART_MARGIN, CHART_TICK_GAP } from '../chart.layout'
import { createTryFormat } from '../chart.format'

const measure = (text: string) => text.length * 6

const input = (overrides: Partial<ValueAxisInput> = {}): ValueAxisInput => ({
  domain: [0, 95],
  roughLength: 320,
  round: true,
  show: true,
  locale: 'de-CH',
  formattingName: 'yAxisTickFormatting',
  tryFormat: createTryFormat(() => undefined),
  trim: true,
  maxLength: 16,
  measure,
  ...overrides,
})

describe('sameInput', () => {
  it('compares key by key, by identity', () => {
    const base = { a: 1, list: [1] }
    expect(sameInput(base, { ...base })).toBe(true)
    expect(sameInput(undefined, base)).toBe(false)
    expect(sameInput(base, { ...base, a: 2 })).toBe(false)
    expect(sameInput(base, { ...base, list: [1] })).toBe(false)
    expect(sameInput({ a: 1 } as typeof base, base)).toBe(false)
  })
})

describe('buildValueAxis', () => {
  it('rounds the domain to the ticks and maps a vertical axis bottom to top', () => {
    const axis = buildValueAxis(input())
    const scale = axis.scale(300)
    expect(axis.tickValues[0]).toBe(0)
    expect(axis.tickValues[axis.tickValues.length - 1]).toBe(100)
    expect(scale(0)).toBe(300)
    expect(scale(100)).toBe(0)
    expect(axis.labels).toEqual(axis.tickValues.map(String))
  })

  it('keeps the raw domain without rounding', () => {
    expect(buildValueAxis(input({ round: false })).scale(300)(95)).toBe(0)
  })

  it('reserves the widest label plus padding and tick mark, and nothing when hidden', () => {
    const axis = buildValueAxis(input())
    expect(axis.width).toBeGreaterThan(measure('100'))
    const hidden = buildValueAxis(input({ show: false }))
    expect(hidden.tickValues).toEqual([])
    expect(hidden.width).toBe(0)
  })

  it('uses explicit ticks', () => {
    expect(buildValueAxis(input({ ticks: [0, 50] })).tickValues).toEqual([0, 50])
  })

  it('formats with the custom formatter, trims, and falls back when the formatter throws', () => {
    const custom = buildValueAxis(input({ ticks: [10], formatting: value => `${value} francs per month` }))
    expect(custom.labels).toEqual(['10 francs per m…'])
    const untrimmed = buildValueAxis(
      input({ ticks: [10], trim: false, formatting: value => `${value} francs per month` }),
    )
    expect(untrimmed.labels).toEqual(['10 francs per month'])
    const failing = buildValueAxis(
      input({
        ticks: [10],
        formatting: () => {
          throw new Error('boom')
        },
      }),
    )
    expect(failing.labels).toEqual(['10'])
  })

  it('maps a horizontal axis left to right with the x tick spacing and no label column', () => {
    const axis = buildValueAxis(input({ orientation: 'horizontal', roughLength: 400 }))
    const scale = axis.scale(400)
    expect(scale(0)).toBe(0)
    expect(scale(100)).toBe(400)
    expect(axis.tickCount).toBe(5)
    expect(axis.width).toBe(0)
  })
})

describe('pickAxisInput', () => {
  it('reads the axis props and nothing else', () => {
    const source = { xAxis: true, yAxis: false, xAxisLabel: 'X', wrapTicks: true, heading: 'Sales' }
    const picked = pickAxisInput(source)
    expect(picked).toMatchObject({ xAxis: true, yAxis: false, xAxisLabel: 'X', wrapTicks: true })
    expect(picked).not.toHaveProperty('heading')
  })
})

describe('pickTextMetrics', () => {
  it('reads the font sizes and the measurer', () => {
    const measureText = () => 10
    expect(pickTextMetrics({ tickFontSize: 12, axisLabelFontSize: 16, measureText })).toEqual({
      tickFontSize: 12,
      axisLabelFontSize: 16,
      measureText,
    })
  })
})

describe('axis layout helpers', () => {
  const axes = { tickFontSize: 10, axisLabelFontSize: 16, xAxis: true, yAxis: true }

  it('sizes the axis label room only for a shown axis with a label', () => {
    expect(getAxisTextSizes({ ...axes, xAxisLabel: 'Year', yAxisLabel: '' })).toEqual({
      lineHeight: 12,
      labelFontSize: 16,
      xLabelHeight: 24,
      yLabelWidth: 0,
    })
    expect(getAxisTextSizes({ ...axes, xAxis: false, xAxisLabel: 'Year' }).xLabelHeight).toBe(0)
    expect(getAxisTextSizes({ tickFontSize: 10, xAxis: true, yAxis: true }).labelFontSize).toBe(10)
  })

  it('reserves the tick mark, the gap XAxis draws and the label lines', () => {
    const measure = (text: string) => text.length * 5
    const flat = { labels: ['A', 'B'], lines: [['A'], ['B', 'b']], angle: 0 as const }
    expect(getXTickHeight(flat, { show: true, fontSize: 10, lineHeight: 12, measure })).toBe(
      TICK_MARK + CHART_TICK_GAP + 24,
    )
    const rotated = { labels: ['ABCD'], lines: [['ABCD']], angle: -30 as const }
    expect(getXTickHeight(rotated, { show: true, fontSize: 10, lineHeight: 12, measure })).toBeCloseTo(
      TICK_MARK + CHART_TICK_GAP + 20 * 0.5 + 10,
    )
    expect(getXTickHeight(flat, { show: false, fontSize: 10, lineHeight: 12, measure })).toBe(0)
  })

  it('estimates the plot height before the x ticks are laid out', () => {
    const base = { height: 400, margin: CHART_MARGIN, below: 20, fontSize: 10 }
    expect(getRoughPlotHeight({ ...base, xAxis: false })).toBe(360)
    expect(getRoughPlotHeight({ ...base, xAxis: true })).toBe(360 - 20 - TICK_MARK)
    expect(getRoughPlotHeight({ ...base, height: 10, xAxis: true })).toBe(0)
  })

  it('puts the x label below the x ticks and the y label left of the y ticks', () => {
    const sizes = getAxisTextSizes({ ...axes, xAxisLabel: 'X', yAxisLabel: 'Y' })
    expect(getAxisLabelOffsets({ plotHeight: 300, xTickHeight: 20, yAxisWidth: 40, sizes })).toEqual({
      xLabelY: 324,
      yLabelX: -60,
    })
  })
})
