export interface ChartMargin {
  top: number
  right: number
  bottom: number
  left: number
}

export interface ChartLayoutInput {
  width: number
  height: number
  margin: ChartMargin
  /** Width of the y tick labels plus their padding, 0 without a y axis. */
  yAxisWidth: number
  /** Height of the y axis label column (its font height), 0 without a label. */
  yLabelWidth: number
  /** Height of the x tick labels plus their padding, 0 without an x axis. */
  xAxisHeight: number
  /** Height of the x axis label row, 0 without a label. */
  xLabelHeight: number
  /** Height of the timeline including its padding, 0 without a timeline. */
  timelineBlock: number
}

export interface ChartLayout {
  plotLeft: number
  plotTop: number
  plotWidth: number
  plotHeight: number
  /** Top of the timeline relative to the plot origin. */
  timelineTop: number
}

export const TIMELINE_PADDING = 10
// ds-token-check: intentional — SVG plot geometry in user units, the same in every brand
export const DEFAULT_VIEW: [number, number] = [600, 400]
export const CHART_MARGIN: ChartMargin = { top: 10, right: 20, bottom: 10, left: 20 }
export const CHART_TICK_GAP = 4
/** Below this width a series chart drops its left margin and thins x ticks before it rotates them. */
export const CHART_NARROW_WIDTH = 360

export const getChartMargin = (width: number): ChartMargin =>
  width < CHART_NARROW_WIDTH ? { ...CHART_MARGIN, left: CHART_TICK_GAP } : CHART_MARGIN

export const computeLayout = (input: ChartLayoutInput): ChartLayout => {
  const { width, height, margin } = input
  const plotLeft = margin.left + input.yLabelWidth + input.yAxisWidth
  const plotTop = margin.top
  const plotWidth = Math.max(0, width - plotLeft - margin.right)
  const bottomReserve = input.xAxisHeight + input.xLabelHeight + input.timelineBlock
  const plotHeight = Math.max(0, height - plotTop - margin.bottom - bottomReserve)
  return {
    plotLeft,
    plotTop,
    plotWidth,
    plotHeight,
    timelineTop: plotHeight + input.xAxisHeight + input.xLabelHeight + (input.timelineBlock ? TIMELINE_PADDING : 0),
  }
}
