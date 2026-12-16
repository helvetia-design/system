import { h, type FunctionalComponent } from '@stencil/core'
import { XAxis, YAxis, type XAxisTick, type YAxisTick } from './chart-axis'
import { CHART_TICK_GAP } from './chart.layout'

/** The part of a cartesian chart model the axes read. */
export interface ChartAxesModel {
  xTicks: XAxisTick[]
  yTicks: YAxisTick[]
  xAngle: 0 | -30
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
  tickGap?: number
}

/** The y axis, then the x axis, as every cartesian chart draws them. */
export const ChartAxes: FunctionalComponent<ChartAxesProps> = props => {
  const { block, model, tickGap = CHART_TICK_GAP } = props
  return [
    props.yAxis && (
      <YAxis
        block={block}
        ticks={model.yTicks}
        plotWidth={model.plotWidth}
        plotHeight={model.plotHeight}
        tickGap={tickGap}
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
        tickGap={tickGap}
        lineHeight={model.lineHeight}
        showGrid={props.xGrid}
        label={props.fitLabel(props.xAxisLabel, model.plotWidth)}
        labelY={model.xLabelY}
      />
    ),
  ]
}
