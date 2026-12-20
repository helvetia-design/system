import { FunctionalComponent, h } from '@stencil/core'
import type { ChartMarker } from './chart.colors'
import { getMarkerPath } from './chart.markers'

export interface ChartSwatchSize {
  width: number
  height: number
  marker: number
}

export type ChartSwatchKind = 'line' | 'dot'

/** Diameter of the dot over the swatch height, so the dot is about as tall as a capital letter of the legend text. */
const DOT_RATIO = 0.625

export interface ChartSwatchProps {
  /** BEM block of the chart that renders this part, for example `ds-line-chart`. */
  block: string
  size: ChartSwatchSize
  color: string
  marker: ChartMarker
  markerFilled: boolean
  dashArray?: string
  /** `line` draws a line sample with the series marker, `dot` a filled dot for charts that fill areas. */
  kind?: ChartSwatchKind
}

/** Sample of a series, shared by the legend and the tooltip. */
export const ChartSwatch: FunctionalComponent<ChartSwatchProps> = ({
  block,
  size,
  color,
  marker,
  markerFilled,
  dashArray,
  kind = 'line',
}) =>
  kind === 'dot' ? (
    <svg class={`${block}__swatch`} aria-hidden="true" viewBox={`0 0 ${size.width} ${size.height}`}>
      <circle
        class={`${block}__swatch-dot`}
        cx={size.width / 2}
        cy={size.height / 2}
        r={(size.height * DOT_RATIO) / 2}
        style={{ '--_c': color }}
      />
    </svg>
  ) : (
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
