import { toXValue } from './chart.props'
import {
  buildXScale,
  buildYScale,
  getXValues,
  getYDomain,
  numberExtent,
  resolveRoundDomains,
  resolveScaleType,
  sortSeriesByX,
  type ChartRoundDomains,
  type ChartXScale,
} from './chart.scales'
import {
  createColorScale,
  getCustomColor,
  getDashArray,
  getSeriesColor,
  getSeriesStyle,
  getValueColorStops,
} from './chart.colors'
import { createXLabelFormatter, type TryFormat } from './chart.format'
import {
  getTickCount,
  getTickStep,
  getTickValues,
  layoutXTicks,
  type ChartTickAngle,
  type TextMeasurer,
} from './chart.ticks'
import { CHART_NARROW_WIDTH, CHART_TICK_GAP, computeLayout, getChartMargin, TIMELINE_PADDING } from './chart.layout'
import {
  buildValueAxis,
  getAxisLabelOffsets,
  getAxisTextSizes,
  getRoughPlotHeight,
  getXTickHeight,
} from './chart.model'
import type { ChartLegendEntry } from './chart-legend'
import type { TimelinePath, TimelineSelection } from './chart-timeline'
import type {
  ChartColorScheme,
  ChartCurve,
  ChartCustomColor,
  ChartDataItem,
  ChartReferenceLine,
  ChartScaleType,
  ChartSchemeType,
  ChartSeries,
  ChartXFormatter,
  ChartXValue,
  ChartYFormatter,
} from './chart.interfaces'

// ds-token-check: intentional — dash lengths in SVG user units, sized for the 3px series line
const DASH_UNIT = 3

export interface ModelItem extends ChartDataItem {
  /** The x value as the consumer passed it, before a time scale parsed it. */
  rawName?: ChartXValue
}

export const rawNameOf = (item: ChartDataItem): ChartXValue => (item as ModelItem).rawName ?? item.name

export const hasRange = (item: Pick<ChartDataItem, 'min' | 'max'>): boolean =>
  Number.isFinite(item.min) && Number.isFinite(item.max)

export const hasValue = (item: ChartDataItem | undefined): item is ChartDataItem & { value: number } =>
  typeof item?.value === 'number' && Number.isFinite(item.value)

export const xKey = (name: ChartXValue): string | number => (name instanceof Date ? name.getTime() : String(name))

/** The x value as a number on a time or linear scale. */
export const xNumber = (name: ChartXValue): number => (name instanceof Date ? name.getTime() : Number(name))

export interface Column {
  key: string | number
  name: ChartXValue
  rawName: ChartXValue
  x: number
}

export interface GridCell {
  key: string | number
  columnIndex: number
  item: ChartDataItem
}

export interface GridRow {
  series: string
  rowIndex: number
  cells: GridCell[]
}

/** Scales of the small chart in the timeline, for the path generator the chart passes in. */
export interface TimelineScales {
  toX: (value: number) => number
  y: (value: number) => number
  height: number
}

/** Builds the path of one series in the timeline. */
export type TimelinePathBuilder = (series: ChartDataItem[], scales: TimelineScales) => string

/** Everything a series chart (line, area) draws except its series paths. */
export interface SeriesModel {
  width: number
  height: number
  plotWidth: number
  plotHeight: number
  plotLeft: number
  plotTop: number
  xTicks: { x: number; lines: string[] }[]
  xAngle: ChartTickAngle
  yTicks: { y: number; label: string }[]
  xLabelY: number
  yLabelX: number
  lineHeight: number
  scaleType: Exclude<ChartScaleType, 'auto'>
  /** A time scale where any visible x has a time of day. */
  timeClock: boolean
  results: ChartSeries[]
  entries: ChartLegendEntry[]
  columns: Column[]
  rows: GridRow[]
  colIndex: Map<string | number, number>
  yDomain: [number, number]
  /** Items by x key, indexed like `results`, because series names may repeat. */
  lookup: Map<string | number, ChartDataItem>[]
  yScale: (value: number) => number
  /** Present for `schemeType` linear and quantile: the color follows the y value. */
  valueColor?: {
    /** Undefined when all values are equal, so there is nothing to spread. */
    gradientId?: string
    domain: [number, number]
    stops: { offset: number; color: string }[]
    colorAt: (value: number) => string
    isSolid: (name: string) => boolean
  }
  xPosition: (name: ChartXValue) => number
  /** Present when the timeline is shown, with everything its handlers need. */
  timeline?: {
    height: number
    top: number
    fullDomain: TimelineSelection
    selection: TimelineSelection
    allX: number[]
    toX: (value: number) => number
    paths: TimelinePath[]
  }
}

