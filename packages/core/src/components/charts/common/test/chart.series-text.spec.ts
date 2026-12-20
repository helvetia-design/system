import { describe, expect, it, vi } from 'vitest'
import { buildSeriesModel, type SeriesModelInput } from '../chart.series-model'
import { createTryFormat, formatTooltipDate } from '../chart.format'
import { fillTemplate, i18nChart } from '../chart.i18n'
import {
  buildCellName,
  ChartCellNameCache,
  dateDetail,
  formatTimelineValue,
  formatXName,
  getSeriesSummary,
  getSeriesTableContent,
  getSeriesTooltipContent,
  type SeriesTextContext,
} from '../chart.series-text'
import type { ChartPointTooltipContext, ChartSeries, ChartSeriesTooltipContext } from '../chart.interfaces'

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
const results: ChartSeries[] = [
  {
    name: 'A',
    series: [
      { name: 1, value: 10 },
      { name: 2, value: 30 },
      { name: 3, value: 20 },
    ],
  },
  {
    name: 'B',
    series: [
      { name: 1, value: 5 },
      { name: 2, value: null },
      { name: 3, value: 8 },
    ],
  },
]

const setup = (modelInput: Partial<SeriesModelInput> = {}, overrides: Partial<SeriesTextContext> = {}) => {
  const log = vi.fn()
  const model = buildSeriesModel(input({ results, ...modelInput }), () => '')
  const ctx: SeriesTextContext = {
    model,
    language: 'en',
    locale: 'en-US',
    tryFormat: createTryFormat(log),
    resolveColor: color => color,
    referenceLines: [],
    ...overrides,
  }
  return { ctx, model, log }
}

const summaryTemplate = '{count} series. {xAxis} from {xMin} to {xMax}. {yAxis} from {yMin} to {yMax}.'

describe('formatXName', () => {
  it('formats a time value as a date', () => {
    const date = new Date(2024, 0, 15)
    const { model } = setup({ results: [{ name: 'A', series: [{ name: date, value: 1 }] }] })
    expect(model.scaleType).toBe('time')
    expect(formatXName(date, model, 'en-US')).toBe(formatTooltipDate(date, 'en-US', model.timeClock))
    expect(formatXName(date, model, 'en-US')).toContain('2024')
    expect(formatXName(date.getTime(), model, 'en-US')).toBe(formatXName(date, model, 'en-US'))
  })

  it('formats a linear value as a number in the locale', () => {
    const { model } = setup()
    expect(formatXName(2, model, 'en-US')).toBe('2')
    expect(formatXName(1234567, model, 'en-US')).toBe('1,234,567')
    expect(formatXName(1234567, model, 'de-DE')).toBe('1.234.567')
  })

  it('returns the category of an ordinal scale', () => {
    const { model } = setup({ results: [{ name: 'A', series: [{ name: 'Mon', value: 1 }] }] })
    expect(model.scaleType).toBe('ordinal')
    expect(formatXName('Mon', model, 'en-US')).toBe('Mon')
  })
})

describe('formatTimelineValue', () => {
  it('formats a timestamp on a time scale and a number on a linear scale', () => {
    const date = new Date(2024, 0, 15)
    const time = setup({ results: [{ name: 'A', series: [{ name: date, value: 1 }] }] }).model
    expect(formatTimelineValue(date.getTime(), time, 'en-US')).toBe(formatXName(date, time, 'en-US'))
    expect(formatTimelineValue(2, setup().model, 'en-US')).toBe('2')
  })
})

describe('dateDetail', () => {
  it('returns the date on a time scale only', () => {
    const date = new Date(2024, 0, 15)
    const time = setup({ results: [{ name: 'A', series: [{ name: date, value: 1 }] }] }).model
    expect(dateDetail(time, date)).toEqual({ date })
    expect(dateDetail(setup().model, 1)).toEqual({})
    expect(dateDetail(time, 5)).toEqual({})
  })
})

