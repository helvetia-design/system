import { TICK_MARK } from './chart-axis'
import { createYLabelFormatter, trimLabel, type TryFormat } from './chart.format'
import type { ChartYFormatter } from './chart.interfaces'
import { CHART_TICK_GAP, type ChartMargin } from './chart.layout'
import { buildYScale } from './chart.scales'
import {
  getTickCount,
  getTickStep,
  getTickValues,
  getYAxisWidth,
  type TextMeasurer,
  type XTickLayout,
} from './chart.ticks'

/** True when the two model inputs hold the same values key by key. */
export const sameInput = <T extends object>(a: T | undefined, b: T): boolean => {
  if (!a) return false
  const keys = Object.keys(b) as (keyof T)[]
  return keys.length === Object.keys(a).length && keys.every(key => a[key] === b[key])
}

export interface ValueAxisInput {
  domain: [number, number]
  /** Axis length before the tick labels are measured. It sets the tick count. */
  roughLength: number
  /** `vertical` runs bottom to top with labels on the left, `horizontal` runs left to right. */
  orientation?: 'vertical' | 'horizontal'
  round: boolean
  /** Without it the axis has no ticks and takes no space. */
  show: boolean
  ticks?: number[]
  locale: string
  formatting?: ChartYFormatter
  /** Name of the formatting prop, for the warning when it throws. */
  formattingName: string
  tryFormat: TryFormat
  trim: boolean
  maxLength: number
  measure: TextMeasurer
}

export interface ValueAxis {
  tickCount: number
  tickValues: number[]
  labels: string[]
  /** Width of the tick label column of a vertical axis, including the tick mark. 0 when hidden or horizontal. */
  width: number
  /** The scale for the final axis length, with the same rounding and tick count as the labels. */
  scale: (length: number) => ReturnType<typeof buildYScale>
}

/** Builds the ticks, labels and scale factory of a numeric value axis. Pure: no DOM access. */
export const buildValueAxis = (input: ValueAxisInput): ValueAxis => {
  const horizontal = input.orientation === 'horizontal'
  const tickCount = getTickCount(horizontal ? 'x' : 'y', input.roughLength)
  const scale = (length: number) => {
    const built = buildYScale(input.domain, length, input.round, tickCount)
    return horizontal ? built.range([0, length]) : built
  }
  const tickValues = input.show ? getTickValues(scale(input.roughLength), input.ticks, tickCount) : []
  const baseFormat = createYLabelFormatter({ locale: input.locale, step: getTickStep(tickValues) })
  const custom = input.formatting
  const format = custom
    ? (value: number) => input.tryFormat(input.formattingName, custom, value) ?? baseFormat(value)
    : baseFormat
  const labels = tickValues.map(value => {
    const text = format(value)
    return input.trim ? trimLabel(text, input.maxLength) : text
  })
  return {
    tickCount,
    tickValues,
    labels,
    width: input.show && !horizontal ? getYAxisWidth(labels, input.measure) + TICK_MARK : 0,
    scale,
  }
}

const AXIS_INPUT_KEYS = [
  'xAxis',
  'yAxis',
  'xAxisLabel',
  'yAxisLabel',
  'roundDomains',
  'trimXAxisTicks',
  'trimYAxisTicks',
  'maxXAxisTickLength',
  'maxYAxisTickLength',
  'rotateXAxisTicks',
  'wrapTicks',
  'xAxisTickFormatting',
  'yAxisTickFormatting',
] as const

export type ChartAxisInputKey = (typeof AXIS_INPUT_KEYS)[number]

/** The axis props every cartesian chart passes to its model, read from the component. */
export const pickAxisInput = <T extends Partial<Record<ChartAxisInputKey, unknown>>>(
  source: T,
): Pick<T, ChartAxisInputKey> =>
  Object.fromEntries(AXIS_INPUT_KEYS.map(key => [key, source[key]])) as Pick<T, ChartAxisInputKey>

/** The text metrics every cartesian chart passes to its model. */
export const pickTextMetrics = (metrics: {
  tickFontSize: number
  axisLabelFontSize: number
  measureText: TextMeasurer
}) => ({
  tickFontSize: metrics.tickFontSize,
  axisLabelFontSize: metrics.axisLabelFontSize,
  measureText: metrics.measureText,
})

export interface AxisTextSizes {
  lineHeight: number
  labelFontSize: number
  /** Height of the x axis label row, 0 without a label. */
  xLabelHeight: number
  /** Width of the y axis label column, 0 without a label. */
  yLabelWidth: number
}

/** The line height of the tick labels and the room the axis labels take, from the font sizes. */
export const getAxisTextSizes = (input: {
  tickFontSize: number
  axisLabelFontSize?: number
  xAxis: boolean
  yAxis: boolean
  xAxisLabel?: string
  yAxisLabel?: string
}): AxisTextSizes => {
  const labelFontSize = input.axisLabelFontSize ?? input.tickFontSize
  return {
    lineHeight: input.tickFontSize * 1.2,
    labelFontSize,
    xLabelHeight: input.xAxis && input.xAxisLabel ? labelFontSize * 1.5 : 0,
    yLabelWidth: input.yAxis && input.yAxisLabel ? labelFontSize * 1.5 : 0,
  }
}

/** Plot height before the x tick labels are laid out. It sets the tick count of a vertical value axis. */
export const getRoughPlotHeight = (input: {
  height: number
  margin: ChartMargin
  /** Room below the x tick labels: the x axis label and the timeline. */
  below: number
  xAxis: boolean
  fontSize: number
}): number =>
  Math.max(
    0,
    input.height -
      input.margin.top -
      input.margin.bottom -
      input.below -
      (input.xAxis ? input.fontSize * 2 + TICK_MARK : 0),
  )

/** Height of the x tick labels below the plot, with the tick mark and the gap `XAxis` draws. 0 without an x axis. */
export const getXTickHeight = (
  layout: XTickLayout,
  input: { show: boolean; fontSize: number; lineHeight: number; measure: TextMeasurer },
): number => {
  if (!input.show) return 0
  const labels = layout.angle
    ? Math.max(0, ...layout.labels.map(input.measure)) * Math.sin(Math.PI / 6) + input.fontSize
    : Math.max(...layout.lines.map(lines => lines.length), 1) * input.lineHeight
  return TICK_MARK + CHART_TICK_GAP + labels
}

/** Where the axis labels sit: the x label below the x tick labels, the y label left of the y tick labels. */
export const getAxisLabelOffsets = (input: {
  plotHeight: number
  xTickHeight: number
  yAxisWidth: number
  sizes: AxisTextSizes
}): { xLabelY: number; yLabelX: number } => ({
  xLabelY: input.plotHeight + input.xTickHeight + input.sizes.labelFontSize * 0.25,
  yLabelX: -(input.yAxisWidth + input.sizes.yLabelWidth - input.sizes.labelFontSize * 0.25),
})
