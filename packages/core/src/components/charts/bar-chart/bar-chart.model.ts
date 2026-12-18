import { TICK_MARK, type XAxisTick, type YAxisTick } from '../common/chart-axis'
import type { ChartLegendEntry } from '../common/chart-legend'
import { getBarPath, getBarRect, type BarRect } from '../common/chart.bars'
import { getSeriesColor } from '../common/chart.colors'
import { formatTooltipValue, trimLabel, type TryFormat } from '../common/chart.format'
import type { ChartColorScheme, ChartCustomColor } from '../common/chart.interfaces'
import { CHART_MARGIN, computeLayout } from '../common/chart.layout'
import {
  buildValueAxis,
  getAxisLabelOffsets,
  getAxisTextSizes,
  getRoughPlotHeight,
  getXTickHeight,
} from '../common/chart.model'
import { buildBandScale, getYDomain } from '../common/chart.scales'
import { getYAxisWidth, layoutXTicks, type TextMeasurer } from '../common/chart.ticks'
import type { BarChartItem, BarChartOrientation, BarChartTickFormatter } from './bar-chart.interfaces'

// ds-token-check: intentional — SVG plot geometry in user units, the same in every brand
const LABEL_GAP = 4
const TICK_LABEL_GAP = 8
/** Smallest pointer target along the category axis (WCAG 2.5.8). */
const MIN_TARGET = 24

export interface BarChartModelInput {
  width: number
  height: number
  items: BarChartItem[]
  orientation: BarChartOrientation
  xAxis: boolean
  yAxis: boolean
  xAxisLabel?: string
  yAxisLabel?: string
  roundDomains: boolean
  scaleMax?: number
  trimXAxisTicks: boolean
  trimYAxisTicks: boolean
  maxXAxisTickLength: number
  maxYAxisTickLength: number
  rotateXAxisTicks: boolean
  wrapTicks: boolean
  xAxisTickFormatting?: BarChartTickFormatter
  yAxisTickFormatting?: BarChartTickFormatter
  showDataLabel: boolean
  dataLabelFormatting?: (value: number) => string
  locale: string
  tickFontSize: number
  axisLabelFontSize?: number
  measureText: TextMeasurer
  palette: readonly string[]
  scheme?: ChartColorScheme
  customColors?: ChartCustomColor[] | ((name: string) => string)
  barGap: number
  barMaxSize: number
  barRadius: number
  tryFormat: TryFormat
  /** Bumped when a probed CSS metric changes, so the model rebuilds. */
  metricsVersion: number
}

export interface BarChartDataLabel {
  text: string
  x: number
  y: number
  anchor: 'start' | 'middle' | 'end'
  baseline: 'auto' | 'hanging' | 'central'
}

export interface BarChartBar {
  index: number
  name: string
  value: number
  color: string
  rect: BarRect
  path: string
  /** The pointer target: the whole band across the plot, at least 24 units thick. Targets of thin bands overlap, see `getNearestBarIndex`. */
  hit: { x: number; y: number; width: number; height: number }
  label?: BarChartDataLabel
}

export interface BarChartModel {
  width: number
  height: number
  plotWidth: number
  plotHeight: number
  plotLeft: number
  plotTop: number
  orientation: BarChartOrientation
  xTicks: XAxisTick[]
  xAngle: 0 | -30
  yTicks: YAxisTick[]
  xLabelY: number
  yLabelX: number
  lineHeight: number
  bars: BarChartBar[]
  entries: ChartLegendEntry[]
  /** The value domain after rounding, as the value axis shows it. */
  valueDomain: [number, number]
}

const getDataLabel = (rect: BarRect, text: string): BarChartDataLabel => {
  const centerX = rect.x + rect.width / 2
  const centerY = rect.y + rect.height / 2
  switch (rect.end) {
    case 'top':
      return { text, x: centerX, y: rect.y - LABEL_GAP, anchor: 'middle', baseline: 'auto' }
    case 'bottom':
      return { text, x: centerX, y: rect.y + rect.height + LABEL_GAP, anchor: 'middle', baseline: 'hanging' }
    case 'right':
      return { text, x: rect.x + rect.width + LABEL_GAP, y: centerY, anchor: 'start', baseline: 'central' }
    default:
      return { text, x: rect.x - LABEL_GAP, y: centerY, anchor: 'end', baseline: 'central' }
  }
}

