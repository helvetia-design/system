import { h, type FunctionalComponent, type VNode } from '@stencil/core'
import { isActive, isInactive } from './chart.active'
import { fillTemplate } from './chart.i18n'
import { SERIES_POINT_RADIUS, SERIES_TIMELINE_HIT_SIZE, type SeriesChartController } from './chart.series-controller'
import { formatTimelineValue, type SeriesTextContext } from './chart.series-text'
import type { SeriesModel } from './chart.series-model'
import { ChartAxes, ChartAxisLines } from './chart-axes'
import { ChartSeriesFocusRing, ChartSeriesGrid, getSeriesRoving, type SeriesRoving } from './chart-series-grid'
import {
  ChartEmpty,
  ChartHitArea,
  ChartHover,
  ChartLiveRegion,
  ChartReferenceLines,
  ChartResetButton,
} from './chart-series-overlay'
import { ChartShell } from './chart-shell'
import { ChartTimeline } from './chart-timeline'

type Chart = SeriesChartController<SeriesModel>

export interface ChartSeriesViewProps {
  chart: Chart
  model: SeriesModel
  /** Gradients only this chart draws, added to the shared `defs`. */
  defs?: (VNode | false)[]
  /** The paths inside the group of one series. */
  renderSeries: (index: number) => VNode | (VNode | false)[]
  /** Drawn above the reference lines and below the hover markers, for example markers on every point. */
  overlay?: VNode
  /** Position of the x axis line, when it is not the plot bottom. */
  xLineY?: number
}

/** The paint of a series: the value gradient, or the series color when the series keeps a solid color. */
export const getSeriesPaint = (model: SeriesModel, index: number): string => {
  const { valueColor, results, entries } = model
  return valueColor?.gradientId && !valueColor.isSolid(results[index].name)
    ? `url(#${valueColor.gradientId})`
    : entries[index].color
}

const ValueGradient: FunctionalComponent<{ block: string; model: SeriesModel }> = ({ block, model }) => {
  const valueColor = model.valueColor
  if (!valueColor?.gradientId) return null
  return (
    <linearGradient
      key="value-gradient"
      id={valueColor.gradientId}
      class={`${block}__value-gradient`}
      gradientUnits="userSpaceOnUse"
      x1={0}
      x2={0}
      y1={model.yScale(valueColor.domain[0])}
      y2={model.yScale(valueColor.domain[1])}
    >
      {valueColor.stops.map(stop => (
        <stop offset={stop.offset} style={{ stopColor: stop.color }} />
      ))}
    </linearGradient>
  )
}

const Timeline: FunctionalComponent<{ chart: Chart; model: SeriesModel }> = ({ chart, model }) => {
  const timeline = model.timeline
  if (!timeline) return null
  const strings = chart.strings
  const [start, end] = timeline.selection
  const ctl = chart.timeline
  return (
    <g key="timeline" transform={`translate(0,${timeline.top})`}>
      <ChartTimeline
        block={chart.block}
        width={model.plotWidth}
        height={timeline.height}
        startX={timeline.toX(start)}
        endX={timeline.toX(end)}
        paths={timeline.paths}
        labels={{ group: strings.timeRange, start: strings.rangeStart, end: strings.rangeEnd }}
        values={{ min: timeline.fullDomain[0], max: timeline.fullDomain[1], start, end }}
        valueText={{
          start: formatTimelineValue(start, model, chart.locale),
          end: formatTimelineValue(end, model, chart.locale),
        }}
        hitSize={SERIES_TIMELINE_HIT_SIZE}
        onTrackPointerDown={ctl.onTrackPointerDown}
        onSelectionPointerDown={ctl.onSelectionPointerDown}
        onHandlePointerDown={ctl.onHandlePointerDown}
        onHandlePointerMove={ctl.onHandlePointerMove}
        onHandlePointerUp={ctl.onHandlePointerUp}
        onHandleKeyDown={ctl.onHandleKeyDown}
      />
    </g>
  )
}

