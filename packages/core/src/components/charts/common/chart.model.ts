import { TICK_MARK } from './chart-axis'
import { createYLabelFormatter, trimLabel, type TryFormat } from './chart.format'
import type { ChartYFormatter } from './chart.interfaces'
import { buildYScale } from './chart.scales'
import { getTickCount, getTickStep, getTickValues, getYAxisWidth, type TextMeasurer } from './chart.ticks'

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
