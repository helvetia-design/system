import { h, type FunctionalComponent, type VNode } from '@stencil/core'
import type { ChartController } from './chart.controller'
import type { ChartTooltipAnchor } from './chart.tooltip-controller'
import type { ChartDataTableContent } from './chart-data-table'
import { ChartFrame, ChartPlot } from './chart-frame'
import { ChartLegend, type ChartLegendEntry } from './chart-legend'
import { ChartTooltip, type ChartTooltipContent } from './chart-tooltip'

export interface ChartShellProps {
  chart: ChartController<{ entries: ChartLegendEntry[] }, ChartTooltipAnchor>
  model: { width: number; height: number; entries: ChartLegendEntry[] }
  summary: string
  /** Keyboard hint of the grid. Omit it when the chart has no grid, which also hides the data table. */
  hint?: string
  table?: (chartName: string) => ChartDataTableContent
  tooltip?: ChartTooltipContent
  onLegendSelect: (name: string) => void
  svgRef?: (el: SVGElement | undefined) => void
  /** Parts after the plot inside the main area, for example a reset button. */
  after?: VNode | VNode[] | null | false
}

/**
 * Everything around the plot of a chart, wired to its controller: the frame with legend, data table and tooltip,
 * and the plot SVG. The chart passes the SVG content as children.
 */
export const ChartShell: FunctionalComponent<ChartShellProps> = (props, children) => {
  const { chart, model } = props
  const { block, host, strings, swatchKind } = chart
  const showLegend = host.legend && model.entries.length > 0
  const name = chart.getName()
  return (
    <ChartFrame
      block={block}
      baseId={chart.baseId}
      heading={host.heading}
      subheading={host.subheading}
      headingTag={chart.headingTag}
      name={name}
      summary={props.summary}
      hint={props.hint}
      legendPosition={showLegend ? host.legendPosition : undefined}
      legend={
        showLegend && (
          <ChartLegend
            block={block}
            title={chart.legendTitle}
            label={strings.legend}
            entries={model.entries}
            swatch={chart.swatch}
            swatchKind={swatchKind}
            onActivate={entry => chart.activeEntries.activate({ name: entry })}
            onDeactivate={entry => chart.activeEntries.releaseLegend(entry)}
            onSelect={props.onLegendSelect}
          />
        )
      }
      table={props.hint !== undefined ? props.table?.(name.name) : undefined}
      tableController={chart.table}
      tableToggleLabel={strings.dataTable}
      tooltip={
        <ChartTooltip
          block={block}
          id={chart.tooltipId}
          hidden={!props.tooltip}
          content={props.tooltip}
          swatch={chart.swatch}
          swatchKind={swatchKind}
          onRef={el => (chart.tooltipEl = el)}
          onPointerEnter={chart.tooltip.cancelHide}
          onPointerLeave={chart.tooltip.scheduleHide}
        />
      }
    >
      <ChartPlot
        block={block}
        width={model.width}
        height={model.height}
        fixed={!!host.parsedView}
        plotRef={el => (chart.plotEl = el)}
        svgRef={props.svgRef}
      >
        {children}
      </ChartPlot>
      {props.after}
    </ChartFrame>
  )
}
