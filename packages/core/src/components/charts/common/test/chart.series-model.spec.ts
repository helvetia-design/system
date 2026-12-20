import { describe, expect, it } from 'vitest'
import { buildSeriesModel, type SeriesModelInput } from '../chart.series-model'
import { sameInput } from '../chart.model'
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

describe('buildSeriesModel', () => {
  it('resolves the scale type from the values', () => {
    expect(build(input()).scaleType).toBe('linear')
    const dates: ChartSeries[] = [{ name: 'A', series: [{ name: new Date(2024, 0, 1), value: 1 }] }]
    expect(build(input({ results: dates })).scaleType).toBe('time')
    const labels: ChartSeries[] = [{ name: 'A', series: [{ name: 'Mon', value: 1 }] }]
    expect(build(input({ results: labels })).scaleType).toBe('ordinal')
    expect(build(input({ xScaleType: 'ordinal' })).scaleType).toBe('ordinal')
  })

  it('keeps only the brushed columns when the timeline is on', () => {
    const model = build(input({ timeline: true, brush: [1.5, 3] }))
    expect(model.columns.map(column => column.key)).toEqual(['2', '3'])
    expect(model.timeline?.selection).toEqual([1.5, 3])
  })

  it('ignores the brush without a timeline', () => {
    expect(build(input({ brush: [1.5, 3] })).columns).toHaveLength(3)
  })

  it('shows the timeline only for more than one numeric x', () => {
    expect(build(input({ timeline: true })).timeline).toBeDefined()
    expect(build(input({ timeline: true, xScaleType: 'ordinal' })).timeline).toBeUndefined()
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
    const model = build(input({ results }))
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
      const model = build(input({ results, height }))
      expect(model.yTicks[model.yTicks.length - 1].y).toBeCloseTo(0)
    }
  })

  it('keeps the data of series that share a name apart', () => {
    const results: ChartSeries[] = [
      { name: 'A', series: [{ name: 1, value: 10 }] },
      { name: 'A', series: [{ name: 1, value: 20 }] },
    ]
    const model = build(input({ results }))
    expect(model.lookup[0].get('1')?.value).toBe(10)
    expect(model.lookup[1].get('1')?.value).toBe(20)
    expect(model.rows.map(row => row.cells[0].item.value)).toEqual([10, 20])
  })

  it('passes each series to the timeline path builder with the timeline scales', () => {
    const calls: number[] = []
    const model = buildSeriesModel(input({ timeline: true }), (series, scales) => {
      calls.push(series.length)
      return `M${scales.toX(1)},${scales.y(0)}`
    })
    expect(calls).toEqual([3])
    expect(model.timeline?.paths[0].d).toBe('M0,48')
  })

  it('gives a series that repeats a scheme color another dash', () => {
    const results: ChartSeries[] = ['A', 'B', 'C'].map(name => ({ name, series: [{ name: 1, value: 10 }] }))
    const { entries } = build(input({ results, scheme: { domain: ['#111111', '#222222'] } }))

    expect(entries[2].color).toBe(entries[0].color)
    expect(entries[2].dashArray).not.toBe(entries[0].dashArray)
  })

  it('keeps the palette length for the dash cycle when the scheme is not ordinal', () => {
    const results: ChartSeries[] = ['A', 'B', 'C', 'D'].map(name => ({ name, series: [{ name: 1, value: 10 }] }))
    const { entries } = build(input({ results, schemeType: 'linear', scheme: { domain: ['#111111', '#222222'] } }))

    expect(entries[2].dashArray).toBe(entries[0].dashArray)
    expect(entries[3].dashArray).not.toBe(entries[0].dashArray)
  })

  it('sizes the axis label space by the axis label font size', () => {
    const labelled = { xAxisLabel: 'Month', yAxisLabel: 'CHF' }
    const small = build(input({ ...labelled, axisLabelFontSize: 16 }))
    const large = build(input({ ...labelled, axisLabelFontSize: 32 }))
    expect(small.plotHeight - large.plotHeight).toBeCloseTo(24)
    expect(large.plotLeft - small.plotLeft).toBeCloseTo(24)
    expect(large.xLabelY - large.plotHeight - (small.xLabelY - small.plotHeight)).toBeCloseTo(4)
    expect(build(input(labelled)).plotHeight).toBeCloseTo(
      build(input({ ...labelled, axisLabelFontSize: 14 })).plotHeight,
    )
  })

  it('extends the y domain to the reference lines', () => {
    const model = build(input({ referenceLines: [{ name: 'Goal', value: 90 }] }))
    expect(model.yDomain[1]).toBe(90)
  })
})

describe('value scheme', () => {
  const scheme = { domain: ['#111111', '#222222'] }

  it('has no gradient and puts every stop at offset 0 when all values are equal', () => {
    const results: ChartSeries[] = [{ name: 'A', series: [1, 2, 3].map(name => ({ name, value: 5 })) }]

    for (const schemeType of ['linear', 'quantile'] as const) {
      const { valueColor } = build(input({ results, schemeType, scheme }))

      expect(valueColor?.gradientId).toBeUndefined()
      expect(valueColor?.domain).toEqual([5, 5])
      expect(valueColor?.stops.every(stop => stop.offset === 0)).toBe(true)
    }
  })

  it('spreads the stops over the value domain', () => {
    const { valueColor } = build(input({ schemeType: 'linear', scheme }))

    expect(valueColor?.gradientId).toBe('gradient')
    expect(valueColor?.stops).toEqual([
      { offset: 0, color: '#111111' },
      { offset: 1, color: '#222222' },
    ])
  })

  it('is undefined when no value is finite', () => {
    const results: ChartSeries[] = [{ name: 'A', series: [1, 2].map(name => ({ name, value: null })) }]

    expect(build(input({ results, schemeType: 'linear', scheme })).valueColor).toBeUndefined()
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

describe('x ticks on a narrow chart', () => {
  const months: ChartSeries[] = [
    {
      name: 'A',
      series: Array.from({ length: 12 }, (_, month) => ({ name: `Month ${month + 10}`, value: month })),
    },
  ]
  const wide = (text: string) => text.length * 10

  it('thins the ticks before it rotates them', () => {
    const narrow = build(input({ width: 300, results: months, measureText: wide }))
    const wideChart = build(input({ width: 600, results: months, measureText: wide }))
    expect(wideChart.xAngle).toBe(-90)
    expect(narrow.xAngle).toBe(0)
  })

  it('keeps explicit ticks', () => {
    const xTicks = months[0].series.map(item => item.name as string)
    expect(build(input({ width: 300, results: months, measureText: wide, xTicks })).xTicks).toHaveLength(12)
  })
})
