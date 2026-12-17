import { describe, expect, it } from 'vitest'
import { buildAreaChartModel, type AreaChartModelInput } from '../area-chart.model'
import { CHART_CURVES, type ChartSeries } from '../../common/chart.interfaces'

const input = (overrides: Partial<AreaChartModelInput> = {}): AreaChartModelInput => ({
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

const series = (values: (number | null)[], name = 'A'): ChartSeries => ({
  name,
  series: values.map((value, index) => ({ name: index + 1, value })),
})

/** The y coordinates of the points of an SVG path that uses only M, L and Z commands. */
const pathYs = (d: string): number[] => [...d.matchAll(/[ML]([-\d.e]+),([-\d.e]+)/g)].map(match => Number(match[2]))

describe('buildAreaChartModel', () => {
  it('draws one closed area per series, in data order', () => {
    const model = buildAreaChartModel(input({ results: [series([10, 30, 20]), series([5, 6, 7], 'B')] }))
    expect(model.paths).toHaveLength(2)
    expect(model.paths[0].area).toMatch(/^M.*Z$/)
    expect(model.paths[1].area).not.toBe(model.paths[0].area)
  })

  it('grows positive data from the plot bottom', () => {
    const model = buildAreaChartModel(input())
    expect(model.baseline).toBeCloseTo(model.plotHeight)
    expect(Math.max(...pathYs(model.paths[0].area))).toBeCloseTo(model.plotHeight)
  })

  it('grows from the zero line when the data has negative values', () => {
    const model = buildAreaChartModel(input({ results: [series([10, -20, 30])] }))
    expect(model.baseline).toBeCloseTo(model.yScale(0))
    expect(model.baseline).toBeGreaterThan(0)
    expect(model.baseline).toBeLessThan(model.plotHeight)
    expect(Math.max(...pathYs(model.paths[0].area))).toBeGreaterThan(model.baseline)
  })

  it('grows from the plot bottom with autoScale, where zero lies below the domain', () => {
    const model = buildAreaChartModel(input({ autoScale: true, results: [series([100, 120, 110])] }))
    expect(model.yDomain[0]).toBeGreaterThan(0)
    expect(model.baseline).toBeCloseTo(model.plotHeight)
  })

  it('grows from the plot top when every value is negative', () => {
    const model = buildAreaChartModel(input({ results: [series([-10, -30])] }))
    expect(model.baseline).toBeCloseTo(0)
  })

  it('splits the area at a point without a value', () => {
    const model = buildAreaChartModel(input({ results: [series([10, 20, null, 30, 40])] }))
    expect(model.paths[0].area.match(/M/g)).toHaveLength(2)
    expect(model.paths[0].area.match(/Z/g)).toHaveLength(2)
  })

  it('ignores min and max: no range in the y domain, the rows or the lookup', () => {
    const results: ChartSeries[] = [
      {
        name: 'A',
        series: [
          { name: 1, value: 10, min: -50, max: 500 },
          { name: 2, value: 20 },
        ],
      },
    ]
    const model = buildAreaChartModel(input({ results }))
    expect(model.yDomain).toEqual([0, 20])
    expect(model.lookup[0].get('1')).not.toHaveProperty('min')
    expect(model.rows[0].cells[0].item).not.toHaveProperty('max')
  })

  it('draws closed areas in the timeline from its own zero line', () => {
    const model = buildAreaChartModel(input({ timeline: true }))
    const d = model.timeline!.paths[0].d
    expect(d).toMatch(/^M.*Z$/)
    expect(Math.max(...pathYs(d))).toBeCloseTo(model.timeline!.height)
  })

  it('draws the timeline area from a zero line inside the timeline when the data has negative values', () => {
    const model = buildAreaChartModel(input({ timeline: true, results: [series([10, -20, 30])] }))
    const baselineYs = pathYs(model.timeline!.paths[0].d).slice(3)
    expect(new Set(baselineYs.map(y => y.toFixed(6))).size).toBe(1)
    expect(baselineYs[0]).toBeGreaterThan(0)
    expect(baselineYs[0]).toBeLessThan(model.timeline!.height)
  })

  it('draws the timeline area from the top when every value is negative', () => {
    const model = buildAreaChartModel(input({ timeline: true, results: [series([-10, -30, -20])] }))
    const baselineYs = pathYs(model.timeline!.paths[0].d).slice(3)
    expect(Math.max(...baselineYs)).toBeCloseTo(0)
  })

  it('draws the timeline area from the bottom with autoScale and positive data', () => {
    const model = buildAreaChartModel(input({ timeline: true, autoScale: true, results: [series([100, 120, 110])] }))
    const baselineYs = pathYs(model.timeline!.paths[0].d).slice(3)
    expect(Math.min(...baselineYs)).toBeCloseTo(model.timeline!.height)
  })

  it.each(CHART_CURVES)('builds an area for curve %s', curve => {
    expect(buildAreaChartModel(input({ curve })).paths[0].area).toMatch(/^M/)
  })

  it('logs an unknown curve and draws linear', () => {
    const messages: string[] = []
    const model = buildAreaChartModel(input({ curve: 'wobbly' as never, log: message => messages.push(message) }))
    expect(messages).toEqual(['unknown curve "wobbly", using "linear"'])
    expect(model.paths[0].area).toBe(buildAreaChartModel(input()).paths[0].area)
  })

  it('draws step and basis curves differently from linear', () => {
    const linear = buildAreaChartModel(input()).paths[0].area
    expect(buildAreaChartModel(input({ curve: 'step' })).paths[0].area).not.toBe(linear)
    expect(buildAreaChartModel(input({ curve: 'basis' })).paths[0].area).not.toBe(linear)
  })
})
