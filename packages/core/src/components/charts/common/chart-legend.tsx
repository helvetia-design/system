import { FunctionalComponent, h } from '@stencil/core'
import type { ChartMarker } from './chart.colors'
import { ChartSwatch, type ChartSwatchSize } from './chart-swatch'

export interface ChartLegendEntry {
  name: string
  color: string
  marker: ChartMarker
  markerFilled: boolean
  dashArray?: string
}

export interface ChartLegendProps {
  title: string
  label: string
  entries: ChartLegendEntry[]
  swatch: ChartSwatchSize
  onActivate: (name: string) => void
  onDeactivate: (name: string) => void
  onSelect: (name: string) => void
}

export const ChartLegend: FunctionalComponent<ChartLegendProps> = ({
  title,
  label,
  entries,
  swatch,
  onActivate,
  onDeactivate,
  onSelect,
}) => (
  <div part="legend" class="ds-line-chart__legend">
    {title && <span class="ds-line-chart__legend-title">{title}</span>}
    <ul class="ds-line-chart__legend-list" aria-label={title || label}>
      {entries.map(entry => (
        <li>
          <button
            type="button"
            part="legend-item"
            class="ds-line-chart__legend-item"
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
              size={swatch}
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
