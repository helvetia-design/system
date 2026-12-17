import { scaleLinear, scaleQuantile } from 'd3-scale'
import type { ChartColorScheme, ChartCustomColor } from './chart.interfaces'
import { numberExtent } from './chart.scales'

export const CHART_MARKERS = ['circle', 'square', 'triangle', 'diamond'] as const
export type ChartMarker = (typeof CHART_MARKERS)[number]

export const CHART_PALETTE_SIZE = 8

/** Built-in categorical colors, used when the `--ds-chart-color-*` tokens are missing. Kept in sync with the SCSS fallbacks. */
export const CHART_DEFAULT_COLORS = [
  '#000d6e',
  '#d9304c',
  '#1b5951',
  '#6c2273',
  '#b24a00',
  '#99172d',
  '#9f52cc',
  '#ff596f',
] as const

/** Color families of the Helvetia chart guideline. The light colors stay below 3:1 against a white surface. */
export const CHART_SCHEME_NAMES = ['green', 'purple', 'yellow', 'red'] as const
export type ChartSchemeName = (typeof CHART_SCHEME_NAMES)[number]

export const CHART_SCHEME_PRESETS: Record<ChartSchemeName, ChartColorScheme> = {
  green: { domain: ['#1b5951', '#94e3d4', '#00b28f', '#21d9ac'] },
  purple: { domain: ['#6c2273', '#b8b2ff', '#9f52cc', '#be82fa'] },
  yellow: { domain: ['#fa9319', '#fae052', '#b24a00', '#ffbe19'] },
  red: { domain: ['#99172d', '#ffaca6', '#d9304c', '#ff596f'] },
}

export const isSchemeName = (value: unknown): value is ChartSchemeName =>
  CHART_SCHEME_NAMES.includes(value as ChartSchemeName)

export interface ChartSeriesStyle {
  marker: ChartMarker
  markerFilled: boolean
  /** 0 solid, 1 dashed, 2 dotted, 3 dash-dot. */
  dash: number
}

export interface ChartSeriesColorOptions {
  palette: readonly string[]
  scheme?: ChartColorScheme
  customColors?: ChartCustomColor[] | ((name: string) => string)
}

export const getSeriesStyle = (index: number, paletteSize: number = CHART_PALETTE_SIZE): ChartSeriesStyle => {
  const inCycle = index % paletteSize
  return {
    marker: CHART_MARKERS[index % CHART_MARKERS.length],
    markerFilled: inCycle < CHART_MARKERS.length,
    dash: Math.floor(index / paletteSize) % 4,
  }
}

export const getDashArray = (dash: number, lineWidth: number): string | undefined => {
  switch (dash) {
    case 1:
      return `${4 * lineWidth} ${2 * lineWidth}`
    case 2:
      return `${lineWidth} ${2 * lineWidth}`
    case 3:
      return `${4 * lineWidth} ${2 * lineWidth} ${lineWidth} ${2 * lineWidth}`
    default:
      return undefined
  }
}

export const getCustomColor = (
  name: string,
  customColors: ChartSeriesColorOptions['customColors'],
): string | undefined => {
  if (typeof customColors === 'function') return customColors(name) || undefined
  return customColors?.find(entry => entry.name === name)?.value
}

export const getSeriesColor = (name: string, index: number, options: ChartSeriesColorOptions): string => {
  const { customColors, scheme, palette } = options
  const custom = getCustomColor(name, customColors)
  if (custom) return custom
  if (scheme?.domain?.length) return scheme.domain[index % scheme.domain.length]
  return palette[index % palette.length]
}

export const createColorScale = (
  schemeType: 'linear' | 'quantile',
  domain: (string | number)[],
  colors: readonly string[],
): ((value: string | number) => string) => {
  if (colors.length < 2) return () => colors[0] ?? ''
  if (schemeType === 'linear') {
    const numbers = domain.map(Number)
    const [min, max] = numberExtent(numbers) ?? [0, 0]
    const step = (max - min) / (colors.length - 1)
    const scale = scaleLinear<string>()
      .domain(colors.map((_, i) => min + i * step))
      .range([...colors])
    return value => scale(Number(value))
  }
  const scale = scaleQuantile<string>()
    .domain(domain.map(Number))
    .range([...colors])
  return value => scale(Number(value))
}

export interface ChartColorStop {
  value: number
  color: string
}

/** Gradient stops of a value scheme: one per color for `linear`, hard edges at the quantile thresholds for `quantile`. */
export const getValueColorStops = (
  schemeType: 'linear' | 'quantile',
  values: number[],
  colors: readonly string[],
): ChartColorStop[] => {
  const [min, max] = numberExtent(values) ?? [0, 0]
  if (schemeType === 'linear') {
    const step = colors.length > 1 ? (max - min) / (colors.length - 1) : 0
    return colors.map((color, index) => ({ value: min + index * step, color }))
  }
  const thresholds = scaleQuantile<string>()
    .domain(values)
    .range([...colors])
    .quantiles()
  const edges = [min, ...thresholds, max]
  return colors.flatMap((color, index) => [
    { value: edges[index], color },
    { value: edges[index + 1], color },
  ])
}
