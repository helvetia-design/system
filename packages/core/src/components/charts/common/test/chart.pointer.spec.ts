import { describe, expect, it } from 'vitest'
import { buildSeriesModel, type SeriesModel, type SeriesModelInput } from '../chart.series-model'
import {
  hitTestSeries,
  isHeadingToTooltip,
  resolvePointerHover,
  type SeriesHit,
  type SeriesHover,
} from '../chart.pointer'
import type { ChartSeries } from '../chart.interfaces'

const input = (overrides: Partial<SeriesModelInput> = {}): SeriesModelInput => ({
  width: 600,
  height: 400,
  results: [
    {
      name: 'A',
      series: [
        { name: 1, value: 10 },
        { name: 2, value: 30 },
        { name: 3, value: 20 },
      ],
    },
  ],
  xScaleType: 'auto',
  timeline: false,
  timelineHeight: 48,
  referenceLines: [],
  autoScale: false,
  xAxis: true,
  yAxis: true,
  roundDomains: 'y',
  trimXAxisTicks: true,
  trimYAxisTicks: true,
  maxXAxisTickLength: 16,
  maxYAxisTickLength: 16,
  rotateXAxisTicks: true,
  wrapTicks: false,
  locale: 'de-CH',
  tickFontSize: 14,
  measureText: text => text.length * 8,
  palette: ['#000001', '#000002', '#000003'],
  resolvedSchemeColors: ['#000001', '#000002', '#000003'],
  schemeType: 'ordinal',
  curve: 'linear',
  gradientId: 'gradient',
  tryFormat: (_label, formatter, argument) => String(formatter(argument)),
  log: () => undefined,
  metricsVersion: 0,
  ...overrides,
})
const build = (value: SeriesModelInput) => buildSeriesModel(value, () => '')

const svgAt = (left = 0, top = 0, width = 600): SVGElement =>
  ({
    getBoundingClientRect: () => ({ left, top, width, height: 400, right: left + width, bottom: top + 400 }),
  }) as SVGElement

const stacked: ChartSeries[] = [
  {
    name: 'Large',
    series: [
      { name: 1, value: 100 },
      { name: 2, value: 100 },
    ],
  },
  {
    name: 'Small',
    series: [
      { name: 1, value: 10 },
      { name: 2, value: 10 },
    ],
  },
]

const pointerAt = (model: SeriesModel, column: number, value: number, left = 0, top = 0) => ({
  clientX: left + model.plotLeft + model.columns[column].x,
  clientY: top + model.plotTop + model.yScale(value),
})

describe('hitTestSeries', () => {
  it('returns undefined without a model, svg or columns', () => {
    const model = build(input())
    expect(hitTestSeries(undefined, svgAt(), 0, 0, 10)).toBeUndefined()
    expect(hitTestSeries(model, undefined, 0, 0, 10)).toBeUndefined()
    expect(hitTestSeries(build(input({ results: [] })), svgAt(), 0, 0, 10)).toBeUndefined()
  })

  it('returns undefined for an svg without width', () => {
    expect(hitTestSeries(build(input()), svgAt(0, 0, 0), 10, 10, 10)).toBeUndefined()
  })

  it('finds the nearest column and the screen x of that column', () => {
    const model = build(input())
    const { clientX, clientY } = pointerAt(model, 1, 30, 20, 10)
    const hit = hitTestSeries(model, svgAt(20, 10), clientX + 3, clientY, 10)
    expect(hit?.column).toBe(1)
    expect(hit?.screenX).toBeCloseTo(clientX)
  })

  it('sets point only within the radius and always sets nearest', () => {
    const model = build(input())
    const { clientX, clientY } = pointerAt(model, 1, 30)
    expect(hitTestSeries(model, svgAt(), clientX, clientY + 5, 10)).toMatchObject({ point: 0, nearest: 0 })
    expect(hitTestSeries(model, svgAt(), clientX, clientY + 50, 10)).toMatchObject({ point: undefined, nearest: 0 })
  })

  it('scales pointer coordinates when the svg is rendered smaller than the model', () => {
    const model = build(input())
    const { clientX, clientY } = pointerAt(model, 2, 20)
    const hit = hitTestSeries(model, svgAt(0, 0, 300), clientX / 2, clientY / 2, 10)
    expect(hit).toMatchObject({ column: 2, point: 0 })
  })

  it('reaches a small series that lies under a larger one in the same column', () => {
    const model = build(input({ results: stacked }))
    const { clientX, clientY } = pointerAt(model, 0, 10)
    expect(hitTestSeries(model, svgAt(), clientX, clientY, 10)).toMatchObject({ column: 0, point: 1, nearest: 1 })
    const top = pointerAt(model, 0, 100)
    expect(hitTestSeries(model, svgAt(), top.clientX, top.clientY, 10)).toMatchObject({ column: 0, point: 0 })
  })

  it('ignores series without a value in the column', () => {
    const results: ChartSeries[] = [
      { name: 'A', series: [{ name: 1, value: 10 }] },
      {
        name: 'B',
        series: [
          { name: 1, value: null },
          { name: 2, value: 50 },
        ],
      },
    ]
    const model = build(input({ results }))
    const { clientX, clientY } = pointerAt(model, 0, 10)
    expect(hitTestSeries(model, svgAt(), clientX, clientY, 10)).toMatchObject({ column: 0, nearest: 0 })
  })
})