/** Everything the series model reads. Compared key by key to decide whether a render can reuse the last model. */
export interface SeriesModelInput {
  width: number
  height: number
  results: ChartSeries[]
  xScaleType: ChartScaleType
  timeline: boolean
  timelineHeight: number
  referenceLines: ChartReferenceLine[]
  autoScale: boolean
  yScaleMin?: number
  yScaleMax?: number
  xScaleMin?: number | string | Date
  xScaleMax?: number | string | Date
  xAxis: boolean
  yAxis: boolean
  xAxisLabel?: string
  yAxisLabel?: string
  roundDomains: ChartRoundDomains | string
  xTicks?: ChartXValue[]
  yTicks?: number[]
  trimXAxisTicks: boolean
  trimYAxisTicks: boolean
  maxXAxisTickLength: number
  maxYAxisTickLength: number
  rotateXAxisTicks: boolean
  wrapTicks: boolean
  xAxisTickFormatting?: ChartXFormatter
  yAxisTickFormatting?: ChartYFormatter
  brush?: TimelineSelection
  locale: string
  tickFontSize: number
  axisLabelFontSize?: number
  measureText: TextMeasurer
  palette: readonly string[]
  /** The palette as concrete colors, which a value scale can interpolate. */
  resolvedSchemeColors: readonly string[]
  scheme?: ChartColorScheme
  schemeType: ChartSchemeType
  customColors?: ChartCustomColor[] | ((name: string) => string)
  curve: ChartCurve
  gradientId: string
  tryFormat: TryFormat
  log: (message: string) => void
  /** Bumped when a probed CSS metric changes, so the model rebuilds. */
  metricsVersion: number
}

const getValueColor = (input: SeriesModelInput): SeriesModel['valueColor'] => {
  const schemeType = input.schemeType
  if (schemeType === 'ordinal') return undefined
  const values = input.results.flatMap(result =>
    result.series.flatMap(item => [item.value, item.min, item.max]).filter((v): v is number => Number.isFinite(v)),
  )
  if (values.length === 0) return undefined
  const colors = input.scheme?.domain?.length ? input.scheme.domain : input.resolvedSchemeColors
  const scale = createColorScale(schemeType, values, colors)
  const [min, max] = numberExtent(values) as [number, number]
  const span = max - min
  return {
    gradientId: span > 0 ? input.gradientId : undefined,
    domain: [min, max],
    stops: getValueColorStops(schemeType, values, colors).map(stop => ({
      offset: span > 0 ? (stop.value - min) / span : 0,
      color: stop.color,
    })),
    colorAt: value => scale(value),
    isSolid: name => getCustomColor(name, input.customColors) !== undefined,
  }
}

/**
 * Builds the plot geometry, scales, grid, colors and timeline of a series chart from the inputs. The chart adds its
 * own series paths and passes the path builder of its small timeline series. Pure: no DOM access.
 */
