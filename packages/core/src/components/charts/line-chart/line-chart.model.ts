import { area, line } from 'd3-shape'
import { toXValue } from '../common/chart.props'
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
} from '../common/chart.scales'
import { toAreaCurveFactory, toCurveFactory } from '../common/chart.curves'
import {
  createColorScale,
  getCustomColor,
  getDashArray,
  getSeriesColor,
  getSeriesStyle,
  getValueColorStops,
} from '../common/chart.colors'
import { createXLabelFormatter, createYLabelFormatter, trimLabel } from '../common/chart.format'
import {
  getTickCount,
  getTickStep,
  getTickValues,
  getYAxisWidth,
  layoutXTicks,
  type TextMeasurer,
} from '../common/chart.ticks'
import { computeLayout, TIMELINE_PADDING } from '../common/chart.layout'
import { TICK_MARK } from '../common/chart-axis'
import type { ChartLegendEntry } from '../common/chart-legend'
import type { TimelineSelection } from '../common/chart-timeline'
import type {
  ChartColorScheme,
  ChartCustomColor,
  ChartDataItem,
  ChartReferenceLine,
  ChartScaleType,
  ChartSeries,
  ChartXFormatter,
  ChartXValue,
  ChartYFormatter,
} from '../common/chart.interfaces'
import type { LineChartCurve, LineChartScaleType, LineChartSchemeType } from './line-chart.interfaces'

// ds-token-check: intentional — SVG plot geometry in user units, the same in every brand
export const DEFAULT_VIEW: [number, number] = [600, 400]
export const MARGIN = { top: 10, right: 20, bottom: 10, left: 20 }
export const TICK_GAP = 4

export interface ModelItem extends ChartDataItem {
  /** The x value as the consumer passed it, before a time scale parsed it. */
  rawName?: ChartXValue
}

export const rawNameOf = (item: ChartDataItem): ChartXValue => (item as ModelItem).rawName ?? item.name

export const hasRange = (item: ChartDataItem): boolean => Number.isFinite(item.min) && Number.isFinite(item.max)

export const hasValue = (item: ChartDataItem | undefined): item is ChartDataItem & { value: number } =>
  typeof item?.value === 'number' && Number.isFinite(item.value)

export const xKey = (name: ChartXValue): string | number => (name instanceof Date ? name.getTime() : String(name))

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

export interface Model {
  width: number
  height: number
  plotWidth: number
  plotHeight: number
  plotLeft: number
  plotTop: number
  xTicks: { x: number; lines: string[] }[]
  xAngle: 0 | -30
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
  /** Line and range paths, indexed like `results`. */
  paths: { line: string; range?: string; highlight: string }[]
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
    paths: { series: string; d: string; color: string }[]
  }
}

/** Everything the model reads. Compared key by key to decide whether a render can reuse the last model. */
export interface LineChartModelInput {
  width: number
  height: number
  results: ChartSeries[]
  xScaleType: LineChartScaleType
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
  schemeType: LineChartSchemeType
  customColors?: ChartCustomColor[] | ((name: string) => string)
  curve: LineChartCurve
  gradientId: string
  tryFormat: <A>(label: string, formatter: (argument: A) => unknown, argument: A) => string | undefined
  log: (message: string) => void
  /** Bumped when a probed CSS metric changes, so the model rebuilds. */
  metricsVersion: number
}

