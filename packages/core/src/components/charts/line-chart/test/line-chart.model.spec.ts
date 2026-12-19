import { describe, expect, it } from 'vitest'
import { buildLineChartModel, type LineChartModelInput } from '../line-chart.model'
import { CHART_CURVES, type ChartSeries } from '../../common/chart.interfaces'

const input = (overrides: Partial<LineChartModelInput> = {}): LineChartModelInput => ({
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

describe('buildLineChartModel', () => {
  it.each(CHART_CURVES)('builds a model with a range band for curve %s', curve => {
    const results: ChartSeries[] = [
      {
        name: 'A',
        series: [
          { name: 1, value: 10, min: 5, max: 15 },
          { name: 2, value: 30, min: 20, max: 40 },
          { name: 3, value: 20, min: 10, max: 30 },
        ],
      },
    ]
    expect(() => buildLineChartModel(input({ results, curve }))).not.toThrow()
  })

  it('gives series that share a name their own line', () => {
    const results: ChartSeries[] = [
      { name: 'A', series: [{ name: 1, value: 10 }] },
      { name: 'A', series: [{ name: 1, value: 20 }] },
    ]
    const model = buildLineChartModel(input({ results }))
    expect(model.paths[0].line).not.toBe(model.paths[1].line)
  })

  it('draws the highlight area down to the plot bottom and skips the range band without min and max', () => {
    const model = buildLineChartModel(input())
    expect(model.paths[0].range).toBeUndefined()
    expect(model.paths[0].highlight).toContain(`,${model.plotHeight}`)
  })

  it('draws a timeline line per series', () => {
    const model = buildLineChartModel(input({ timeline: true }))
    expect(model.timeline?.paths[0].d).toMatch(/^M[\d.]+,[\d.]+L/)
    expect(model.timeline?.paths[0].d).not.toContain('Z')
  })
})
