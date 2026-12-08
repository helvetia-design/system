import { scaleLinear, scaleOrdinal, scaleQuantile } from 'd3-scale'
import type { ChartColorScheme, ChartCustomColor, ChartSchemeType } from './chart.interfaces'
import { numberExtent } from './chart.scales'

export const CHART_MARKERS = ['circle', 'square', 'triangle', 'diamond'] as const
export type ChartMarker = (typeof CHART_MARKERS)[number]

export const CHART_PALETTE_SIZE = 8

export const CHART_COLOR_SCHEMES = ['red', 'green', 'purple', 'tangerine'] as const
export type ChartColorSchemeName = (typeof CHART_COLOR_SCHEMES)[number]

export const isChartColorSchemeName = (value: unknown): value is ChartColorSchemeName =>
  typeof value === 'string' && (CHART_COLOR_SCHEMES as readonly string[]).includes(value)

/** Five family tokens plus the primary accent as sixth color. `varPrefix` is the local custom property prefix, such as `--_line-chart-`. */
export const getNamedSchemePalette = (name: ChartColorSchemeName, varPrefix: string): string[] => [
  ...Array.from({ length: 5 }, (_, i) => `var(${varPrefix}scheme-${name}-color-${i + 1})`),
  `var(${varPrefix}color-1)`,
]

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

export interface ChartSeriesStyle {
  /** 1-based index into the categorical palette. */
  colorIndex: number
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
    colorIndex: inCycle + 1,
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
  schemeType: ChartSchemeType,
  domain: (string | number)[],
  colors: readonly string[],
): ((value: string | number) => string) => {
  if (schemeType === 'linear') {
    const numbers = domain.map(Number)
    const [min, max] = numberExtent(numbers) ?? [0, 0]
    const step = colors.length > 1 ? (max - min) / (colors.length - 1) : 0
    const scale = scaleLinear<string>()
      .domain(colors.map((_, i) => min + i * step))
      .range([...colors])
    return value => scale(Number(value))
  }
  if (schemeType === 'quantile') {
    const scale = scaleQuantile<string>()
      .domain(domain.map(Number))
      .range([...colors])
    return value => scale(Number(value))
  }
  const scale = scaleOrdinal<string | number, string>()
    .domain(domain)
    .range([...colors])
  return value => scale(value)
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