const getValueColor = (input: LineChartModelInput): Model['valueColor'] => {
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

/** Builds the plot geometry, scales, grid and colors from the inputs. Pure: no DOM access. */
export const buildLineChartModel = (input: LineChartModelInput): Model => {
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
  const lineHeight = fontSize * 1.2
  const hasXLabel = input.xAxis && !!input.xAxisLabel
  const hasYLabel = input.yAxis && !!input.yAxisLabel
  const labelFontSize = input.axisLabelFontSize ?? fontSize
  const xLabelHeight = hasXLabel ? labelFontSize * 1.5 : 0
  const yLabelWidth = hasYLabel ? labelFontSize * 1.5 : 0

  const roughHeight = Math.max(
    0,
    height - MARGIN.top - MARGIN.bottom - timelineBlock - xLabelHeight - (input.xAxis ? fontSize * 2 + TICK_MARK : 0),
  )
  const yTickCount = getTickCount('y', roughHeight)
  const roughY = buildYScale(yDomain, roughHeight, rounding.y, yTickCount)
  const yTickValues = input.yAxis ? getTickValues(roughY, input.yTicks, yTickCount) : []
  const yStep = getTickStep(yTickValues)
  const baseFormatY = createYLabelFormatter({ locale: input.locale, step: yStep })
  const customY = input.yAxisTickFormatting
  const formatY = customY
    ? (value: number) => input.tryFormat('yAxisTickFormatting', customY, value) ?? baseFormatY(value)
    : baseFormatY
  const yLabels = yTickValues.map(value => {
    const text = formatY(value)
    return input.trimYAxisTicks ? trimLabel(text, input.maxYAxisTickLength) : text
  })
  const yAxisWidth = input.yAxis ? getYAxisWidth(yLabels, measure) + TICK_MARK : 0
  const widthLayout = computeLayout({
    width,
    height,
    margin: MARGIN,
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
  const xTickValues: ChartXValue[] = input.xAxis
    ? getTickValues<ChartXValue>(
        xScale as { domain(): ChartXValue[]; ticks?(count?: number): ChartXValue[] },
        input.xTicks?.map(tick => toXValue(tick, scaleType)),
        getTickCount('x', plotWidth),
      )
    : []
  const numericTicks = xTickValues.map(tick => (tick instanceof Date ? tick.getTime() : Number(tick)))
  const xStep = scaleType === 'ordinal' ? 1 : getTickStep(numericTicks)
  const baseFormatX = createXLabelFormatter({ scaleType, locale: input.locale, step: xStep })
  const customX = input.xAxisTickFormatting
  const formatX: ChartXFormatter = customX
    ? value => input.tryFormat('xAxisTickFormatting', customX, value) ?? baseFormatX(value)
    : baseFormatX
  const xLayout = layoutXTicks(
    xTickValues.map(tick => formatX(tick)),
    {
      spacing: plotWidth / Math.max(1, xTickValues.length),
      rotate: input.rotateXAxisTicks,
      wrap: input.wrapTicks,
      trim: input.trimXAxisTicks,
      maxLength: input.maxXAxisTickLength,
      measure,
    },
  )
  const widestX = Math.max(0, ...xLayout.labels.map(measure))
  const xTickHeight = !input.xAxis
    ? 0
    : TICK_MARK +
      TICK_GAP +
      (xLayout.angle
        ? widestX * Math.sin(Math.PI / 6) + fontSize
        : Math.max(...xLayout.lines.map(l => l.length), 1) * lineHeight)
  const layout = computeLayout({
    width,
    height,
    margin: MARGIN,
    yAxisWidth,
    yLabelWidth,
    xAxisHeight: xTickHeight,
    xLabelHeight,
    timelineBlock,
  })
  const plotHeight = layout.plotHeight
  const yScale = buildYScale(yDomain, plotHeight, rounding.y, yTickCount)
  const xPosition = (name: ChartXValue): number => {
    if (scaleType === 'ordinal') return (xScale as (value: string) => number | undefined)(String(name)) ?? 0
    return (xScale as (value: number) => number)(name instanceof Date ? name.getTime() : Number(name))
  }
  const inBrush = (name: ChartXValue): boolean => {
    if (!brush) return true
    const value = name instanceof Date ? name.getTime() : Number(name)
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
      dashArray: getDashArray(style.dash, 2),
    }
  })

  let timeline: Model['timeline']
  if (hasTimeline) {
    const span = fullDomain[1] - fullDomain[0] || 1
    const toX = (value: number) => ((value - fullDomain[0]) / span) * plotWidth
    const miniY = buildYScale(yDomain, input.timelineHeight, false)
    const miniLine = line<ChartDataItem>()
      .defined(hasValue)
      .x(item => toX(item.name instanceof Date ? item.name.getTime() : Number(item.name)))
      .y(item => miniY(item.value as number))
    timeline = {
      height: input.timelineHeight,
      top: layout.timelineTop,
      fullDomain,
      selection,
      allX: numericX,
      toX,
      paths: results.map((result, index) => ({
        series: result.name,
        d: miniLine(result.series) ?? '',
        color: entries[index].color,
      })),
    }
  }

  const pathGenerator = line<ChartDataItem>()
    .defined(hasValue)
    .x(item => xPosition(item.name))
    .y(item => yScale(item.value as number))
    .curve(toCurveFactory(input.curve, input.log))
  const areaGenerator = area<ChartDataItem>()
    .defined(hasRange)
    .x(item => xPosition(item.name))
    .y0(item => yScale(item.min as number))
    .y1(item => yScale(item.max as number))
    .curve(toAreaCurveFactory(input.curve))
  const highlightGenerator = area<ChartDataItem>()
    .defined(hasValue)
    .x(item => xPosition(item.name))
    .y0(plotHeight)
    .y1(item => yScale(item.value as number))
    .curve(toAreaCurveFactory(input.curve))
  const paths = results.map(result => ({
    line: pathGenerator(result.series) ?? '',
    range: result.series.some(hasRange) ? (areaGenerator(result.series) ?? '') : undefined,
    highlight: highlightGenerator(result.series) ?? '',
  }))

  return {
    width,
    height,
    plotWidth,
    plotHeight,
    plotLeft: layout.plotLeft,
    plotTop: layout.plotTop,
    xTicks: xTickValues.map((tick, index) => ({ x: xPosition(tick), lines: xLayout.lines[index] })),
    xAngle: xLayout.angle,
    yTicks: yTickValues.map((value, index) => ({ y: yScale(value), label: yLabels[index] })),
    xLabelY: plotHeight + xTickHeight + labelFontSize * 0.25,
    yLabelX: -(yAxisWidth + yLabelWidth - labelFontSize * 0.25),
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
    paths,
    valueColor,
    xPosition,
    timeline,
  }
}

/** True when the two inputs hold the same values key by key. */
export const sameModelInput = (a: LineChartModelInput | undefined, b: LineChartModelInput): boolean => {
  if (!a) return false
  const keys = Object.keys(b) as (keyof LineChartModelInput)[]
  return keys.length === Object.keys(a).length && keys.every(key => a[key] === b[key])
}
