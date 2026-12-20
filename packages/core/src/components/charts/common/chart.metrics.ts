import { Build } from '@stencil/core'
import { CHART_DEFAULT_COLORS } from './chart.colors'
import { resolveColor, resolvePx } from './chart.css'
import { createTextMeasurer } from './chart.measure'
import type { TextMeasurer } from './chart.ticks'

// ds-token-check: intentional — fallbacks for the server, where a custom property does not resolve
const TICK_FONT_FALLBACK = 12
const AXIS_LABEL_FONT_FALLBACK = 16
const SWATCH_WIDTH_FALLBACK = 24
const SWATCH_HEIGHT_FALLBACK = 16
const TOOLTIP_OFFSET_FALLBACK = 8

export interface ChartMetrics {
  tickFontSize: number
  axisLabelFontSize: number
  measureText: TextMeasurer
  /** Font sizes and family the measurer was built for. Clear it to force a new measurer, for example after a font loads. */
  measurerKey: string
  swatchWidth: number
  swatchHeight: number
  tooltipOffset: number
  /** The palette as computed colors, which a color scale can interpolate. */
  palette: readonly string[]
}

export const DEFAULT_CHART_METRICS: ChartMetrics = {
  tickFontSize: TICK_FONT_FALLBACK,
  axisLabelFontSize: AXIS_LABEL_FONT_FALLBACK,
  measureText: text => text.length * TICK_FONT_FALLBACK * 0.6,
  measurerKey: '',
  swatchWidth: SWATCH_WIDTH_FALLBACK,
  swatchHeight: SWATCH_HEIGHT_FALLBACK,
  tooltipOffset: TOOLTIP_OFFSET_FALLBACK,
  palette: CHART_DEFAULT_COLORS,
}

/** The palette as references to the private color variables of the chart `name`, for example `line-chart`. */
export const getChartPalette = (name: string): string[] =>
  Array.from({ length: CHART_DEFAULT_COLORS.length }, (_, index) => `var(--_${name}-color-${index + 1})`)

/**
 * Reads the CSS metrics a chart model needs from the private variables of the chart `name`.
 * Probing forces a layout, so call it on load, resize and font load, never per render.
 * `changed` is true when a value the layout depends on differs from `previous`.
 */
export const readChartMetrics = (
  el: HTMLElement,
  name: string,
  previous: ChartMetrics = DEFAULT_CHART_METRICS,
): { metrics: ChartMetrics; changed: boolean } => {
  const prefix = `--_${name}`
  const tickFontSize = resolvePx(el, `${prefix}-tick-font-size`, TICK_FONT_FALLBACK)
  const axisLabelFontSize = resolvePx(el, `${prefix}-axis-label-font-size`, AXIS_LABEL_FONT_FALLBACK)
  const family = Build.isBrowser ? getComputedStyle(el).fontFamily || 'sans-serif' : 'sans-serif'
  const measurerKey = `${tickFontSize}|${axisLabelFontSize}|${family}`
  const sameMeasurer = measurerKey === previous.measurerKey

  const swatchWidth = resolvePx(el, `${prefix}-swatch-width`, SWATCH_WIDTH_FALLBACK)
  const swatchHeight = resolvePx(el, `${prefix}-swatch-height`, SWATCH_HEIGHT_FALLBACK)
  const sameSwatch = swatchWidth === previous.swatchWidth && swatchHeight === previous.swatchHeight

  const palette = getChartPalette(name).map((color, index) => {
    const resolved = resolveColor(el, color)
    return resolved.startsWith('var(') ? CHART_DEFAULT_COLORS[index] : resolved
  })
  const samePalette = palette.every((color, index) => color === previous.palette[index])

  return {
    metrics: {
      tickFontSize: sameMeasurer ? previous.tickFontSize : tickFontSize,
      axisLabelFontSize: sameMeasurer ? previous.axisLabelFontSize : axisLabelFontSize,
      measureText: sameMeasurer ? previous.measureText : createTextMeasurer(tickFontSize, family),
      measurerKey,
      swatchWidth,
      swatchHeight,
      tooltipOffset: resolvePx(el, `${prefix}-tooltip-offset`, TOOLTIP_OFFSET_FALLBACK),
      palette: samePalette ? previous.palette : palette,
    },
    changed: !sameMeasurer || !sameSwatch || !samePalette,
  }
}

/** Size of the plot element as `[width, height]`, or `undefined` while it has no width. A fixed height wins over the measured one. */
export const measurePlot = (
  plotEl: Element | undefined,
  fixedHeight: number | undefined,
  fallbackHeight: number,
): [number, number] | undefined => {
  if (!plotEl) return undefined
  const rect = plotEl.getBoundingClientRect()
  const width = Math.round(rect.width)
  if (width <= 0) return undefined
  return [width, fixedHeight ?? (Math.round(rect.height) || fallbackHeight)]
}

/** The measured plot size when it differs from `current`, else `undefined`. */
export const nextPlotSize = (
  plotEl: Element | undefined,
  view: [number, number] | undefined,
  current: [number, number] | undefined,
  defaultView: [number, number],
): [number, number] | undefined => {
  const size = measurePlot(plotEl, view?.[1], defaultView[1])
  if (!size || (current?.[0] === size[0] && current?.[1] === size[1])) return undefined
  return size
}

/** The size to draw at: the fixed view with the measured width, else the measured size, else the default. */
export const resolveChartSize = (
  view: [number, number] | undefined,
  measured: [number, number] | undefined,
  defaultView: [number, number],
): [number, number] => {
  if (view) return [measured?.[0] ?? view[0], view[1]]
  return measured ?? defaultView
}
