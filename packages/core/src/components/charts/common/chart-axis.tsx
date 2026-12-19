import { FunctionalComponent, h } from '@stencil/core'
import type { ChartTickAngle } from './chart.ticks'

export interface XAxisTick {
  x: number
  lines: string[]
}

export interface YAxisTick {
  y: number
  label: string
}

export interface XAxisProps {
  /** BEM block of the chart that renders this part, for example `ds-line-chart`. */
  block: string
  ticks: XAxisTick[]
  angle: ChartTickAngle
  plotWidth: number
  plotHeight: number
  tickGap: number
  lineHeight: number
  /** Draws a vertical grid line at every tick, for a value axis at the bottom. */
  showGrid?: boolean
  label?: string
  labelY: number
}

export interface YAxisProps {
  /** BEM block of the chart that renders this part, for example `ds-line-chart`. */
  block: string
  ticks: YAxisTick[]
  plotWidth: number
  plotHeight: number
  tickGap: number
  showGrid: boolean
  label?: string
  labelX: number
}

// ds-token-check: intentional - SVG plot geometry in user units
export const TICK_MARK = 4

export const XAxis: FunctionalComponent<XAxisProps> = props => (
  <g class={`${props.block}__x-axis`} aria-hidden="true">
    {props.showGrid &&
      props.ticks.map(tick => (
        <line class={`${props.block}__grid-line`} x1={tick.x} x2={tick.x} y1={0} y2={props.plotHeight} />
      ))}
    {props.ticks.map(tick => (
      <g transform={`translate(${tick.x},${props.plotHeight})`}>
        <line class={`${props.block}__tick-mark`} y2={TICK_MARK} />
        <text
          class={`${props.block}__tick-text`}
          transform={`translate(0,${TICK_MARK + props.tickGap})${props.angle ? ` rotate(${props.angle})` : ''}`}
          text-anchor={props.angle ? 'end' : 'middle'}
          dominant-baseline={props.angle ? 'central' : 'hanging'}
        >
          {tick.lines.map((line, index) => (
            <tspan x={0} dy={index === 0 ? 0 : props.lineHeight}>
              {line}
            </tspan>
          ))}
        </text>
      </g>
    ))}
    {props.label && (
      <text
        class={`${props.block}__axis-label`}
        x={props.plotWidth / 2}
        y={props.labelY}
        text-anchor="middle"
        dominant-baseline="hanging"
      >
        {props.label}
      </text>
    )}
  </g>
)

export const YAxis: FunctionalComponent<YAxisProps> = props => (
  <g class={`${props.block}__y-axis`} aria-hidden="true">
    {props.showGrid &&
      props.ticks.map(tick => (
        <line class={`${props.block}__grid-line`} x1={0} x2={props.plotWidth} y1={tick.y} y2={tick.y} />
      ))}
    {props.ticks.map(tick => (
      <g transform={`translate(0,${tick.y})`}>
        <line class={`${props.block}__tick-mark`} x1={-TICK_MARK} />
        <text
          class={`${props.block}__tick-text`}
          x={-(TICK_MARK + props.tickGap)}
          text-anchor="end"
          dominant-baseline="central"
        >
          {tick.label}
        </text>
      </g>
    ))}
    {props.label && (
      <text
        class={`${props.block}__axis-label`}
        transform={`translate(${props.labelX},${props.plotHeight / 2}) rotate(-90)`}
        text-anchor="middle"
        dominant-baseline="hanging"
      >
        {props.label}
      </text>
    )}
  </g>
)

export interface AxisLinesProps {
  /** BEM block of the chart that renders this part, for example `ds-line-chart`. */
  block: string
  plotWidth: number
  plotHeight: number
  /** Draws the line of the x axis at this y position. */
  xLineY?: number
  /** Draws the line of the y axis at this x position. */
  yLineX?: number
}

/** The two axis lines. Drawn after the data, so a bar or an area does not cover half of the stroke. */
export const AxisLines: FunctionalComponent<AxisLinesProps> = props => (
  <g key="axis-lines" class={`${props.block}__axis-lines`} aria-hidden="true">
    {props.yLineX !== undefined && (
      <line class={`${props.block}__axis-line`} x1={props.yLineX} x2={props.yLineX} y1={0} y2={props.plotHeight} />
    )}
    {props.xLineY !== undefined && (
      <line class={`${props.block}__axis-line`} x1={0} x2={props.plotWidth} y1={props.xLineY} y2={props.xLineY} />
    )}
  </g>
)
