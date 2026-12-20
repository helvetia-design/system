import { h, type FunctionalComponent } from '@stencil/core'
import { getMarkerPath } from './chart.markers'
import { hasValue, type SeriesModel } from './chart.series-model'
import type { SeriesHover } from './chart.pointer'
import type { ChartLegendEntry } from './chart-legend'
import type { ChartReferenceLine } from './chart.interfaces'

/** The marker color of a value: the value color on a linear or quantile scheme, else the series color. */
export const getMarkerColor = (model: SeriesModel, entry: ChartLegendEntry, value: number): string => {
  const valueColor = model.valueColor
  return valueColor && !valueColor.isSolid(entry.name) ? valueColor.colorAt(value) : entry.color
}

export interface ChartReferenceLinesProps {
  block: string
  model: SeriesModel
  lines: ChartReferenceLine[]
  showLabels: boolean
}

/** Dashed horizontal lines at fixed values, with their names. Drawn above the series. */
export const ChartReferenceLines: FunctionalComponent<ChartReferenceLinesProps> = ({
  block,
  model,
  lines,
  showLabels,
}) =>
  lines.map((ref, index) => (
    <g key={`ref-${index}`} class={`${block}__ref`} aria-hidden="true">
      <line
        class={`${block}__ref-line`}
        x1={0}
        x2={model.plotWidth}
        y1={model.yScale(ref.value)}
        y2={model.yScale(ref.value)}
      />
      {showLabels && (
        <text class={`${block}__ref-label`} x={model.plotWidth} y={model.yScale(ref.value) - 4} text-anchor="end">
          {ref.name}
        </text>
      )}
    </g>
  ))

export interface ChartEmptyProps {
  block: string
  model: SeriesModel
  text: string
}

/** The no-data text in the middle of an empty plot. Hidden from assistive technology: the summary says it. */
export const ChartEmpty: FunctionalComponent<ChartEmptyProps> = ({ block, model, text }) =>
  model.columns.length > 0 ? null : (
    <text
      key="empty"
      class={`${block}__empty`}
      x={model.plotWidth / 2}
      y={model.plotHeight / 2}
      text-anchor="middle"
      dominant-baseline="middle"
      aria-hidden="true"
    >
      {text}
    </text>
  )

export interface ChartHoverProps {
  block: string
  model: SeriesModel
  hover?: SeriesHover
  /** False hides the markers and keeps the crosshair. */
  markers: boolean
  markerSize: number
}

/** Crosshair at the hovered or focused column and one marker per series with a value there. */
export const ChartHover: FunctionalComponent<ChartHoverProps> = ({ block, model, hover, markers, markerSize }) => {
  const column = hover && model.columns[hover.column]
  if (!column) return null
  return (
    <g key="hover" class={`${block}__hover`} aria-hidden="true">
      <line class={`${block}__crosshair`} x1={column.x} x2={column.x} y1={0} y2={model.plotHeight} />
      {markers &&
        model.results.map((result, index) => {
          const item = model.lookup[index]?.get(column.key)
          if (!hasValue(item)) return null
          const entry = model.entries[index]
          const d = getMarkerPath(entry.marker, markerSize)
          const transform = `translate(${column.x},${model.yScale(item.value)})`
          return [
            <path class={`${block}__hover-marker-halo`} d={d} transform={transform} />,
            <path
              class={{ [`${block}__hover-marker`]: true, 'is-filled': entry.markerFilled }}
              data-series={result.name}
              d={d}
              transform={transform}
              style={{ '--_c': getMarkerColor(model, entry, item.value) }}
            />,
          ]
        })}
    </g>
  )
}

export interface ChartHitAreaProps {
  block: string
  model: SeriesModel
  /** Extra space around the plot, so a point on the edge has its full target. */
  inset: number
  onPointerMove: (event: PointerEvent) => void
  onClick: (event: PointerEvent) => void
  onPointerLeave: () => void
}

/** Transparent rect over the plot that takes pointer and touch input. */
export const ChartHitArea: FunctionalComponent<ChartHitAreaProps> = ({ block, model, inset, ...handlers }) => (
  <rect
    key="hit"
    class={`${block}__hit-area`}
    aria-hidden="true"
    x={-inset}
    y={-inset}
    width={model.plotWidth + 2 * inset}
    height={model.plotHeight + 2 * inset}
    onPointerMove={handlers.onPointerMove}
    onPointerDown={handlers.onPointerMove}
    onClick={handlers.onClick}
    onPointerLeave={handlers.onPointerLeave}
  />
)

export interface ChartResetButtonProps {
  block: string
  label: string
  onClick: () => void
}

/** Button that resets the timeline range. */
export const ChartResetButton: FunctionalComponent<ChartResetButtonProps> = ({ block, label, onClick }) => (
  <button type="button" class={`${block}__reset`} onClick={onClick}>
    {label}
  </button>
)

/** Polite live region for the timeline range. */
export const ChartLiveRegion: FunctionalComponent<{ block: string; message: string }> = ({ block, message }) => (
  <div class={`${block}__sr-only`} role="status" aria-live="polite">
    {message}
  </div>
)
