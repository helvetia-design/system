import { h, type FunctionalComponent } from '@stencil/core'
import { AxisLines, XAxis, YAxis, type XAxisTick, type YAxisTick } from './chart-axis'
import { CHART_TICK_GAP } from './chart.layout'
import type { ChartTickAngle } from './chart.ticks'

/** The part of a cartesian chart model the axes read. */
export interface ChartAxesModel {
  xTicks: XAxisTick[]
  yTicks: YAxisTick[]
  xAngle: ChartTickAngle
  lineHeight: number
  plotWidth: number
  plotHeight: number
  xLabelY: number
  yLabelX: number
}

export interface ChartAxesProps {
  block: string
  model: ChartAxesModel
  xAxis: boolean
  yAxis: boolean
  /** Grid lines from the x ticks, drawn across the plot height. */
  xGrid?: boolean
  /** Grid lines from the y ticks, drawn across the plot width. */
  yGrid?: boolean
  /** Fits an axis label into the available length. */
  fitLabel: (text: string | undefined, available: number) => string | undefined
  xAxisLabel?: string
  yAxisLabel?: string
}

/** The y axis, then the x axis, as every cartesian chart draws them. */
export const ChartAxes: FunctionalComponent<ChartAxesProps> = props => {
  const { block, model } = props
  return [
    props.yAxis && (
      <YAxis
        block={block}
        ticks={model.yTicks}
        plotWidth={model.plotWidth}
        plotHeight={model.plotHeight}
        tickGap={CHART_TICK_GAP}
        showGrid={!!props.yGrid}
        label={props.fitLabel(props.yAxisLabel, model.plotHeight)}
        labelX={model.yLabelX}
      />
    ),
    props.xAxis && (
      <XAxis
        block={block}
        ticks={model.xTicks}
        angle={model.xAngle}
        plotWidth={model.plotWidth}
        plotHeight={model.plotHeight}
        tickGap={CHART_TICK_GAP}
        lineHeight={model.lineHeight}
        showGrid={props.xGrid}
        label={props.fitLabel(props.xAxisLabel, model.plotWidth)}
        labelY={model.xLabelY}
      />
    ),
  ]
}

export interface ChartAxisLinesProps {
  block: string
  model: Pick<ChartAxesModel, 'plotWidth' | 'plotHeight'>
  xAxis: boolean
  yAxis: boolean
  /** Position of the x axis line, when it is not the plot bottom: the zero line of upright bars with negative values. */
  xLineY?: number
  /** Position of the y axis line, when it is not the plot left: the zero line of lying bars with negative values. */
  yLineX?: number
}

/** The lines of the shown axes. Render it after the data of the chart. */
export const ChartAxisLines: FunctionalComponent<ChartAxisLinesProps> = props => (
  <AxisLines
    block={props.block}
    plotWidth={props.model.plotWidth}
    plotHeight={props.model.plotHeight}
    xLineY={props.xAxis ? (props.xLineY ?? props.model.plotHeight) : undefined}
    yLineX={props.yAxis ? (props.yLineX ?? 0) : undefined}
  />
)
