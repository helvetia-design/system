import { scaleBand, scaleLinear, scalePoint, scaleTime } from 'd3-scale'
import { getTickCount } from './chart.ticks'
import type { ChartDataItem, ChartScaleType, ChartSeries, ChartXValue } from './chart.interfaces'

export interface ChartYDomainOptions {
  autoScale: boolean
  yScaleMin?: number
  yScaleMax?: number
  /** Extra values the domain must cover, such as reference line values. */
  include?: number[]
}

type ResolvedScaleType = Exclude<ChartScaleType, 'auto'>

export const getScaleType = (values: ChartXValue[]): ResolvedScaleType => {
  if (values.length === 0) return 'ordinal'
  if (values.every(value => value instanceof Date)) return 'time'
  if (values.every(value => typeof value === 'number')) return 'linear'
  return 'ordinal'
}

export const numberExtent = (values: number[]): [number, number] | undefined => {
  if (values.length === 0) return undefined
  let min = values[0]
  let max = values[0]
  for (const value of values) {
    if (value < min) min = value
    if (value > max) max = value
  }
  return [min, max]
}

export const resolveScaleType = (scaleType: ChartScaleType, values: ChartXValue[]): ResolvedScaleType =>
  scaleType === 'auto' ? getScaleType(values) : scaleType

export const sortSeriesByX = (items: ChartDataItem[], scaleType: ResolvedScaleType): ChartDataItem[] => {
  if (scaleType === 'ordinal') return items
  return [...items].sort((a, b) => Number(a.name) - Number(b.name))
}

export const getYDomain = (results: ChartSeries[], options: ChartYDomainOptions): [number, number] => {
  const values: number[] = []
  for (const result of results) {
    for (const item of result.series) {
      for (const value of [item.value, item.min, item.max]) {
        if (typeof value === 'number' && Number.isFinite(value)) values.push(value)
      }
    }
  }
  if (!options.autoScale) values.push(0)
  for (const value of options.include ?? []) {
    if (Number.isFinite(value)) values.push(value)
  }

  const extent = numberExtent(values)
  let min = extent?.[0] ?? 0
  let max = extent?.[1] ?? 0
  if (options.yScaleMin !== undefined) min = options.yScaleMin
  if (options.yScaleMax !== undefined) max = options.yScaleMax
  return [min, max]
}

export type ChartRoundDomains = boolean | 'y'

/** Maps the `roundDomains` prop, including its attribute strings, to the axes that round. */
export const resolveRoundDomains = (value: ChartRoundDomains | string | undefined): { x: boolean; y: boolean } => {
  if (value === true || value === '' || value === 'true') return { x: true, y: true }
  if (value === false || value === 'false') return { x: false, y: false }
  return { x: false, y: true }
}

export type ChartXScale =
  ReturnType<typeof scalePoint<string>> | ReturnType<typeof scaleLinear<number>> | ReturnType<typeof scaleTime<number>>

export interface ChartXDomainOptions {
  xScaleMin?: ChartXValue
  xScaleMax?: ChartXValue
  roundDomains?: boolean
}

export const getXValues = (results: ChartSeries[]): ChartXValue[] =>
  results.flatMap(result => result.series.map(item => item.name))

export const buildXScale = (
  scaleType: ResolvedScaleType,
  values: ChartXValue[],
  width: number,
  options: ChartXDomainOptions = {},
): ChartXScale => {
  if (scaleType === 'ordinal') {
    const names = [...new Set(values.map(String))]
    return scalePoint<string>().domain(names).range([0, width]).padding(0.1)
  }
  const numbers = values.map(Number)
  const extent = numberExtent(numbers)
  const min = options.xScaleMin !== undefined ? Number(options.xScaleMin) : (extent?.[0] ?? Infinity)
  const max = options.xScaleMax !== undefined ? Number(options.xScaleMax) : (extent?.[1] ?? -Infinity)
  const domain: [number, number] = numbers.length || options.xScaleMin !== undefined ? [min, max] : [0, 1]
  const scale = scaleType === 'time' ? scaleTime<number>().domain(domain) : scaleLinear<number>().domain(domain)
  scale.range([0, width])
  return options.roundDomains ? scale.nice(getTickCount('x', width)) : scale
}

export const buildYScale = (
  domain: [number, number],
  height: number,
  roundDomains: boolean,
  tickCount: number = getTickCount('y', height),
) => {
  const scale = scaleLinear().domain(domain).range([height, 0])
  return roundDomains ? scale.nice(tickCount) : scale
}

export interface ChartBandScale {
  /** Distance from one band start to the next. */
  step: number
  /** Thickness of one band. */
  band: number
  start: (index: number) => number
  center: (index: number) => number
}

/**
 * Places `count` bands on an axis of `size` with a fixed `gap` between them. Bands are addressed by index, so
 * categories with the same name keep their own band. A band wider than `maxBand` shrinks and stays centered in its slot.
 */
export const buildBandScale = (count: number, size: number, gap: number, maxBand = Infinity): ChartBandScale => {
  if (count <= 0 || size <= 0) return { step: 0, band: 0, start: () => 0, center: () => 0 }
  const step = (size + gap) / count
  const fits = step - gap >= 1
  const scale = scaleBand<number>()
    .domain(Array.from({ length: count }, (_, index) => index))
    .range([0, size])
    .paddingInner(fits ? gap / step : 0)
  const slot = scale.bandwidth()
  const band = Math.min(slot, maxBand)
  const inset = (slot - band) / 2
  return {
    step: scale.step(),
    band,
    start: index => (scale(index) ?? 0) + inset,
    center: index => (scale(index) ?? 0) + slot / 2,
  }
}
