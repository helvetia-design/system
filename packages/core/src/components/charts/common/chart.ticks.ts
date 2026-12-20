import { trimLabel } from './chart.format'

export type TextMeasurer = (text: string) => number

const X_TICK_SPACING = 80
const Y_TICK_SPACING = 40
const Y_AXIS_PADDING = 8
const X_LABEL_GAP = 8
const ROTATED_ANGLE = -90

/** Rotation of the x tick labels: flat, or upright and read from bottom to top. */
export type ChartTickAngle = 0 | -90

interface TickScale<T> {
  domain(): T[]
  ticks?(count?: number): T[]
}

export interface XTickLayoutOptions {
  spacing: number
  rotate: boolean
  wrap: boolean
  trim: boolean
  maxLength: number
  measure: TextMeasurer
}

export interface XTickLayout {
  labels: string[]
  lines: string[][]
  angle: ChartTickAngle
}

export const getTickCount = (axis: 'x' | 'y', plotSize: number): number =>
  Math.max(2, Math.floor(plotSize / (axis === 'x' ? X_TICK_SPACING : Y_TICK_SPACING)))

const decimalsOf = (value: number): number => {
  const [, fraction = ''] = String(Math.abs(value)).split('.')
  return Number.isInteger(value) ? 0 : Math.min(20, fraction.length)
}

/** The step the number formatter derives its digits from: the smallest gap, refined to the finest decimal of any tick. */
export const getTickStep = (ticks: number[]): number => {
  let gap = Infinity
  for (let index = 1; index < ticks.length; index++) {
    const diff = Math.abs(ticks[index] - ticks[index - 1])
    if (diff > 0 && diff < gap) gap = diff
  }
  if (gap === Infinity) return 1
  const decimals = Math.max(0, ...ticks.map(decimalsOf))
  const gapDigits = gap < 1 ? Math.max(0, -Math.floor(Math.log10(gap))) : 0
  return decimals > gapDigits ? 10 ** -decimals : gap
}

export const getTickValues = <T>(scale: TickScale<T>, explicitTicks: T[] | undefined, count: number): T[] => {
  if (explicitTicks) return explicitTicks
  if (typeof scale.ticks === 'function') return scale.ticks(count)
  const domain = scale.domain()
  const step = Math.max(1, Math.ceil(domain.length / count))
  return domain.filter((_, index) => index % step === 0)
}

const wrapLabel = (label: string): string[] => {
  const words = label.split(' ')
  if (words.length < 2) return [label]
  let best = 1
  let bestDiff = Infinity
  for (let split = 1; split < words.length; split++) {
    const diff = Math.abs(words.slice(0, split).join(' ').length - words.slice(split).join(' ').length)
    if (diff < bestDiff) {
      best = split
      bestDiff = diff
    }
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')]
}

export const layoutXTicks = (rawLabels: string[], options: XTickLayoutOptions): XTickLayout => {
  const labels = options.trim ? rawLabels.map(label => trimLabel(label, options.maxLength)) : rawLabels
  const widest = Math.max(0, ...labels.map(options.measure))
  const overlaps = widest + X_LABEL_GAP > options.spacing

  if (overlaps && options.wrap) {
    return { labels, lines: labels.map(wrapLabel), angle: 0 }
  }
  return {
    labels,
    lines: labels.map(label => [label]),
    angle: overlaps && options.rotate ? ROTATED_ANGLE : 0,
  }
}

export const getYAxisWidth = (labels: string[], measure: TextMeasurer): number =>
  Math.max(0, ...labels.map(measure)) + Y_AXIS_PADDING

/** Shortens an axis label to 90% of the available length. `ratio` is the label font size over the size `measure` was built for. */
export const fitAxisLabel = (
  text: string | undefined,
  available: number,
  measure: TextMeasurer,
  ratio = 1,
): string | undefined => {
  if (!text) return text
  const width = measure(text) * ratio
  const fit = available * 0.9
  if (width <= fit || fit <= 0) return text
  return trimLabel(text, Math.max(2, Math.floor((text.length * fit) / width)))
}