describe('buildCellName', () => {
  it('names a cell by series, x value and value', () => {
    const { ctx, model } = setup()
    expect(buildCellName(ctx, model.rows[0], model.rows[0].cells[1])).toBe('A, 2, 30')
  })

  it('appends the range when the item has one', () => {
    const ranged: ChartSeries[] = [{ name: 'A', series: [{ name: 1, value: 10, min: 5, max: 15 }] }]
    const { ctx, model } = setup({ results: ranged })
    expect(buildCellName(ctx, model.rows[0], model.rows[0].cells[0])).toBe(
      `A, 1, 10, ${fillTemplate(i18nChart.en.range, { min: 5, max: 15 })}`,
    )
  })

  it('uses the tooltip formatter text and joins its lines with a comma', () => {
    const tooltipFormatting = vi.fn(
      (context: ChartPointTooltipContext) => `${context.series}\n${context.formattedValue}`,
    )
    const { ctx, model } = setup({}, { tooltipFormatting })
    expect(buildCellName(ctx, model.rows[0], model.rows[0].cells[0])).toBe('A, 10')
    expect(tooltipFormatting).toHaveBeenCalledWith(
      expect.objectContaining({ series: 'A', name: 1, value: 10, formattedName: '1', formattedValue: '10' }),
    )
  })

  it('falls back to the default name and logs once when the formatter throws', () => {
    const tooltipFormatting = vi.fn(() => {
      throw new Error('boom')
    })
    const { ctx, model, log } = setup({}, { tooltipFormatting })
    expect(buildCellName(ctx, model.rows[0], model.rows[0].cells[0])).toBe('A, 1, 10')
    expect(buildCellName(ctx, model.rows[0], model.rows[0].cells[1])).toBe('A, 2, 30')
    expect(log).toHaveBeenCalledTimes(1)
    expect(log.mock.calls[0][0]).toContain('tooltipFormatting')
  })

  it('resolves the color for the formatter context', () => {
    const tooltipFormatting = vi.fn((context: ChartPointTooltipContext) => context.color)
    const { ctx, model } = setup({}, { tooltipFormatting, resolveColor: () => 'rgb(1, 2, 3)' })
    expect(buildCellName(ctx, model.rows[0], model.rows[0].cells[0])).toBe('rgb(1, 2, 3)')
  })
})

describe('ChartCellNameCache', () => {
  it('builds a name once and returns the cached name afterwards', () => {
    const tooltipFormatting = vi.fn(() => 'custom')
    const { ctx, model } = setup({}, { tooltipFormatting })
    const cache = new ChartCellNameCache()
    cache.refresh([ctx.model])
    expect(cache.get(ctx, model.rows[0], model.rows[0].cells[0])).toBe('custom')
    expect(cache.get(ctx, model.rows[0], model.rows[0].cells[0])).toBe('custom')
    expect(tooltipFormatting).toHaveBeenCalledTimes(1)
    cache.get(ctx, model.rows[1], model.rows[1].cells[0])
    expect(tooltipFormatting).toHaveBeenCalledTimes(2)
  })

  it('keeps the cache for the same inputs and clears it for changed inputs', () => {
    const tooltipFormatting = vi.fn(() => 'custom')
    const { ctx, model } = setup({}, { tooltipFormatting })
    const cache = new ChartCellNameCache()
    const cell = model.rows[0].cells[0]
    cache.refresh([model, 'en'])
    cache.get(ctx, model.rows[0], cell)
    cache.refresh([model, 'en'])
    cache.get(ctx, model.rows[0], cell)
    expect(tooltipFormatting).toHaveBeenCalledTimes(1)
    cache.refresh([model, 'de'])
    cache.get(ctx, model.rows[0], cell)
    expect(tooltipFormatting).toHaveBeenCalledTimes(2)
    cache.refresh([model])
    cache.get(ctx, model.rows[0], cell)
    expect(tooltipFormatting).toHaveBeenCalledTimes(3)
  })
})

