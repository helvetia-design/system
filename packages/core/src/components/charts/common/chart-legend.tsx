import { FunctionalComponent, h } from '@stencil/core'
import type { ChartMarker } from './chart.colors'
import { ChartSwatch, type ChartSwatchKind, type ChartSwatchSize } from './chart-swatch'

export interface ChartLegendEntry {
  name: string
  color: string
  marker: ChartMarker
  markerFilled: boolean
  dashArray?: string
}

export interface ChartLegendProps {
  /** BEM block of the chart that renders this part, for example `ds-line-chart`. */
  block: string
  title: string
  label: string
  entries: ChartLegendEntry[]
  swatch: ChartSwatchSize
  swatchKind?: ChartSwatchKind
  onActivate: (name: string) => void
  onDeactivate: (name: string) => void
  onSelect: (name: string) => void
}

export const ChartLegend: FunctionalComponent<ChartLegendProps> = ({
  block,
  title,
  label,
  entries,
  swatch,
  swatchKind,
  onActivate,
  onDeactivate,
  onSelect,
}) => (
  <div part="legend" class={`${block}__legend`}>
    {title && <span class={`${block}__legend-title`}>{title}</span>}
    <ul class={`${block}__legend-list`} aria-label={title || label}>
      {entries.map(entry => (
        <li>
          <button
            type="button"
            part="legend-item"
            class={`${block}__legend-item`}
            data-series={entry.name}
            title={entry.name}
            onMouseEnter={() => onActivate(entry.name)}
            onMouseLeave={(event: MouseEvent) => {
              if (!(event.currentTarget as HTMLElement).matches(':focus-visible')) onDeactivate(entry.name)
            }}
            onFocus={() => onActivate(entry.name)}
            onBlur={() => onDeactivate(entry.name)}
            onClick={() => onSelect(entry.name)}
          >
            <ChartSwatch
              block={block}
              size={swatch}
              kind={swatchKind}
              color={entry.color}
              marker={entry.marker}
              markerFilled={entry.markerFilled}
              dashArray={entry.dashArray}
            />
            <span>{entry.name}</span>
          </button>
        </li>
      ))}
    </ul>
  </div>
)
