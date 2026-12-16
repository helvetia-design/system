import { describe, expect, it } from 'vitest'
import { buildValueAxis, pickAxisInput, pickTextMetrics, sameInput, type ValueAxisInput } from '../chart.model'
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
