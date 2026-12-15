import { describe, expect, it } from 'vitest'
import { buildLineChartModel, type LineChartModelInput } from '../line-chart.model'
import { sameInput } from '../../common/chart.model'
import type { ChartSeries } from '../../common/chart.interfaces'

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
  it('resolves the scale type from the values', () => {
    expect(buildLineChartModel(input()).scaleType).toBe('linear')
    const dates: ChartSeries[] = [{ name: 'A', series: [{ name: new Date(2024, 0, 1), value: 1 }] }]
    expect(buildLineChartModel(input({ results: dates })).scaleType).toBe('time')
    const labels: ChartSeries[] = [{ name: 'A', series: [{ name: 'Mon', value: 1 }] }]
    expect(buildLineChartModel(input({ results: labels })).scaleType).toBe('ordinal')
    expect(buildLineChartModel(input({ xScaleType: 'ordinal' })).scaleType).toBe('ordinal')
  })

  it('keeps only the brushed columns when the timeline is on', () => {
    const model = buildLineChartModel(input({ timeline: true, brush: [1.5, 3] }))
    expect(model.columns.map(column => column.key)).toEqual(['2', '3'])
    expect(model.timeline?.selection).toEqual([1.5, 3])
  })

  it('ignores the brush without a timeline', () => {
    expect(buildLineChartModel(input({ brush: [1.5, 3] })).columns).toHaveLength(3)
  })

  it('shows the timeline only for more than one numeric x', () => {
    expect(buildLineChartModel(input({ timeline: true })).timeline).toBeDefined()
    expect(buildLineChartModel(input({ timeline: true, xScaleType: 'ordinal' })).timeline).toBeUndefined()
  })

  it('leaves gaps in rows and numbers columns over all x values', () => {
    const results: ChartSeries[] = [
      {
        name: 'A',
        series: [
          { name: 1, value: 1 },
          { name: 3, value: 3 },
        ],
      },
      {
        name: 'B',
        series: [
          { name: 2, value: 2 },
          { name: 3, value: null },
        ],
      },
    ]
    const model = buildLineChartModel(input({ results }))
    expect(model.columns.map(column => column.key)).toEqual(['1', '2', '3'])
    expect(model.rows[0].cells.map(cell => cell.columnIndex)).toEqual([0, 2])
    expect(model.rows[1].cells.map(cell => cell.columnIndex)).toEqual([1])
    expect([...model.colIndex.entries()]).toEqual([
      ['1', 1],
      ['2', 2],
      ['3', 3],
    ])
  })

  it('places the top y tick on the domain end when rough and plot height straddle a tick step', () => {
    const results: ChartSeries[] = [{ name: 'A', series: [{ name: 1, value: 450 }] }]
    for (let height = 180; height <= 240; height++) {
      const model = buildLineChartModel(input({ results, height }))
      expect(model.yTicks[model.yTicks.length - 1].y).toBeCloseTo(0)
    }
  })

  it('keeps the data of series that share a name apart', () => {
    const results: ChartSeries[] = [
      { name: 'A', series: [{ name: 1, value: 10 }] },
      { name: 'A', series: [{ name: 1, value: 20 }] },
    ]
    const model = buildLineChartModel(input({ results }))
    expect(model.lookup[0].get('1')?.value).toBe(10)
    expect(model.lookup[1].get('1')?.value).toBe(20)
    expect(model.rows.map(row => row.cells[0].item.value)).toEqual([10, 20])
    expect(model.paths[0].line).not.toBe(model.paths[1].line)
  })

  it('sizes the axis label space by the axis label font size', () => {
    const labelled = { xAxisLabel: 'Month', yAxisLabel: 'CHF' }
    const small = buildLineChartModel(input({ ...labelled, axisLabelFontSize: 16 }))
    const large = buildLineChartModel(input({ ...labelled, axisLabelFontSize: 32 }))
    expect(small.plotHeight - large.plotHeight).toBeCloseTo(24)
    expect(large.plotLeft - small.plotLeft).toBeCloseTo(24)
    expect(large.xLabelY - large.plotHeight - (small.xLabelY - small.plotHeight)).toBeCloseTo(4)
    expect(buildLineChartModel(input(labelled)).plotHeight).toBeCloseTo(
      buildLineChartModel(input({ ...labelled, axisLabelFontSize: 14 })).plotHeight,
    )
  })

  it('extends the y domain to the reference lines', () => {
    const model = buildLineChartModel(input({ referenceLines: [{ name: 'Goal', value: 90 }] }))
    expect(model.yDomain[1]).toBe(90)
  })
})

describe('sameInput', () => {
  it('matches equal inputs and catches any changed key', () => {
    const base = input()
    expect(sameInput(base, { ...base })).toBe(true)
    expect(sameInput(undefined, base)).toBe(false)
    expect(sameInput(base, { ...base, metricsVersion: 1 })).toBe(false)
    expect(sameInput(base, { ...base, results: [...base.results] })).toBe(false)
  })
})
