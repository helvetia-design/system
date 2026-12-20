import type { DsLanguage } from '@global'
import { formatTooltipDate, formatTooltipValue, formatTooltipXValue, toCellName, type TryFormat } from './chart.format'
import { fillTemplate, i18nChart } from './chart.i18n'
import { getAxisName } from './chart.name'
import { hasRange, hasValue, rawNameOf, type GridCell, type GridRow, type SeriesModel } from './chart.series-model'
import type { SeriesHover } from './chart.pointer'
import type { ChartDataTableContent } from './chart-data-table'
import type { ChartLegendEntry } from './chart-legend'
import type { ChartTooltipContent } from './chart-tooltip'
import type {
  ChartDataItem,
  ChartPointTooltipContext,
  ChartReferenceLine,
  ChartSeriesTooltipContext,
  ChartXValue,
} from './chart.interfaces'

/** What the text builders of a series chart read from the component. */
export interface SeriesTextContext {
  model: SeriesModel
  language: DsLanguage
  /** `language-region`, for `Intl`. */
  locale: string
  tryFormat: TryFormat
  /** Resolves a palette color, which may be a CSS variable, to a concrete color for the formatter context. */
  resolveColor: (color: string) => string
  referenceLines: ChartReferenceLine[]
  xAxisLabel?: string
  yAxisLabel?: string
  tooltipFormatting?: (context: ChartPointTooltipContext) => string
  seriesTooltipFormatting?: (context: ChartSeriesTooltipContext) => string
}

/** `date` for event details and formatter contexts on a time scale. */
export const dateDetail = (model: SeriesModel, name: ChartXValue): { date?: Date } =>
  model.scaleType === 'time' && name instanceof Date ? { date: name } : {}

/** The x value as text: a date, a number in the locale, or the category. */
export const formatXName = (name: ChartXValue, model: SeriesModel, locale: string): string => {
  if (model.scaleType === 'time') {
    return formatTooltipDate(name instanceof Date ? name : new Date(name), locale, model.timeClock)
  }
  if (model.scaleType === 'linear') return formatTooltipXValue(Number(name), locale)
  return String(name)
}

/** A timeline value, a number on the x scale, as text. */
export const formatTimelineValue = (value: number, model: SeriesModel, locale: string): string =>
  formatXName(model.scaleType === 'time' ? new Date(value) : value, model, locale)

const formatRange = (ctx: SeriesTextContext, min: number, max: number): string =>
  fillTemplate(i18nChart[ctx.language].range, {
    min: formatTooltipValue(min, ctx.locale),
    max: formatTooltipValue(max, ctx.locale),
  })

const rangeText = (ctx: SeriesTextContext, item: Pick<ChartDataItem, 'min' | 'max'>): string | undefined =>
  hasRange(item) ? formatRange(ctx, item.min as number, item.max as number) : undefined

export const getPointContext = (
  ctx: SeriesTextContext,
  entry: ChartLegendEntry,
  item: ChartDataItem,
  formattedName: string,
): ChartPointTooltipContext => ({
  series: entry.name,
  name: rawNameOf(item),
  ...dateDetail(ctx.model, item.name),
  value: item.value as number,
  min: item.min,
  max: item.max,
  formattedName,
  formattedValue: formatTooltipValue(item.value as number, ctx.locale),
  color: ctx.resolveColor(entry.color),
})

/** The accessible name of a grid cell: series, x value, value and range, or the tooltip formatter text. */
export const buildCellName = (ctx: SeriesTextContext, row: GridRow, cell: GridCell): string => {
  const { model } = ctx
  const entry = model.entries[row.rowIndex]
  const column = model.columns[cell.columnIndex]
  const formattedName = formatXName(column.name, model, ctx.locale)
  const context = getPointContext(ctx, entry, cell.item, formattedName)
  const custom = ctx.tooltipFormatting ? ctx.tryFormat('tooltipFormatting', ctx.tooltipFormatting, context) : undefined
  if (custom !== undefined) return toCellName(custom)
  const range = rangeText(ctx, cell.item)
  const name = `${row.series}, ${formattedName}, ${formatTooltipValue(cell.item.value as number, ctx.locale)}`
  return range === undefined ? name : `${name}, ${range}`
}

/** Caches the cell names until an input that changes them changes. */
export class ChartCellNameCache {
  private names = new Map<string, string>()
  private inputs: unknown[] = []

  /** Clears the cache when one of `inputs` differs from the last call. */
  refresh(inputs: unknown[]) {
    if (inputs.length === this.inputs.length && inputs.every((input, index) => input === this.inputs[index])) return
    this.inputs = inputs
    this.names.clear()
  }

