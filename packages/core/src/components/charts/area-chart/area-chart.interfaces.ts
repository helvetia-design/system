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

export const AREA_CHART_CURVES = CHART_CURVES
export const AREA_CHART_SCALE_TYPES = CHART_SCALE_TYPES
export const AREA_CHART_SCHEME_TYPES = CHART_SCHEME_TYPES
export const AREA_CHART_LEGEND_POSITIONS = CHART_LEGEND_POSITIONS
export const AREA_CHART_MARKERS = ['hover', 'none'] as const

export type AreaChartCurve = ChartCurve
export type AreaChartScaleType = ChartScaleType
export type AreaChartSchemeType = ChartSchemeType
export type AreaChartLegendPosition = ChartLegendPosition
export type AreaChartMarkers = (typeof AREA_CHART_MARKERS)[number]
export type AreaChartXValue = ChartXValue
export type AreaChartDataItem = ChartDataItem
export type AreaChartSeries = ChartSeries
export type AreaChartColorScheme = ChartColorScheme
export type AreaChartCustomColor = ChartCustomColor
export type AreaChartActiveEntry = ChartActiveEntry
export type AreaChartReferenceLine = ChartReferenceLine
export type AreaChartSelectDetail = ChartSelectDetail
export type AreaChartActivateDetail = ChartActivateDetail
export type AreaChartPointTooltipContext = ChartPointTooltipContext
export type AreaChartSeriesTooltipContext = ChartSeriesTooltipContext
