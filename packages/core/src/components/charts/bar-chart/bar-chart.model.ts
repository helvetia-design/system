import { TICK_MARK, type XAxisTick, type YAxisTick } from '../common/chart-axis'
import type { ChartLegendEntry } from '../common/chart-legend'
import { getBarPath, getBarSpanRect, type BarRect } from '../common/chart.bars'
import { getCustomColor, getSeriesColor } from '../common/chart.colors'
import { pickTextTone } from '../common/chart.contrast'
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
import { buildBandScale, numberExtent } from '../common/chart.scales'
import { getYAxisWidth, layoutXTicks, type ChartTickAngle, type TextMeasurer } from '../common/chart.ticks'
import type {
  BarChartOrientation,
  BarChartSeries,
  BarChartTickFormatter,
  BarChartVariant,
} from './bar-chart.interfaces'

// ds-token-check: intentional — SVG plot geometry in user units, the same in every brand
const LABEL_GAP = 4
const INSIDE_LABEL_GAP = 8
const TICK_LABEL_GAP = 8
/** Smallest pointer target along the category axis (WCAG 2.5.8). */
const MIN_TARGET = 24
/** Width of the bold data label over the width `measureText` returns for the regular tick font. */
const BOLD_WIDTH = 1.1
const MAX_LAYOUT_PASSES = 3

export type BarChartLabelTone = 'default' | 'inverted'

export interface BarChartModelInput {
  width: number
  height: number
  /** The data as series. A plain item list is one series with an empty name. */
  series: BarChartSeries[]
  /** True for series data: the color and the legend follow the series. False for a plain item list. */
  multi: boolean
  variant: BarChartVariant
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
  /** Share of its slot on the category axis that a bar, or a group of bars, takes. */
  barRatio: number
  barMaxSize: number
  barRadius: number
  /** The computed color of a fill, for the contrast of a data label inside the bar. */
  resolveColor: (color: string) => string
  /** The text colors a data label inside a bar may take, as computed colors. */
  labelTones: Record<BarChartLabelTone, string>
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
  /** Upright text, read from bottom to top. */
  rotated: boolean
  /** Inside the bar, in the text color `tone`. Outside the bar the label has the default color. */
  inside: boolean
  tone: BarChartLabelTone
}

export interface BarChartBar {
  /** Position in `bars`. */
  index: number
  categoryIndex: number
  seriesIndex: number
  /** The category name. */
  name: string
  /** The series name, empty for a plain item list. */
  series: string
  /** The name the highlight and `activeEntries` use: the series with series data, else the category. */
  activeName: string
  value: number
  color: string
  rect: BarRect
  path: string
  label?: BarChartDataLabel
}

export interface BarChartCategory {
  index: number
  name: string
  /** Middle of the slot on the category axis. */
  center: number
  /** The pointer target: the whole slot across the plot, at least 24 units thick. Targets of thin slots overlap, see `getBarAt`. */
  hit: { x: number; y: number; width: number; height: number }
  /** Indexes of the bars of this category, in series order. */
  bars: number[]
}

export interface BarChartRow {
  seriesIndex: number
  series: string
  /** Indexes of the bars of this series, in category order. */
  bars: number[]
}

export interface BarChartModel {
  width: number
  height: number
  plotWidth: number
  plotHeight: number
  plotLeft: number
  plotTop: number
  orientation: BarChartOrientation
  multi: boolean
  xTicks: XAxisTick[]
  xAngle: ChartTickAngle
  yTicks: YAxisTick[]
  xLabelY: number
  yLabelX: number
  lineHeight: number
  /** Position of the zero line on the value axis, in plot units. */
  zero: number
  categories: BarChartCategory[]
  /** Every bar, by category and then by series. */
  bars: BarChartBar[]
  /** The series that have bars, as the rows of the keyboard grid. */
  rows: BarChartRow[]
  entries: ChartLegendEntry[]
  /** The value domain after rounding, as the value axis shows it. */
  valueDomain: [number, number]
}