export const buildSeriesModel = (input: SeriesModelInput, timelinePath: TimelinePathBuilder): SeriesModel => {
  const { width, height } = input
  const requested = input.xScaleType
  const converted: ChartSeries[] = input.results.map(result => ({
    ...result,
    series: result.series.map<ModelItem>(item => ({
      ...item,
      name: toXValue(item.name, requested),
      rawName: item.name,
    })),
  }))
  const scaleType = resolveScaleType(requested, getXValues(converted))
  const results = converted.map(result => ({ ...result, series: sortSeriesByX(result.series, scaleType) }))
  const rounding = resolveRoundDomains(input.roundDomains)

  const xValues = getXValues(results)
  const numericX = scaleType === 'ordinal' ? [] : [...new Set(xValues.map(Number))].sort((a, b) => a - b)
  const hasTimeline = input.timeline && scaleType !== 'ordinal' && numericX.length > 1
  const timelineBlock = hasTimeline ? input.timelineHeight + TIMELINE_PADDING : 0

  const yDomain = getYDomain(results, {
    autoScale: input.autoScale,
    yScaleMin: input.yScaleMin,
    yScaleMax: input.yScaleMax,
    include: input.referenceLines.map(ref => ref.value),
  })

  const fontSize = input.tickFontSize
  const measure = input.measureText
  const sizes = getAxisTextSizes(input)
  const { lineHeight, xLabelHeight, yLabelWidth } = sizes
  const margin = getChartMargin(width)

  const roughHeight = getRoughPlotHeight({
    height,
    margin,
    below: xLabelHeight + timelineBlock,
    xAxis: input.xAxis,
    fontSize,
  })
  const yAxis = buildValueAxis({
    domain: yDomain,
    roughLength: roughHeight,
    round: rounding.y,
    show: input.yAxis,
    ticks: input.yTicks,
    locale: input.locale,
    formatting: input.yAxisTickFormatting,
    formattingName: 'yAxisTickFormatting',
    tryFormat: input.tryFormat,
    trim: input.trimYAxisTicks,
    maxLength: input.maxYAxisTickLength,
    measure,
  })
  const yAxisWidth = yAxis.width
  const widthLayout = computeLayout({
    width,
    height,
    margin,
    yAxisWidth,
    yLabelWidth,
    xAxisHeight: 0,
    xLabelHeight: 0,
    timelineBlock: 0,
  })
  const plotWidth = widthLayout.plotWidth

  const userMin = input.xScaleMin === undefined ? undefined : toXValue(input.xScaleMin, scaleType)
  const userMax = input.xScaleMax === undefined ? undefined : toXValue(input.xScaleMax, scaleType)
  const unbrushedScale: ChartXScale = buildXScale(scaleType, xValues, plotWidth, {
    xScaleMin: userMin,
    xScaleMax: userMax,
    roundDomains: rounding.x,
  })
  const fullDomain: TimelineSelection =
    scaleType === 'ordinal' ? [0, 1] : [Number(unbrushedScale.domain()[0]), Number(unbrushedScale.domain()[1])]
  const brush = hasTimeline ? input.brush : undefined
  const selection = brush ?? fullDomain
  const xScale: ChartXScale = brush
    ? buildXScale(scaleType, xValues, plotWidth, { xScaleMin: selection[0], xScaleMax: selection[1] })
    : unbrushedScale
  const tickScale = xScale as { domain(): ChartXValue[]; ticks?(count?: number): ChartXValue[] }
  let xTickValues: ChartXValue[] = input.xAxis
    ? getTickValues<ChartXValue>(
        tickScale,
        input.xTicks?.map(tick => toXValue(tick, scaleType)),
        // Upright labels need one line of width each, so an ordinal axis that may rotate keeps more of them.
        scaleType === 'ordinal' && input.rotateXAxisTicks
          ? Math.max(2, Math.floor(plotWidth / (fontSize * 2)))
          : getTickCount('x', plotWidth),
      )
    : []
  const numericTicks = xTickValues.map(xNumber)
  const xStep = scaleType === 'ordinal' ? 1 : getTickStep(numericTicks)
  const baseFormatX = createXLabelFormatter({ scaleType, locale: input.locale, step: xStep })
  const customX = input.xAxisTickFormatting
  const formatX: ChartXFormatter = customX
    ? value => input.tryFormat('xAxisTickFormatting', customX, value) ?? baseFormatX(value)
    : baseFormatX
  const layoutTicks = (ticks: ChartXValue[]) =>
    layoutXTicks(
      ticks.map(tick => formatX(tick)),
      {
        spacing: plotWidth / Math.max(1, ticks.length),
        rotate: input.rotateXAxisTicks,
        wrap: input.wrapTicks,
        trim: input.trimXAxisTicks,
        maxLength: input.maxXAxisTickLength,
        measure,
      },
    )
  let xLayout = layoutTicks(xTickValues)
  if (xLayout.angle && width < CHART_NARROW_WIDTH && !input.xTicks) {
    const widest = Math.max(0, ...xLayout.labels.map(measure))
    const count = Math.max(2, Math.floor(plotWidth / (widest + 2 * CHART_TICK_GAP)))
    xTickValues = getTickValues<ChartXValue>(tickScale, undefined, count)
    xLayout = layoutTicks(xTickValues)
  }
  const xTickHeight = getXTickHeight(xLayout, { show: input.xAxis, fontSize, lineHeight, measure })
  const layout = computeLayout({
    width,
    height,
    margin,
    yAxisWidth,
    yLabelWidth,
    xAxisHeight: xTickHeight,
    xLabelHeight,
    timelineBlock,
  })
  const plotHeight = layout.plotHeight
  const yScale = yAxis.scale(plotHeight)
  const xPosition = (name: ChartXValue): number => {
    if (scaleType === 'ordinal') return (xScale as (value: string) => number | undefined)(String(name)) ?? 0
    return (xScale as (value: number) => number)(xNumber(name))
  }
  const inBrush = (name: ChartXValue): boolean => {
    if (!brush) return true
    const value = xNumber(name)
    return value >= selection[0] && value <= selection[1]
  }

  const columnMap = new Map<string | number, Column>()
  const lookup: Map<string | number, ChartDataItem>[] = []
  for (const result of results) {
    const items = new Map<string | number, ChartDataItem>()
    for (const item of result.series) {
      const key = xKey(item.name)
      items.set(key, item)
      if (inBrush(item.name) && !columnMap.has(key)) {
        columnMap.set(key, { key, name: item.name, rawName: rawNameOf(item), x: xPosition(item.name) })
      }
    }
    lookup.push(items)
  }
  const columns = [...columnMap.values()].sort((a, b) => a.x - b.x)
  const allPositions = new Map<string | number, number>()
  for (const result of results) {
    for (const item of result.series) {
      const key = xKey(item.name)
      if (!allPositions.has(key)) allPositions.set(key, xPosition(item.name))
    }
  }
  const timeClock =
    scaleType === 'time' &&
    columns.some(column => {
      const date = new Date(column.key as number)
      return date.getHours() + date.getMinutes() + date.getSeconds() > 0
    })
  const colIndex = new Map<string | number, number>(
    [...allPositions.entries()].sort((a, b) => a[1] - b[1]).map(([key], index) => [key, index + 1]),
  )
  const rows: GridRow[] = results.map((result, rowIndex) => ({
    series: result.name,
    rowIndex,
    cells: columns.flatMap<GridCell>((column, columnIndex) => {
      const item = lookup[rowIndex].get(column.key)
      return hasValue(item) ? [{ key: column.key, columnIndex, item }] : []
    }),
  }))

  const valueColor = getValueColor({ ...input, results })
  const palette = valueColor
    ? results.map(result => {
        const finite = result.series.map(item => item.value).filter((v): v is number => Number.isFinite(v))
        const maxValue = numberExtent(finite)?.[1]
        return valueColor.colorAt(maxValue ?? valueColor.domain[0])
      })
    : input.palette
  const ordinalScheme = input.schemeType === 'ordinal' ? input.scheme : undefined
  const colorCount = ordinalScheme?.domain?.length || input.palette.length
  const entries: ChartLegendEntry[] = results.map((result, index) => {
    const style = getSeriesStyle(index, colorCount)
    return {
      name: result.name,
      color: getSeriesColor(result.name, index, {
        palette,
        scheme: ordinalScheme,
        customColors: input.customColors,
      }),
      marker: style.marker,
      markerFilled: style.markerFilled,
      dashArray: getDashArray(style.dash, DASH_UNIT),
    }
  })

  let timeline: SeriesModel['timeline']
  if (hasTimeline) {
    const span = fullDomain[1] - fullDomain[0] || 1
    const toX = (value: number) => ((value - fullDomain[0]) / span) * plotWidth
    const scales: TimelineScales = {
      toX,
      y: buildYScale(yDomain, input.timelineHeight, false),
      height: input.timelineHeight,
    }
    timeline = {
      height: input.timelineHeight,
      top: layout.timelineTop,
      fullDomain,
      selection,
      allX: numericX,
      toX,
      paths: results.map((result, index) => ({
        series: result.name,
        d: timelinePath(result.series, scales),
        color: entries[index].color,
      })),
    }
  }

  return {
    width,
    height,
    plotWidth,
    plotHeight,
    plotLeft: layout.plotLeft,
    plotTop: layout.plotTop,
    xTicks: xTickValues.map((tick, index) => ({ x: xPosition(tick), lines: xLayout.lines[index] })),
    xAngle: xLayout.angle,
    yTicks: yAxis.tickValues.map((value, index) => ({ y: yScale(value), label: yAxis.labels[index] })),
    ...getAxisLabelOffsets({ plotHeight, xTickHeight, yAxisWidth, sizes }),
    lineHeight,
    scaleType,
    timeClock,
    results,
    entries,
    columns,
    rows,
    colIndex,
    yDomain,
    lookup,
    yScale: value => yScale(value),
    valueColor,
    xPosition,
    timeline,
  }
}