/** Builds the plot geometry, axes, bars and colors from the inputs. Pure: no DOM access. */
export const buildBarChartModel = (input: BarChartModelInput): BarChartModel => {
  const { width, height, items, orientation } = input
  const horizontal = orientation === 'horizontal'
  const measure = input.measureText
  const fontSize = input.tickFontSize
  const sizes = getAxisTextSizes(input)
  const { lineHeight, xLabelHeight, yLabelWidth } = sizes

  const domain = getYDomain([{ name: '', series: items }], { autoScale: false, yScaleMax: input.scaleMax })

  const customLabel = input.dataLabelFormatting
  const dataLabels = input.showDataLabel
    ? items.map(
        item =>
          (customLabel ? input.tryFormat('dataLabelFormatting', customLabel, item.value) : undefined) ??
          formatTooltipValue(item.value, input.locale),
      )
    : []
  const margin = { ...CHART_MARGIN }
  if (dataLabels.length > 0) {
    if (horizontal) margin.right += Math.max(0, ...dataLabels.map(measure)) + LABEL_GAP
    else margin.top += lineHeight + LABEL_GAP
  }
  // Labels of negative bars sit past the bar end, where the category tick labels are, so the value range starts this far in.
  const negativeLabels = dataLabels.filter((_, index) => items[index].value < 0)
  const negativeRoom =
    negativeLabels.length === 0
      ? 0
      : (horizontal ? Math.max(0, ...negativeLabels.map(measure)) : lineHeight) + LABEL_GAP

  const categoryFormatting = horizontal ? input.yAxisTickFormatting : input.xAxisTickFormatting
  const categoryFormattingName = horizontal ? 'yAxisTickFormatting' : 'xAxisTickFormatting'
  const names = items.map(item =>
    categoryFormatting
      ? (input.tryFormat(categoryFormattingName, categoryFormatting, item.name) ?? item.name)
      : item.name,
  )

  const layoutFor = (yAxisWidth: number, xAxisHeight: number) =>
    computeLayout({ width, height, margin, yAxisWidth, yLabelWidth, xAxisHeight, xLabelHeight, timelineBlock: 0 })
  const tickHeight = (xLayout: ReturnType<typeof layoutXTicks>) =>
    getXTickHeight(xLayout, { show: input.xAxis, fontSize, lineHeight, measure })
  const tickOptions = {
    rotate: input.rotateXAxisTicks,
    wrap: input.wrapTicks,
    trim: input.trimXAxisTicks,
    maxLength: input.maxXAxisTickLength,
    measure,
  }
  const valueAxisBase = {
    domain,
    round: input.roundDomains,
    ticks: undefined,
    locale: input.locale,
    tryFormat: input.tryFormat,
    measure,
  }

  let yAxisWidth: number
  let xTickHeight: number
  let plotWidth: number
  let plotHeight: number
  let plotLeft: number
  let plotTop: number
  let xTicks: XAxisTick[]
  let yTicks: YAxisTick[]
  let xAngle: 0 | -30
  let band: ReturnType<typeof buildBandScale>
  let scale: ReturnType<ReturnType<typeof buildValueAxis>['scale']>

  if (horizontal) {
    const categoryLabels = names.map(name => (input.trimYAxisTicks ? trimLabel(name, input.maxYAxisTickLength) : name))
    yAxisWidth = input.yAxis ? getYAxisWidth(categoryLabels, measure) + TICK_MARK : 0
    plotWidth = layoutFor(yAxisWidth, 0).plotWidth
    const valueAxis = buildValueAxis({
      ...valueAxisBase,
      orientation: 'horizontal',
      roughLength: plotWidth,
      show: input.xAxis,
      formatting: input.xAxisTickFormatting,
      formattingName: 'xAxisTickFormatting',
      trim: input.trimXAxisTicks,
      maxLength: input.maxXAxisTickLength,
    })
    const xLayout = layoutXTicks(valueAxis.labels, {
      ...tickOptions,
      spacing: plotWidth / Math.max(1, valueAxis.tickValues.length),
    })
    xTickHeight = tickHeight(xLayout)
    xAngle = xLayout.angle
    const layout = layoutFor(yAxisWidth, xTickHeight)
    ;({ plotHeight, plotLeft, plotTop } = layout)
    band = buildBandScale(items.length, plotHeight, input.barGap, input.barMaxSize)
    scale = valueAxis.scale(plotWidth).range([Math.min(negativeRoom, plotWidth), plotWidth])
    const every = band.step > 0 ? Math.max(1, Math.ceil(lineHeight / band.step)) : 1
    yTicks = input.yAxis
      ? items.flatMap((_, index) =>
          index % every === 0 ? [{ y: band.center(index), label: categoryLabels[index] }] : [],
        )
      : []
    xTicks = valueAxis.tickValues.map((value, index) => ({ x: scale(value), lines: xLayout.lines[index] }))
  } else {
    const roughHeight = getRoughPlotHeight({ height, margin, below: xLabelHeight, xAxis: input.xAxis, fontSize })
    const valueAxis = buildValueAxis({
      ...valueAxisBase,
      roughLength: roughHeight,
      show: input.yAxis,
      formatting: input.yAxisTickFormatting,
      formattingName: 'yAxisTickFormatting',
      trim: input.trimYAxisTicks,
      maxLength: input.maxYAxisTickLength,
    })
    yAxisWidth = valueAxis.width
    plotWidth = layoutFor(yAxisWidth, 0).plotWidth
    band = buildBandScale(items.length, plotWidth, input.barGap, input.barMaxSize)
    const xLayout = layoutXTicks(names, { ...tickOptions, spacing: band.step || plotWidth })
    xTickHeight = tickHeight(xLayout)
    xAngle = xLayout.angle
    const layout = layoutFor(yAxisWidth, xTickHeight)
    ;({ plotHeight, plotLeft, plotTop } = layout)
    scale = valueAxis.scale(plotHeight).range([Math.max(0, plotHeight - negativeRoom), 0])
    const needed = xLayout.angle ? fontSize * 2 : Math.max(0, ...xLayout.lines.flat().map(measure)) + TICK_LABEL_GAP
    const every = band.step > 0 ? Math.max(1, Math.ceil(needed / band.step)) : 1
    xTicks = input.xAxis
      ? items.flatMap((_, index) =>
          index % every === 0 ? [{ x: band.center(index), lines: xLayout.lines[index] }] : [],
        )
      : []
    yTicks = valueAxis.tickValues.map((value, index) => ({ y: scale(value), label: valueAxis.labels[index] }))
  }

  const [domainMin, domainMax] = scale.domain()
  const clamped = scale.copy().clamp(true)
  const position = (value: number) => clamped(value)
  const colorOptions = { palette: input.palette, scheme: input.scheme, customColors: input.customColors }
  const bars: BarChartBar[] = items.map((item, index) => {
    const rect = getBarRect(item.value, band.start(index), band.band, position, orientation)
    const thickness = Math.max(band.step, MIN_TARGET)
    const start = band.center(index) - thickness / 2
    return {
      index,
      name: item.name,
      value: item.value,
      color: getSeriesColor(item.name, index, colorOptions),
      rect,
      path: getBarPath(rect, input.barRadius),
      hit: horizontal
        ? { x: 0, y: start, width: plotWidth, height: thickness }
        : { x: start, y: 0, width: thickness, height: plotHeight },
      label: input.showDataLabel ? getDataLabel(rect, dataLabels[index]) : undefined,
    }
  })

  return {
    width,
    height,
    plotWidth,
    plotHeight,
    plotLeft,
    plotTop,
    orientation,
    xTicks,
    xAngle,
    yTicks,
    ...getAxisLabelOffsets({ plotHeight, xTickHeight, yAxisWidth, sizes }),
    lineHeight,
    bars,
    entries: bars.map(bar => ({ name: bar.name, color: bar.color, marker: 'square', markerFilled: true })),
    valueDomain: [domainMin, domainMax],
  }
}

/** The bar whose band center is nearest to the pointer, given the hit area under it and the pointer position along that area (0 to 1). Targets of thin bands overlap, so the area under the pointer is not always that bar. */
export const getNearestBarIndex = (model: BarChartModel, hitIndex: number, fraction: number): number => {
  const horizontal = model.orientation === 'horizontal'
  const center = (bar: BarChartBar) => (horizontal ? bar.hit.y + bar.hit.height / 2 : bar.hit.x + bar.hit.width / 2)
  const { hit } = model.bars[hitIndex]
  const position = horizontal ? hit.y + fraction * hit.height : hit.x + fraction * hit.width
  return model.bars.reduce(
    (nearest, bar) =>
      Math.abs(center(bar) - position) < Math.abs(center(model.bars[nearest]) - position) ? bar.index : nearest,
    hitIndex,
  )
}
