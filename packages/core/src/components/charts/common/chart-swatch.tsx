import { FunctionalComponent, h } from '@stencil/core'
import type { ChartMarker } from './chart.colors'
import { getMarkerPath } from './chart.markers'

export interface ChartSwatchSize {
  width: number
  height: number
  marker: number
}

export interface ChartSwatchProps {
  /** BEM block of the chart that renders this part, for example `ds-line-chart`. */
  block: string
  size: ChartSwatchSize
  color: string
  marker: ChartMarker
  markerFilled: boolean
  dashArray?: string
}

/** Line sample with the series marker in its middle, shared by the legend and the tooltip. */
export const ChartSwatch: FunctionalComponent<ChartSwatchProps> = ({
  block,
  size,
  color,
  marker,
  markerFilled,
  dashArray,
}) => (
  <svg class={`${block}__swatch`} aria-hidden="true" viewBox={`0 0 ${size.width} ${size.height}`}>
    <line
      class={`${block}__swatch-line`}
      x1="0"
      y1={size.height / 2}
      x2={size.width}
      y2={size.height / 2}
      stroke-dasharray={dashArray}
      style={{ '--_c': color }}
    />
    <path
      d={getMarkerPath(marker, size.marker)}
      transform={`translate(${size.width / 2},${size.height / 2})`}
      class={{ [`${block}__swatch-marker`]: true, 'is-filled': markerFilled }}
      style={{ '--_c': color }}
    />
  </svg>
)
