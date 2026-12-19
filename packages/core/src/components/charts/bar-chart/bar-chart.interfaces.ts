import {
  CHART_LEGEND_POSITIONS,
  type ChartActivateDetail,
  type ChartActiveEntry,
  type ChartBarItem,
  type ChartBarSeries,
  type ChartColorScheme,
  type ChartCustomColor,
  type ChartLegendPosition,
} from '../common/chart.interfaces'

export const BAR_CHART_ORIENTATIONS = ['vertical', 'horizontal'] as const
export const BAR_CHART_VARIANTS = ['grouped', 'stacked'] as const
export const BAR_CHART_LEGEND_POSITIONS = CHART_LEGEND_POSITIONS

export type BarChartOrientation = (typeof BAR_CHART_ORIENTATIONS)[number]
export type BarChartVariant = (typeof BAR_CHART_VARIANTS)[number]
export type BarChartLegendPosition = ChartLegendPosition
export type BarChartItem = ChartBarItem
export type BarChartSeries = ChartBarSeries
export type BarChartColorScheme = ChartColorScheme
export type BarChartCustomColor = ChartCustomColor
export type BarChartActiveEntry = ChartActiveEntry
export type BarChartActivateDetail = ChartActivateDetail

export type BarChartSelectDetail =
  | {
      source: 'bar'
      /** The category of the bar. */
      name: string
      value: number
      /** The series of the bar, only with series data. */
      series?: string
    }
  | {
      source: 'legend'
      /** The series of the legend entry. */
      name: string
    }

export interface BarChartTooltipContext {
  /** The category of the bar. */
  name: string
  /** The series of the bar, only with series data. */
  series?: string
  value: number
  formattedValue: string
  color: string
}

/** Formats a tick: a category name on the category axis, a number on the value axis. */
export type BarChartTickFormatter = (value: string | number) => string
