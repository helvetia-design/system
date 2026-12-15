import { FunctionalComponent, h } from '@stencil/core'

export interface XAxisTick {
  x: number
  lines: string[]
}

export interface YAxisTick {
  y: number
  label: string
}

export interface XAxisProps {
  ticks: XAxisTick[]
  angle: 0 | -30
  plotWidth: number
  plotHeight: number
  tickGap: number
  lineHeight: number
  label?: string
  labelY: number
}

export interface YAxisProps {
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
  <g class="ds-line-chart__x-axis" aria-hidden="true">
    {props.ticks.map(tick => (
      <g transform={`translate(${tick.x},${props.plotHeight})`}>
        <text
          class="ds-line-chart__tick-text"
          transform={`translate(0,${TICK_MARK + props.tickGap})${props.angle ? ` rotate(${props.angle})` : ''}`}
          text-anchor={props.angle ? 'end' : 'middle'}
          dominant-baseline="hanging"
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
        class="ds-line-chart__axis-label"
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
  <g class="ds-line-chart__y-axis" aria-hidden="true">
    {props.showGrid &&
      props.ticks.map(tick => (
        <line class="ds-line-chart__grid-line" x1={0} x2={props.plotWidth} y1={tick.y} y2={tick.y} />
      ))}
    {props.ticks.map(tick => (
      <g transform={`translate(0,${tick.y})`}>
        <text
          class="ds-line-chart__tick-text"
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
        class="ds-line-chart__axis-label"
        transform={`translate(${props.labelX},${props.plotHeight / 2}) rotate(-90)`}
        text-anchor="middle"
        dominant-baseline="hanging"
      >
        {props.label}
      </text>
    )}
  </g>
)