describe('getSeriesSummary', () => {
  it('returns the no data text without columns', () => {
    const { ctx } = setup({ results: [] })
    expect(getSeriesSummary(ctx, summaryTemplate)).toBe(i18nChart.en.noData)
  })

  it('names the single x value instead of a range from it to itself', () => {
    const { ctx } = setup({ results: [{ name: 'A', series: [{ name: 1, value: 5 }] }] })
    const summary = getSeriesSummary(ctx, summaryTemplate)
    expect(summary).toContain('X axis at 1.')
    expect(summary).not.toContain('from 1 to 1')
  })

  it('fills the template and appends the reference lines and the data table hint', () => {
    const { ctx } = setup({}, { referenceLines: [{ name: 'Goal', value: 25 }], xAxisLabel: 'Month', yAxisLabel: 'CHF' })
    const summary = getSeriesSummary(ctx, summaryTemplate)
    expect(summary).toContain('2 series.')
    expect(summary).toContain('X axis (Month) from 1 to 3.')
    expect(summary).toContain('Y axis (CHF) from 0 to')
    expect(summary).toContain(fillTemplate(i18nChart.en.referenceLine, { name: 'Goal', value: '25' }))
    expect(summary.endsWith(i18nChart.en.dataTableAvailable)).toBe(true)
  })

  it('falls back to the default axis names without labels', () => {
    const { ctx } = setup()
    expect(getSeriesSummary(ctx, summaryTemplate)).toContain(`${i18nChart.en.xAxis} from 1 to 3.`)
  })
})

describe('getSeriesTooltipContent', () => {
  it('returns undefined for a column that does not exist', () => {
    const { ctx } = setup()
    expect(getSeriesTooltipContent(ctx, { column: 9, clientX: 0, clientY: 0 })).toBeUndefined()
  })

  it('lists one row per series with a value', () => {
    const { ctx } = setup()
    const content = getSeriesTooltipContent(ctx, { column: 0, clientX: 0, clientY: 0 })
    expect(content?.title).toBe('1')
    expect(content?.rows.map(row => row.text)).toEqual(['A: 10', 'B: 5'])
    expect(content?.custom).toBeUndefined()
  })

  it('skips a series without a value at the column', () => {
    const { ctx } = setup()
    const content = getSeriesTooltipContent(ctx, { column: 1, clientX: 0, clientY: 0 })
    expect(content?.rows.map(row => row.series)).toEqual(['A'])
  })

  it('shows only the hovered point when a point is hovered', () => {
    const { ctx } = setup()
    const content = getSeriesTooltipContent(ctx, { column: 0, clientX: 0, clientY: 0, point: 1 })
    expect(content?.rows.map(row => row.text)).toEqual(['B: 5'])
  })

  it('shows all rows when the hovered point has no value at the column', () => {
    const { ctx } = setup()
    const content = getSeriesTooltipContent(ctx, { column: 1, clientX: 0, clientY: 0, point: 1 })
    expect(content?.rows.map(row => row.series)).toEqual(['A'])
  })

  it('adds the range to a row', () => {
    const ranged: ChartSeries[] = [{ name: 'A', series: [{ name: 1, value: 10, min: 5, max: 15 }] }]
    const { ctx } = setup({ results: ranged })
    const content = getSeriesTooltipContent(ctx, { column: 0, clientX: 0, clientY: 0 })
    expect(content?.rows[0].text).toBe(`A: 10 (${fillTemplate(i18nChart.en.range, { min: 5, max: 15 })})`)
  })

  it('leaves the range out of a row when a bound is not finite, like the cell name does', () => {
    const ranged: ChartSeries[] = [{ name: 'A', series: [{ name: 1, value: 10, min: Number.NaN, max: 15 }] }]
    const { ctx, model } = setup({ results: ranged })
    const content = getSeriesTooltipContent(ctx, { column: 0, clientX: 0, clientY: 0 })
    expect(content?.rows[0].text).toBe('A: 10')
    expect(buildCellName(ctx, model.rows[0], model.rows[0].cells[0])).toBe('A, 1, 10')
  })

  it('uses the point formatter for a hovered point', () => {
    const tooltipFormatting = vi.fn(
      (context: ChartPointTooltipContext) => `${context.series} at ${context.formattedName}`,
    )
    const { ctx } = setup({}, { tooltipFormatting })
    const content = getSeriesTooltipContent(ctx, { column: 0, clientX: 0, clientY: 0, point: 0 })
    expect(content?.custom).toBe('A at 1')
  })

  it('uses the series formatter with all items of the column', () => {
    const seriesTooltipFormatting = vi.fn(
      (context: ChartSeriesTooltipContext) =>
        `${context.formattedName}: ${context.items.map(item => item.series).join('+')}`,
    )
    const { ctx } = setup({}, { seriesTooltipFormatting })
    const content = getSeriesTooltipContent(ctx, { column: 0, clientX: 0, clientY: 0 })
    expect(content?.custom).toBe('1: A+B')
    expect(seriesTooltipFormatting).toHaveBeenCalledWith(expect.objectContaining({ name: 1 }))
  })

  it('leaves custom undefined when the formatter throws', () => {
    const seriesTooltipFormatting = vi.fn(() => {
      throw new Error('boom')
    })
    const { ctx, log } = setup({}, { seriesTooltipFormatting })
    expect(getSeriesTooltipContent(ctx, { column: 0, clientX: 0, clientY: 0 })?.custom).toBeUndefined()
    expect(log).toHaveBeenCalledTimes(1)
  })
})

