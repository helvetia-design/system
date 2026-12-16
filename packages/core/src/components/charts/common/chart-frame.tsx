import { h, type FunctionalComponent, type VNode } from '@stencil/core'
import type { ChartLegendPosition } from './chart.interfaces'
import type { ChartName } from './chart.name'
import type { ChartTableController } from './chart.table-controller'
import { ChartDataTable, type ChartDataTableContent } from './chart-data-table'
import { ChartHeader } from './chart-header'

export interface ChartFrameProps {
  /** BEM block of the chart that renders this part, for example `ds-line-chart`. */
  block: string
  baseId: string
  heading: string
  subheading: string
  /** Element of the heading, for example `h2`. */
  headingTag: string
  name: ChartName
  summary: string
  /** Keyboard hint the grid points at. Omit it when the chart has no grid. */
  hint?: string
  /** Where the legend sits, or `undefined` when no legend shows. */
  legendPosition?: ChartLegendPosition
  legend?: VNode | null | false
  /** The data table, shown when the chart has a grid. */
  table?: ChartDataTableContent
  tableController: ChartTableController
  tableToggleLabel: string
  tooltip: VNode
}

/**
 * The frame of a chart: the header, then the `figure` with name and description wiring, the hidden summary and
 * keyboard hint, the main area, the legend, the data table and the tooltip. The chart passes the main area as children.
 */
export const ChartFrame: FunctionalComponent<ChartFrameProps> = (props, children) => {
  const { block, baseId, name, legendPosition } = props
  return [
    <ChartHeader
      block={block}
      heading={props.heading}
      subheading={props.subheading}
      tag={props.headingTag}
      headingId={`${baseId}-heading`}
    />,
    <figure
      class={{
        [block]: true,
        'is-legend-right': legendPosition === 'right',
        'is-legend-below': legendPosition === 'below',
      }}
      aria-label={name.fromHeading ? undefined : name.name}
      aria-labelledby={name.fromHeading ? `${baseId}-heading` : undefined}
      aria-describedby={`${baseId}-summary`}
    >
      <p id={`${baseId}-summary`} class={`${block}__summary`} hidden>
        {props.summary}
      </p>
      {props.hint !== undefined && (
        <p id={`${baseId}-hint`} hidden>
          {props.hint}
        </p>
      )}
      <div class={`${block}__main`}>{children}</div>
      {props.legend}
      {props.table && (
        <ChartDataTable
          {...props.table}
          block={block}
          id={`${baseId}-table`}
          table={props.tableController}
          toggleLabel={props.tableToggleLabel}
        />
      )}
      {props.tooltip}
    </figure>,
  ]
}

export interface ChartPlotProps {
  block: string
  width: number
  height: number
  /** True when the chart has a fixed `view`, so the plot gets the model height. */
  fixed: boolean
  plotRef: (el: HTMLDivElement | undefined) => void
  svgRef?: (el: SVGElement | undefined) => void
}

/** The plot wrapper and the SVG with its `viewBox`. The chart passes the SVG content as children. */
export const ChartPlot: FunctionalComponent<ChartPlotProps> = (props, children) => (
  <div
    class={`${props.block}__plot`}
    ref={el => props.plotRef(el)}
    style={props.fixed ? { height: `${props.height}px` } : undefined}
  >
    <svg
      part="chart"
      class={`${props.block}__svg`}
      role="none"
      ref={props.svgRef && (el => props.svgRef?.(el))}
      viewBox={`0 0 ${props.width} ${props.height}`}
      preserveAspectRatio="xMinYMin meet"
    >
      {children}
    </svg>
  </div>
)