const hover = (overrides: Partial<SeriesHover> = {}): SeriesHover => ({
  column: 0,
  clientX: 100,
  clientY: 50,
  ...overrides,
})

const tooltipAt = (left: number, right: number, top = 0, bottom = 100, hidden = false): HTMLElement =>
  ({ hidden, getBoundingClientRect: () => ({ left, right, top, bottom }) }) as HTMLElement

describe('isHeadingToTooltip', () => {
  it('is false without a tooltip or for a hidden tooltip', () => {
    expect(isHeadingToTooltip(undefined, 120, 50, hover())).toBe(false)
    expect(isHeadingToTooltip(tooltipAt(150, 250, 0, 100, true), 120, 50, hover())).toBe(false)
  })

  it('is true in the gap between the column and a tooltip on the right', () => {
    const tooltip = tooltipAt(150, 250)
    expect(isHeadingToTooltip(tooltip, 120, 50, hover())).toBe(true)
    expect(isHeadingToTooltip(tooltip, 90, 50, hover())).toBe(false)
    expect(isHeadingToTooltip(tooltip, 150, 50, hover())).toBe(false)
  })

  it('is true in the gap between the column and a tooltip on the left', () => {
    const tooltip = tooltipAt(10, 60)
    expect(isHeadingToTooltip(tooltip, 80, 50, hover())).toBe(true)
    expect(isHeadingToTooltip(tooltip, 120, 50, hover())).toBe(false)
    expect(isHeadingToTooltip(tooltip, 60, 50, hover())).toBe(false)
  })

  it('is false above or below the tooltip', () => {
    const tooltip = tooltipAt(150, 250)
    expect(isHeadingToTooltip(tooltip, 120, -1, hover())).toBe(false)
    expect(isHeadingToTooltip(tooltip, 120, 101, hover())).toBe(false)
  })
})

describe('resolvePointerHover', () => {
  const hit: SeriesHit = { column: 1, screenX: 200, point: 0, nearest: 0 }

  it('creates a hover at the screen x of the column and the pointer y', () => {
    expect(resolvePointerHover(undefined, hit, 205, 60, undefined)).toEqual({
      column: 1,
      clientX: 200,
      clientY: 60,
      point: 0,
      nearest: 0,
    })
  })

  it('keeps the hover while the pointer crosses the gap to the tooltip', () => {
    const previous = hover({ column: 0, clientX: 100 })
    expect(resolvePointerHover(previous, hit, 120, 50, tooltipAt(150, 250))).toBe('keep')
  })

  it('replaces the hover for a point change in the same column while the pointer is in the tooltip gap', () => {
    const previous = hover({ column: 1, clientX: 100, point: undefined, nearest: 0 })
    expect(resolvePointerHover(previous, hit, 120, 50, tooltipAt(150, 250))).toMatchObject({ column: 1, point: 0 })
  })

  it('replaces the hover when the column changes and the pointer is not heading to the tooltip', () => {
    const previous = hover({ column: 0, clientX: 100 })
    expect(resolvePointerHover(previous, hit, 190, 500, tooltipAt(300, 400))).toMatchObject({ column: 1 })
  })

  it('follows the pointer when column, point and nearest stay the same', () => {
    const previous = hover({ column: 1, point: 0, nearest: 0 })
    expect(resolvePointerHover(previous, hit, 205, 70, undefined)).toBe('follow')
  })

  it('replaces the hover when the point changes within the column', () => {
    const previous = hover({ column: 1, point: undefined, nearest: 0 })
    expect(resolvePointerHover(previous, hit, 205, 70, undefined)).toMatchObject({ column: 1, point: 0 })
  })

  it('does not keep or follow a hover driven by the keyboard', () => {
    const previous = hover({ column: 1, point: 0, nearest: 0, cell: {} as Element })
    expect(resolvePointerHover(previous, hit, 205, 70, undefined)).toMatchObject({ column: 1, clientY: 70 })
    const other = hover({ column: 0, clientX: 100, cell: {} as Element })
    expect(resolvePointerHover(other, hit, 120, 50, tooltipAt(150, 250))).toMatchObject({ column: 1 })
  })
})