interface BarSlot {
  categoryIndex: number
  seriesIndex: number
  name: string
  series: string
  value: number
  /** The value the bar starts at: zero, or the end of the segment below it in a stack. */
  from: number
  /** False for an inner segment of a stack, which keeps square corners. */
  outer: boolean
  text: string
}

interface LabelReserve {
  positive: boolean
  negative: boolean
}

/**
 * The categories in the order they first appear, over every series. A plain item list has one category per item,
 * so two items with the same name keep their own bar.
 */
const getCategoryNames = (input: BarChartModelInput): string[] =>
  input.multi
    ? [...new Set(input.series.flatMap(entry => entry.series.map(item => item.name)))]
    : (input.series[0]?.series ?? []).map(item => item.name)

/** One slot per item, by category and then by series. In a stack a slot starts where the one below ends. */
const getSlots = (input: BarChartModelInput, names: string[], format: (value: number) => string): BarSlot[] => {
  const stacked = input.variant === 'stacked'
  const slots: BarSlot[] = []
  names.forEach((name, categoryIndex) => {
    let positive = 0
    let negative = 0
    const ofCategory: BarSlot[] = []
    input.series.forEach((entry, seriesIndex) => {
      const item = input.multi ? entry.series.find(candidate => candidate.name === name) : entry.series[categoryIndex]
      if (!item) return
      const { value } = item
      const from = !stacked ? 0 : value < 0 ? negative : positive
      if (value < 0) negative += value
      else positive += value
      ofCategory.push({
        categoryIndex,
        seriesIndex,
        name,
        series: entry.name,
        value,
        from,
        outer: true,
        text: input.showDataLabel ? format(value) : '',
      })
    })
    if (stacked) {
      const lastOf = (negativeSide: boolean) =>
        ofCategory.filter(slot => slot.value !== 0 && slot.value < 0 === negativeSide).pop()
      const ends = [lastOf(false), lastOf(true)]
      ofCategory.forEach(slot => (slot.outer = ends.includes(slot)))
    }
    slots.push(...ofCategory)
  })
  return slots
}

const fitsInside = (rect: BarRect, textLength: number, lineHeight: number): boolean => {
  const vertical = rect.end === 'top' || rect.end === 'bottom'
  const along = vertical ? rect.height : rect.width
  const across = vertical ? rect.width : rect.height
  return textLength + 2 * INSIDE_LABEL_GAP <= along && lineHeight <= across
}

const getInsideLabel = (rect: BarRect, text: string, tone: BarChartLabelTone): BarChartDataLabel => {
  const centerX = rect.x + rect.width / 2
  const centerY = rect.y + rect.height / 2
  const base = { text, baseline: 'central', inside: true, tone } as const
  switch (rect.end) {
    case 'top':
      return { ...base, x: centerX, y: rect.y + INSIDE_LABEL_GAP, anchor: 'end', rotated: true }
    case 'bottom':
      return { ...base, x: centerX, y: rect.y + rect.height - INSIDE_LABEL_GAP, anchor: 'start', rotated: true }
    case 'right':
      return { ...base, x: rect.x + rect.width - INSIDE_LABEL_GAP, y: centerY, anchor: 'end', rotated: false }
    default:
      return { ...base, x: rect.x + INSIDE_LABEL_GAP, y: centerY, anchor: 'start', rotated: false }
  }
}

/** The label past the value end of a bar. Above or below an upright bar it turns upright when it is wider than the bar. */
const getOutsideLabel = (rect: BarRect, text: string, upright: boolean): BarChartDataLabel => {
  const centerX = rect.x + rect.width / 2
  const centerY = rect.y + rect.height / 2
  const base = { text, inside: false, tone: 'default' } as const
  switch (rect.end) {
    case 'top':
      return upright
        ? { ...base, x: centerX, y: rect.y - LABEL_GAP, anchor: 'start', baseline: 'central', rotated: true }
        : { ...base, x: centerX, y: rect.y - LABEL_GAP, anchor: 'middle', baseline: 'auto', rotated: false }
    case 'bottom': {
      const y = rect.y + rect.height + LABEL_GAP
      return upright
        ? { ...base, x: centerX, y, anchor: 'end', baseline: 'central', rotated: true }
        : { ...base, x: centerX, y, anchor: 'middle', baseline: 'hanging', rotated: false }
    }
    case 'right':
      return {
        ...base,
        x: rect.x + rect.width + LABEL_GAP,
        y: centerY,
        anchor: 'start',
        baseline: 'central',
        rotated: false,
      }
    default:
      return { ...base, x: rect.x - LABEL_GAP, y: centerY, anchor: 'end', baseline: 'central', rotated: false }
  }
}

