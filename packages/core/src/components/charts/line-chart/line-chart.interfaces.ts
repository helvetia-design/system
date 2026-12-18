import {
  CHART_CURVES,
  CHART_LEGEND_POSITIONS,
  CHART_SCALE_TYPES,
  CHART_SCHEME_TYPES,
  type ChartActivateDetail,
  type ChartActiveEntry,
  type ChartColorScheme,
  type ChartCurve,
  type ChartCustomColor,
  type ChartDataItem,
  type ChartLegendPosition,
  type ChartPointTooltipContext,
  type ChartReferenceLine,
  type ChartScaleType,
  type ChartSchemeType,
  type ChartSelectDetail,
  type ChartSeries,
  type ChartSeriesTooltipContext,
  type ChartXValue,
} from '../common/chart.interfaces'

export const LINE_CHART_CURVES = CHART_CURVES
export const LINE_CHART_SCALE_TYPES = CHART_SCALE_TYPES
export const LINE_CHART_SCHEME_TYPES = CHART_SCHEME_TYPES
export const LINE_CHART_LEGEND_POSITIONS = CHART_LEGEND_POSITIONS
export const LINE_CHART_MARKERS = ['always', 'hover', 'none'] as const

export type LineChartCurve = ChartCurve
export type LineChartScaleType = ChartScaleType
export type LineChartSchemeType = ChartSchemeType
export type LineChartLegendPosition = ChartLegendPosition
export type LineChartMarkers = (typeof LINE_CHART_MARKERS)[number]
export type LineChartXValue = ChartXValue
export type LineChartDataItem = ChartDataItem
export type LineChartSeries = ChartSeries
export type LineChartColorScheme = ChartColorScheme
export type LineChartCustomColor = ChartCustomColor
export type LineChartActiveEntry = ChartActiveEntry
export type LineChartReferenceLine = ChartReferenceLine
export type LineChartSelectDetail = ChartSelectDetail
export type LineChartActivateDetail = ChartActivateDetail
export type LineChartPointTooltipContext = ChartPointTooltipContext
export type LineChartSeriesTooltipContext = ChartSeriesTooltipContext