const Grid: FunctionalComponent<{ chart: Chart; text: SeriesTextContext; roving?: SeriesRoving }> = ({
  chart,
  text,
  roving,
}) => {
  if (!roving) return null
  return (
    <ChartSeriesGrid
      block={chart.block}
      model={text.model}
      roving={roving}
      label={fillTemplate(chart.strings.dataPoints, { name: chart.getName().name })}
      hintId={`${chart.baseId}-hint`}
      radius={SERIES_POINT_RADIUS}
      cellName={chart.getCellNamer(text)}
      onKeyDown={chart.handleGridKeyDown}
      onCellFocus={chart.handleCellFocus}
      onCellBlur={chart.handleCellBlur}
    />
  )
}

/**
 * A whole series chart below the `Host`: frame, plot, axes, one group per series, reference lines, hover,
 * point grid, focus ring, timeline, reset button and live region. The chart passes the paths of one series.
 */
export const ChartSeriesView: FunctionalComponent<ChartSeriesViewProps> = ({
  chart,
  model,
  defs,
  renderSeries,
  overlay,
  xLineY,
}) => {
  const { block, host, tooltipId } = chart
  const text = chart.getTextContext(model)
  const roving = getSeriesRoving(model, host.focusCell)
  return (
    <ChartShell
      chart={chart}
      model={model}
      summary={chart.getSummary(text)}
      hint={roving ? chart.strings.keyboardHint : undefined}
      table={name => chart.getTableContent(text, name)}
      tooltip={chart.getTooltipContent(text)}
      onLegendSelect={series => host.dsSelectEventEmitter.emit({ source: 'legend', series })}
      svgRef={el => (chart.svgEl = el)}
      after={[
        model.timeline && host.brush && (
          <ChartResetButton block={block} label={chart.strings.resetRange} onClick={chart.timeline.reset} />
        ),
        <ChartLiveRegion block={block} message={host.liveMessage} />,
      ]}
    >
      <defs>
        <ValueGradient block={block} model={model} />
        {defs}
        <clipPath key="clip" id={`${tooltipId}-clip`}>
          <rect
            x={-1}
            y={-SERIES_POINT_RADIUS}
            width={model.plotWidth + 2}
            height={model.plotHeight + 2 * SERIES_POINT_RADIUS}
          />
        </clipPath>
      </defs>
      <g transform={`translate(${model.plotLeft},${model.plotTop})`}>
        <ChartAxes
          block={block}
          model={model}
          xAxis={host.xAxis}
          yAxis={host.yAxis}
          yGrid={host.showGridLines}
          fitLabel={chart.metrics.fitLabel}
          xAxisLabel={host.xAxisLabel}
          yAxisLabel={host.yAxisLabel}
        />
        <g key="series" class={`${block}__series-group`} aria-hidden="true" clip-path={`url(#${tooltipId}-clip)`}>
          {model.results.map((result, index) => (
            <g
              key={`series-${index}`}
              data-series={result.name}
              class={{
                [`${block}__series`]: true,
                'is-active': isActive(host.active, result.name),
                'is-inactive': isInactive(host.active, result.name),
              }}
            >
              {renderSeries(index)}
            </g>
          ))}
        </g>
        <ChartAxisLines block={block} model={model} xAxis={host.xAxis} yAxis={host.yAxis} xLineY={xLineY} />
        <ChartEmpty block={block} model={model} text={chart.strings.noData} />
        <ChartReferenceLines
          block={block}
          model={model}
          lines={host.parsedReferenceLines}
          showLabels={host.showRefLabels}
        />
        {overlay}
        {!host.tooltipDisabled && (
          <ChartHover
            block={block}
            model={model}
            hover={host.hover}
            markers={host.markers !== 'none'}
            markerSize={chart.markerSize}
          />
        )}
        <ChartHitArea
          block={block}
          model={model}
          inset={SERIES_POINT_RADIUS}
          onPointerMove={chart.handlePointerMove}
          onClick={chart.handleClick}
          onPointerLeave={chart.tooltip.scheduleHide}
        />
        <Grid chart={chart} text={text} roving={roving} />
        <ChartSeriesFocusRing
          block={block}
          model={model}
          cell={host.focusCell}
          visible={host.ringVisible}
          radius={chart.ringRadius}
        />
        <Timeline chart={chart} model={model} />
      </g>
    </ChartShell>
  )
}