/** Builds the plot geometry, axes, bars and colors from the inputs. Pure: no DOM access. */
export const buildBarChartModel = (input: BarChartModelInput): BarChartModel => {
  const { width, height, orientation } = input
  const horizontal = orientation === 'horizontal'
  const stacked = input.variant === 'stacked'
  const measure = input.measureText
  const measureLabel = (text: string) => measure(text) * BOLD_WIDTH
  const fontSize = input.tickFontSize
  const sizes = getAxisTextSizes(input)
  const { lineHeight, xLabelHeight, yLabelWidth } = sizes

  const customLabel = input.dataLabelFormatting
  const formatLabel = (value: number) =>
    (customLabel ? input.tryFormat('dataLabelFormatting', customLabel, value) : undefined) ??
    formatTooltipValue(value, input.locale)
  const categoryNames = getCategoryNames(input)
  const slots = getSlots(input, categoryNames, formatLabel)
  const seriesCount = Math.max(1, input.series.length)
  const perCategory = stacked ? 1 : seriesCount

  const extent = numberExtent([0, ...slots.flatMap(slot => [slot.from, slot.from + slot.value])]) ?? [0, 0]
  const domain: [number, number] = [extent[0], input.scaleMax ?? extent[1]]

  const categoryFormatting = horizontal ? input.yAxisTickFormatting : input.xAxisTickFormatting
  const categoryFormattingName = horizontal ? 'yAxisTickFormatting' : 'xAxisTickFormatting'
  const names = categoryNames.map(name =>
    categoryFormatting ? (input.tryFormat(categoryFormattingName, categoryFormatting, name) ?? name) : name,
  )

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
  const labelsOf = (negative: boolean) =>
    slots.filter(slot => slot.text && slot.value < 0 === negative).map(slot => measureLabel(slot.text))

  const build = (reserve: LabelReserve): BarChartModel => {
    const margin = { ...CHART_MARGIN }
    const layoutFor = (yAxisWidth: number, xAxisHeight: number) =>
      computeLayout({ width, height, margin, yAxisWidth, yLabelWidth, xAxisHeight, xLabelHeight, timelineBlock: 0 })
    const tickHeight = (xLayout: ReturnType<typeof layoutXTicks>) =>
      getXTickHeight(xLayout, { show: input.xAxis, fontSize, lineHeight, measure })
    const maxBand = input.barMaxSize * perCategory

    let yAxisWidth: number
    let xTickHeight: number
    let plotWidth: number
    let plotHeight: number
    let plotLeft: number
    let plotTop: number
    let xTicks: XAxisTick[]
    let yTicks: YAxisTick[]
    let xAngle: ChartTickAngle
    let band: ReturnType<typeof buildBandScale>
    let scale: ReturnType<ReturnType<typeof buildValueAxis>['scale']>
    /** An outside label of an upright bar turns upright when it is wider than this. */
    let labelSlot = Infinity

    if (horizontal) {
      // A lying label keeps its direction, so its room is its width.
      const room = (negative: boolean) => Math.max(0, ...labelsOf(negative)) + LABEL_GAP
      if (reserve.positive) margin.right += room(false)
      const negativeRoom = reserve.negative ? room(true) : 0
      const categoryLabels = names.map(name =>
        input.trimYAxisTicks ? trimLabel(name, input.maxYAxisTickLength) : name,
      )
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
      ;({ plotHeight, plotLeft, plotTop } = layoutFor(yAxisWidth, xTickHeight))
      band = buildBandScale(names.length, plotHeight, input.barRatio, maxBand)
      scale = valueAxis.scale(plotWidth).range([Math.min(negativeRoom, plotWidth), plotWidth])
      const every = band.step > 0 ? Math.max(1, Math.ceil(lineHeight / band.step)) : 1
      yTicks = input.yAxis
        ? names.flatMap((_, index) =>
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
      band = buildBandScale(names.length, plotWidth, input.barRatio, maxBand)
      labelSlot = perCategory > 1 ? band.band / perCategory : band.step
      const slot = labelSlot
      const room = (negative: boolean) =>
        Math.max(0, ...labelsOf(negative).map(length => (length > slot ? length : lineHeight))) + LABEL_GAP
      if (reserve.positive) margin.top += room(false)
      const negativeRoom = reserve.negative ? room(true) : 0
      const xLayout = layoutXTicks(names, { ...tickOptions, spacing: band.step || plotWidth })
      xTickHeight = tickHeight(xLayout)
      xAngle = xLayout.angle
      ;({ plotHeight, plotLeft, plotTop } = layoutFor(yAxisWidth, xTickHeight))
      scale = valueAxis.scale(plotHeight).range([Math.max(0, plotHeight - negativeRoom), 0])
      const needed = xLayout.angle ? fontSize * 2 : Math.max(0, ...xLayout.lines.flat().map(measure)) + TICK_LABEL_GAP
      const every = band.step > 0 ? Math.max(1, Math.ceil(needed / band.step)) : 1
      xTicks = input.xAxis
        ? names.flatMap((_, index) =>
            index % every === 0 ? [{ x: band.center(index), lines: xLayout.lines[index] }] : [],
          )
        : []
      yTicks = valueAxis.tickValues.map((value, index) => ({ y: scale(value), label: valueAxis.labels[index] }))
    }

    const [domainMin, domainMax] = scale.domain()
    const clamped = scale.copy().clamp(true)
    const position = (value: number) => clamped(value)
    const thickness = band.band / perCategory
    const colorOptions = { palette: input.palette, scheme: input.scheme, customColors: input.customColors }

    const getLabel = (slot: BarSlot, rect: BarRect, color: string): BarChartDataLabel | undefined => {
      if (!slot.text) return undefined
      const length = measureLabel(slot.text)
      const tone = fitsInside(rect, length, lineHeight)
        ? pickTextTone(input.resolveColor(color), input.labelTones)
        : undefined
      if (tone) return getInsideLabel(rect, slot.text, tone)
      // A label past a segment of a stack would read as the total, so it is left out.
      return stacked ? undefined : getOutsideLabel(rect, slot.text, length > labelSlot)
    }

    const bars: BarChartBar[] = slots.map((slot, index) => {
      const start = band.start(slot.categoryIndex) + (stacked ? 0 : slot.seriesIndex * thickness)
      const rect = getBarSpanRect(slot.from, slot.from + slot.value, start, thickness, position, orientation)
      const color =
        getCustomColor(slot.name, input.customColors) ?? getSeriesColor(slot.series, slot.seriesIndex, colorOptions)
      return {
        index,
        categoryIndex: slot.categoryIndex,
        seriesIndex: slot.seriesIndex,
        name: slot.name,
        series: slot.series,
        activeName: input.multi ? slot.series : slot.name,
        value: slot.value,
        color,
        rect,
        path: getBarPath(rect, slot.outer ? input.barRadius : 0),
        label: getLabel(slot, rect, color),
      }
    })

    const hitSize = Math.max(band.step, MIN_TARGET)
    const categories: BarChartCategory[] = categoryNames.map((name, index) => {
      const center = band.center(index)
      const start = center - hitSize / 2
      return {
        index,
        name,
        center,
        hit: horizontal
          ? { x: 0, y: start, width: plotWidth, height: hitSize }
          : { x: start, y: 0, width: hitSize, height: plotHeight },
        bars: bars.filter(bar => bar.categoryIndex === index).map(bar => bar.index),
      }
    })

    const rows: BarChartRow[] = input.series
      .map((entry, seriesIndex) => ({
        seriesIndex,
        series: entry.name,
        bars: bars.filter(bar => bar.seriesIndex === seriesIndex).map(bar => bar.index),
      }))
      .filter(row => row.bars.length > 0)

    return {
      width,
      height,
      plotWidth,
      plotHeight,
      plotLeft,
      plotTop,
      orientation,
      multi: input.multi,
      xTicks,
      xAngle,
      yTicks,
      ...getAxisLabelOffsets({ plotHeight, xTickHeight, yAxisWidth, sizes }),
      lineHeight,
      zero: position(0),
      categories,
      bars,
      rows,
      entries: input.multi
        ? input.series.map((entry, index) => ({
            name: entry.name,
            color: getSeriesColor(entry.name, index, colorOptions),
            marker: 'circle',
            markerFilled: true,
          }))
        : [],
      valueDomain: [domainMin, domainMax],
    }
  }

  // A label that does not fit into its bar goes past the value end and needs room there. That room shortens the
  // bars, so the layout runs again until no new side needs room.
  const reserve: LabelReserve = { positive: false, negative: false }
  let model = build(reserve)
  for (let pass = 1; pass < MAX_LAYOUT_PASSES; pass++) {
    const outside = model.bars.filter(bar => bar.label && !bar.label.inside)
    const positive = reserve.positive || outside.some(bar => bar.value >= 0)
    const negative = reserve.negative || outside.some(bar => bar.value < 0)
    if (positive === reserve.positive && negative === reserve.negative) break
    reserve.positive = positive
    reserve.negative = negative
    model = build(reserve)
  }
  return model
}

const distanceToRect = (rect: BarRect, x: number, y: number): number =>
  Math.hypot(Math.max(rect.x - x, 0, x - (rect.x + rect.width)), Math.max(rect.y - y, 0, y - (rect.y + rect.height)))

/**
 * The bar the pointer means, given the category target under it and the pointer position inside that target
 * (both from 0 to 1). The targets of thin slots overlap, so the category whose center is nearest wins, and in
 * it the bar nearest to the pointer.
 */
export const getBarAt = (
  model: BarChartModel,
  categoryIndex: number,
  fractionX: number,
  fractionY: number,
): number | undefined => {
  const target = model.categories[categoryIndex]
  if (!target) return undefined
  const x = target.hit.x + fractionX * target.hit.width
  const y = target.hit.y + fractionY * target.hit.height
  const along = model.orientation === 'horizontal' ? y : x
  const category = model.categories.reduce(
    (nearest, candidate) =>
      Math.abs(candidate.center - along) < Math.abs(nearest.center - along) ? candidate : nearest,
    target,
  )
  let best: number | undefined
  let bestDistance = Infinity
  for (const index of category.bars) {
    const distance = distanceToRect(model.bars[index].rect, x, y)
    if (distance < bestDistance) {
      best = index
      bestDistance = distance
    }
  }
  return best
}

/** The row and the cell of a bar in the keyboard grid. */
export const getBarCell = (model: BarChartModel, barIndex: number): { row: number; cell: number } | undefined => {
  for (let row = 0; row < model.rows.length; row++) {
    const cell = model.rows[row].bars.indexOf(barIndex)
    if (cell >= 0) return { row, cell }
  }
  return undefined
}

/** The cell of row `toRow` whose category is nearest to the category of `cell` in row `fromRow`. */
export const getNearestBarCell = (model: BarChartModel, fromRow: number, cell: number, toRow: number): number => {
  const category = model.bars[model.rows[fromRow].bars[cell]].categoryIndex
  const distance = (index: number) => Math.abs(model.bars[index].categoryIndex - category)
  return model.rows[toRow].bars.reduce(
    (best, index, position, bars) => (distance(index) < distance(bars[best]) ? position : best),
    0,
  )
}
