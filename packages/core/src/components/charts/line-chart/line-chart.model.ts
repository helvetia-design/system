import { area, line } from 'd3-shape'
import { toAreaCurveFactory, toCurveFactory } from '../common/chart.curves'
import {
  buildSeriesModel,
  hasRange,
  hasValue,
  xNumber,
  type SeriesModel,
  type SeriesModelInput,
  type TimelinePathBuilder,
} from '../common/chart.series-model'
import type { ChartDataItem } from '../common/chart.interfaces'

export interface Model extends SeriesModel {
  /** Line, range and highlight paths, indexed like `results`. */
  paths: { line: string; range?: string; highlight: string }[]
}

export type LineChartModelInput = SeriesModelInput

const timelineLine: TimelinePathBuilder = (series, { toX, y }) =>
  line<ChartDataItem>()
    .defined(hasValue)
    .x(item => toX(xNumber(item.name)))
    .y(item => y(item.value as number))(series) ?? ''

/** Builds the series model and adds the line, range and highlight paths. Pure: no DOM access. */
export const buildLineChartModel = (input: LineChartModelInput): Model => {
  const model = buildSeriesModel(input, timelineLine)
  const { xPosition, yScale, plotHeight } = model
  const pathGenerator = line<ChartDataItem>()
    .defined(hasValue)
    .x(item => xPosition(item.name))
    .y(item => yScale(item.value as number))
    .curve(toCurveFactory(input.curve, input.log))
  const areaGenerator = area<ChartDataItem>()
    .defined(hasRange)
    .x(item => xPosition(item.name))
    .y0(item => yScale(item.min as number))
    .y1(item => yScale(item.max as number))
    .curve(toAreaCurveFactory(input.curve))
  const highlightGenerator = area<ChartDataItem>()
    .defined(hasValue)
    .x(item => xPosition(item.name))
    .y0(plotHeight)
    .y1(item => yScale(item.value as number))
    .curve(toAreaCurveFactory(input.curve))
  const paths = model.results.map(result => ({
    line: pathGenerator(result.series) ?? '',
    range: result.series.some(hasRange) ? (areaGenerator(result.series) ?? '') : undefined,
    highlight: highlightGenerator(result.series) ?? '',
  }))
  return { ...model, paths }
}
