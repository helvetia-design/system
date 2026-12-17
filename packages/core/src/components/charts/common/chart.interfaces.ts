export const CHART_CURVES = [
  'linear',
  'basis',
  'bump-x',
  'bundle',
  'cardinal',
  'catmull-rom',
  'monotone-x',
  'natural',
  'step',
  'step-after',
  'step-before',
] as const

export const CHART_SCALE_TYPES = ['auto', 'time', 'linear', 'ordinal'] as const
export const CHART_SCHEME_TYPES = ['ordinal', 'linear', 'quantile'] as const
export const CHART_LEGEND_POSITIONS = ['right', 'below'] as const

export type ChartCurve = (typeof CHART_CURVES)[number]
export type ChartScaleType = (typeof CHART_SCALE_TYPES)[number]
export type ChartSchemeType = (typeof CHART_SCHEME_TYPES)[number]
export type ChartLegendPosition = (typeof CHART_LEGEND_POSITIONS)[number]

export type ChartXValue = string | number | Date

export interface ChartDataItem {
  name: ChartXValue
  value: number | null
  min?: number
  max?: number
}

export interface ChartBarItem {
  name: string
  value: number
}

export interface ChartBarSeries {
  name: string
  series: ChartBarItem[]
}

export interface ChartSeries {
  name: string
  series: ChartDataItem[]
}

export interface ChartColorScheme {
  domain: string[]
}

export interface ChartCustomColor {
  name: string
  value: string
}

export interface ChartActiveEntry {
  name: string
  value?: number
  series?: string
}

export interface ChartReferenceLine {
  name: string
  value: number
}

export type ChartSelectDetail =
  | {
      source: 'point'
      series: string
      /** The x value as the consumer passed it. */
      name: ChartXValue
      /** The parsed date, only with a time x scale. */
      date?: Date
      value: number
    }
  | { source: 'legend'; series: string }

export interface ChartActivateDetail {
  value: ChartActiveEntry
  entries: ChartActiveEntry[]
}

export interface ChartPointTooltipContext {
  series: string
  /** The x value as the consumer passed it. */
  name: ChartXValue
  /** The parsed date, only with a time x scale. */
  date?: Date
  value: number
  min?: number
  max?: number
  formattedName: string
  formattedValue: string
  color: string
}

export interface ChartSeriesTooltipContext {
  /** The x value as the consumer passed it. */
  name: ChartXValue
  /** The parsed date, only with a time x scale. */
  date?: Date
  formattedName: string
  items: ChartPointTooltipContext[]
}

export type ChartXFormatter = (value: ChartXValue) => string
export type ChartYFormatter = (value: number) => string
export type ChartPointTooltipFormatter = (context: ChartPointTooltipContext) => string
export type ChartSeriesTooltipFormatter = (context: ChartSeriesTooltipContext) => string