describe('getSeriesTableContent', () => {
  it('builds the caption from the chart name, the x range and the y label', () => {
    const { ctx } = setup({}, { xAxisLabel: ' Month ', yAxisLabel: 'CHF' })
    const table = getSeriesTableContent(ctx, 'Sales')
    expect(table.caption).toBe('Sales, Month 1 – 3, CHF')
    expect(table.cornerHeader).toBe('Month')
  })

  it('leaves the x range and empty labels out of the caption', () => {
    const single: ChartSeries[] = [{ name: 'A', series: [{ name: 1, value: 1 }] }]
    const { ctx } = setup({ results: single })
    const table = getSeriesTableContent(ctx, 'Sales')
    expect(table.caption).toBe('Sales')
    expect(table.cornerHeader).toBe(i18nChart.en.xAxis)
  })

  it('uses the series names as column headers and one row per x value', () => {
    const { ctx } = setup()
    const table = getSeriesTableContent(ctx, 'Sales')
    expect(table.columnHeaders).toEqual(['A', 'B'])
    expect(table.rows().map(row => row.header)).toEqual(['1', '2', '3'])
    expect(table.rows()[0].cells).toEqual(['10', '5'])
  })

  it('shows the no value text for a gap', () => {
    const { ctx } = setup()
    expect(getSeriesTableContent(ctx, 'Sales').rows()[1].cells).toEqual(['30', i18nChart.en.noValue])
  })

  it('adds the range to a cell', () => {
    const ranged: ChartSeries[] = [{ name: 'A', series: [{ name: 1, value: 10, min: 5, max: 15 }] }]
    const { ctx } = setup({ results: ranged })
    expect(getSeriesTableContent(ctx, 'Sales').rows()[0].cells[0]).toBe(
      `10 (${fillTemplate(i18nChart.en.range, { min: 5, max: 15 })})`,
    )
  })

  it('returns the reference lines as notes', () => {
    const { ctx } = setup({}, { referenceLines: [{ name: 'Goal', value: 25 }] })
    expect(getSeriesTableContent(ctx, 'Sales').notes).toEqual([
      fillTemplate(i18nChart.en.referenceLine, { name: 'Goal', value: '25' }),
    ])
  })
})
