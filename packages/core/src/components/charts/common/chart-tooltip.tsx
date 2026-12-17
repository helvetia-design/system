import { computePosition, flip, offset, shift } from '@floating-ui/dom'
import { FunctionalComponent, h } from '@stencil/core'
import type { ChartMarker } from './chart.colors'
import { ChartSwatch, type ChartSwatchKind, type ChartSwatchSize } from './chart-swatch'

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
  /** BEM block of the chart that renders this part, for example `ds-line-chart`. */
  block: string
  id: string
  hidden: boolean
  content?: ChartTooltipContent
  swatch: ChartSwatchSize
  swatchKind?: ChartSwatchKind
  onRef: (el: HTMLDivElement | undefined) => void
  onPointerEnter: () => void
  onPointerLeave: () => void
}

const renderLines = (text: string) => text.split('\n').map((line, index) => [index > 0 && <br />, line])

export const ChartTooltip: FunctionalComponent<ChartTooltipProps> = ({
  block,
  id,
  hidden,
  content,
  swatch,
  swatchKind,
  onRef,
  onPointerEnter,
  onPointerLeave,
}) => (
  <div
    id={id}
    part="tooltip"
    class={`${block}__tooltip`}
    aria-hidden="true"
    hidden={hidden}
    ref={onRef}
    onPointerEnter={onPointerEnter}
    onPointerLeave={onPointerLeave}
  >
    {content && content.custom !== undefined ? (
      <p class={`${block}__tooltip-title`}>{renderLines(content.custom)}</p>
    ) : (
      content && [
        <p class={`${block}__tooltip-title`}>{content.title}</p>,
        content.rows.map(row => (
          <div class={`${block}__tooltip-row`}>
            <ChartSwatch
              block={block}
              size={swatch}
              kind={swatchKind}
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

// ds-token-check: intentional - viewport gutter in px
const GUTTER = 8

/**
 * Places the tooltip beside a screen point, flipping at the viewport edges. A `radius` turns the point into a
 * box around it, so a flipped tooltip stays clear of a focus ring.
 */
export const positionTooltip = async (
  tooltip: HTMLElement,
  clientX: number,
  clientY: number,
  gap: number,
  radius = 0,
) => {
  const anchor = {
    getBoundingClientRect: () => new DOMRect(clientX - radius, clientY - radius, radius * 2, radius * 2),
  }
  const { x, y } = await computePosition(anchor, tooltip, {
    strategy: 'fixed',
    placement: 'right',
    middleware: [offset(gap), flip(), shift({ padding: GUTTER })],
  })
  tooltip.style.left = `${x}px`
  tooltip.style.top = `${y}px`
}