  get(ctx: SeriesTextContext, row: GridRow, cell: GridCell): string {
    const key = `${row.rowIndex}\u0000${cell.key}`
    let name = this.names.get(key)
    if (name === undefined) {
      name = buildCellName(ctx, row, cell)
      this.names.set(key, name)
    }
    return name
  }
}

export const getReferenceTexts = (ctx: SeriesTextContext): string[] =>
  ctx.referenceLines.map(ref =>
    fillTemplate(i18nChart[ctx.language].referenceLine, {
      name: ref.name,
      value: formatTooltipValue(ref.value, ctx.locale),
    }),
  )

/** The hidden summary: `template` (series count, axes and ranges), the reference lines and the data table hint. */
export const getSeriesSummary = (ctx: SeriesTextContext, template: string): string => {
  const { model } = ctx
  const strings = i18nChart[ctx.language]
  if (model.columns.length === 0) return strings.noData
  const xMin = formatXName(model.columns[0].name, model, ctx.locale)
  const xMax = formatXName(model.columns[model.columns.length - 1].name, model, ctx.locale)
  const parts = [
    fillTemplate(xMin === xMax ? template.replace(strings.xRange, strings.xPoint) : template, {
      count: model.results.length,
      xAxis: getAxisName(strings.xAxis, ctx.xAxisLabel),
      yAxis: getAxisName(strings.yAxis, ctx.yAxisLabel),
      xMin,
      xMax,
      yMin: formatTooltipValue(model.yDomain[0], ctx.locale),
      yMax: formatTooltipValue(model.yDomain[1], ctx.locale),
    }),
    ...getReferenceTexts(ctx),
    strings.dataTableAvailable,
  ]
  return parts.join(' ')
}

/** The tooltip at the hovered column: one row for a hovered point, else one row per series with a value. */
export const getSeriesTooltipContent = (
  ctx: SeriesTextContext,
  hover: SeriesHover,
): ChartTooltipContent | undefined => {
  const { model } = ctx
  const column = model.columns[hover.column]
  if (!column) return undefined
  const formattedName = formatXName(column.name, model, ctx.locale)
  const items = model.entries.flatMap((entry, index) => {
    const item = model.lookup[index]?.get(column.key)
    if (!hasValue(item)) return []
    return [{ entry, index, context: getPointContext(ctx, entry, item, formattedName) }]
  })
  const toRow = ({ entry, context }: (typeof items)[number]) => {
    const range = rangeText(ctx, context)
    return {
      series: entry.name,
      color: entry.color,
      marker: entry.marker,
      markerFilled: entry.markerFilled,
      dashArray: entry.dashArray,
      text: `${entry.name}: ${context.formattedValue}${range === undefined ? '' : ` (${range})`}`,
    }
  }

  const point = hover.point
  const pointItem = point === undefined ? undefined : items.find(({ index }) => index === point)
  if (pointItem) {
    return {
      title: formattedName,
      rows: [toRow(pointItem)],
      custom: ctx.tooltipFormatting
        ? ctx.tryFormat('tooltipFormatting', ctx.tooltipFormatting, pointItem.context)
        : undefined,
    }
  }
  return {
    title: formattedName,
    rows: items.map(toRow),
    custom: ctx.seriesTooltipFormatting
      ? ctx.tryFormat('seriesTooltipFormatting', ctx.seriesTooltipFormatting, {
          name: column.rawName,
          ...dateDetail(model, column.name),
          formattedName,
          items: items.map(({ context }) => context),
        })
      : undefined,
  }
}

/** The data table: one row per x value, one column per series. */
export const getSeriesTableContent = (ctx: SeriesTextContext, chartName: string): ChartDataTableContent => {
  const { model, locale } = ctx
  const strings = i18nChart[ctx.language]
  const columns = model.columns
  const first = columns.length ? formatXName(columns[0].name, model, locale) : ''
  const last = columns.length ? formatXName(columns[columns.length - 1].name, model, locale) : ''
  const xLabel = ctx.xAxisLabel?.trim()
  const xRange = columns.length > 1 ? `${first} – ${last}` : ''
  const cellText = (item: ChartDataItem | undefined): string => {
    if (!hasValue(item)) return strings.noValue
    const value = formatTooltipValue(item.value, locale)
    const range = rangeText(ctx, item)
    return range === undefined ? value : `${value} (${range})`
  }
  return {
    caption: [chartName, [xLabel, xRange].filter(Boolean).join(' '), ctx.yAxisLabel?.trim()].filter(Boolean).join(', '),
    cornerHeader: xLabel || strings.xAxis,
    columnHeaders: model.results.map(result => result.name),
    rows: () =>
      columns.map(column => ({
        header: formatXName(column.name, model, locale),
        cells: model.results.map((_, index) => cellText(model.lookup[index]?.get(column.key))),
      })),
    notes: getReferenceTexts(ctx),
  }
}
