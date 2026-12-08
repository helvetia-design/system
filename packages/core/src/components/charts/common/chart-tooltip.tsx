import { computePosition, flip, offset, shift } from '@floating-ui/dom'
import { FunctionalComponent, h } from '@stencil/core'
import type { ChartMarker } from './chart.colors'
import { ChartSwatch, type ChartSwatchSize } from './chart-swatch'

export interface ChartTooltipRow {
  series: string
  color: string
  marker: ChartMarker
  markerFilled: boolean
  dashArray?: string
  text: string
}

export interface ChartTooltipContent {
  title: string
  rows: ChartTooltipRow[]
  /** Replaces the default rows with plain text from a formatter. */
  custom?: string
}

export interface ChartTooltipProps {
  id: string
  hidden: boolean
  content?: ChartTooltipContent
  swatch: ChartSwatchSize
  onRef: (el: HTMLDivElement | undefined) => void
  onPointerEnter: () => void
  onPointerLeave: () => void
}

const renderLines = (text: string) => text.split('\n').map((line, index) => [index > 0 && <br />, line])

export const ChartTooltip: FunctionalComponent<ChartTooltipProps> = ({
  id,
  hidden,
  content,
  swatch,
  onRef,
  onPointerEnter,
  onPointerLeave,
}) => (
  <div
    id={id}
    part="tooltip"
    class="ds-line-chart__tooltip"
    aria-hidden="true"
    hidden={hidden}
    ref={onRef}
    onPointerEnter={onPointerEnter}
    onPointerLeave={onPointerLeave}
  >
    {content && content.custom !== undefined ? (
      <p class="ds-line-chart__tooltip-title">{renderLines(content.custom)}</p>
    ) : (
      content && [
        <p class="ds-line-chart__tooltip-title">{content.title}</p>,
        content.rows.map(row => (
          <div class="ds-line-chart__tooltip-row">
            <ChartSwatch
              size={swatch}
              color={row.color}
              marker={row.marker}
              markerFilled={row.markerFilled}
              dashArray={row.dashArray}
            />
            <span>{row.text}</span>
          </div>
        )),
      ]
    )}
  </div>
)

// ds-token-check: intentional - fallback and viewport gutter in px, the offset itself comes from the token
const DEFAULT_OFFSET = 8
const GUTTER = 8

/**
 * Places the tooltip beside a screen point, flipping at the viewport edges. A `radius` turns the point into a
 * box around it, so a flipped tooltip stays clear of a focus ring.
 */
export const positionTooltip = async (
  tooltip: HTMLElement,
  clientX: number,
  clientY: number,
  gap?: number,
  radius = 0,
) => {
  const anchor = {
    getBoundingClientRect: () => new DOMRect(clientX - radius, clientY - radius, radius * 2, radius * 2),
  }
  const { x, y } = await computePosition(anchor, tooltip, {
    strategy: 'fixed',
    placement: 'right',
    middleware: [offset(gap ?? DEFAULT_OFFSET), flip(), shift({ padding: GUTTER })],
  })
  tooltip.style.left = `${x}px`
  tooltip.style.top = `${y}px`
}
