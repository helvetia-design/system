import { area } from 'd3-shape'
import { toAreaCurveFactory } from '../common/chart.curves'
import {
  buildSeriesModel,
  hasValue,
  xNumber,
  type SeriesModel,
  type SeriesModelInput,
  type TimelinePathBuilder,
} from '../common/chart.series-model'
import type { ChartDataItem, ChartSeries } from '../common/chart.interfaces'

export interface AreaModel extends SeriesModel {
  /** The y position the areas grow from: the zero line, clamped to the plot. */
  baseline: number
  /** One closed area path per series, indexed like `results`. */
  paths: { area: string }[]
}

export type AreaChartModelInput = SeriesModelInput

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** The y of the zero line, or the nearer plot edge when zero lies outside the domain. */
const getBaseline = (y: (value: number) => number, height: number): number => clamp(y(0), 0, height)

/** The area chart draws no range band, so `min` and `max` do not reach the model, the texts or the y domain. */
const withoutRanges = (results: ChartSeries[]): ChartSeries[] =>
  results.map(result => ({
    ...result,
    series: result.series.map(({ min: _min, max: _max, ...item }) => item),
  }))

const timelineArea: TimelinePathBuilder = (series, { toX, y, height }) => {
  const baseline = getBaseline(y, height)
  return (
    area<ChartDataItem>()
      .defined(hasValue)
      .x(item => toX(xNumber(item.name)))
      .y0(baseline)
      .y1(item => y(item.value as number))(series) ?? ''
  )
}

/** Builds the series model and adds one area per series from the zero line to its values. Pure: no DOM access. */
export const buildAreaChartModel = (input: AreaChartModelInput): AreaModel => {
  const model = buildSeriesModel({ ...input, results: withoutRanges(input.results) }, timelineArea)
  const { xPosition, yScale, plotHeight } = model
  const baseline = getBaseline(yScale, plotHeight)
  const generator = area<ChartDataItem>()
    .defined(hasValue)
    .x(item => xPosition(item.name))
    .y0(baseline)
    .y1(item => yScale(item.value as number))
    .curve(toAreaCurveFactory(input.curve, input.log))
  return { ...model, baseline, paths: model.results.map(result => ({ area: generator(result.series) ?? '' })) }
}
