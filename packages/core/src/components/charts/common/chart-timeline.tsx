import { FunctionalComponent, h } from '@stencil/core'

export type TimelineHandle = 'start' | 'end'
export type TimelineSelection = [number, number]

export interface TimelinePath {
  series: string
  d: string
  color: string
}

export interface ChartTimelineProps {
  width: number
  height: number
  /** Selection in px along the track. */
  startX: number
  endX: number
  paths: TimelinePath[]
  labels: { group: string; start: string; end: string }
  values: { min: number; max: number; start: number; end: number }
  valueText: { start: string; end: string }
  /** Hit width of a handle in px (WCAG 2.5.8). */
  hitSize: number
  onTrackPointerDown: (event: PointerEvent) => void
  onSelectionPointerDown: (event: PointerEvent) => void
  onHandlePointerDown: (handle: TimelineHandle, event: PointerEvent) => void
  onHandlePointerMove: (event: PointerEvent) => void
  onHandlePointerUp: (event: PointerEvent) => void
  onHandleKeyDown: (handle: TimelineHandle, event: KeyboardEvent) => void
}

// ds-token-check: intentional - SVG plot geometry in user units
const HANDLE_WIDTH = 6
const FOCUS_OFFSET = 3

export const ChartTimeline: FunctionalComponent<ChartTimelineProps> = props => {
  const { width, height, startX, endX, paths, labels, values, valueText, hitSize } = props
  const handle = (kind: TimelineHandle, x: number) => {
    const isStart = kind === 'start'
    return (
      <g
        class="ds-line-chart__timeline-thumb"
        data-handle={kind}
        role="slider"
        tabindex={0}
        aria-orientation="horizontal"
        aria-label={isStart ? labels.start : labels.end}
        aria-valuemin={isStart ? values.min : values.start}
        aria-valuemax={isStart ? values.end : values.max}
        aria-valuenow={isStart ? values.start : values.end}
        aria-valuetext={isStart ? valueText.start : valueText.end}
        onPointerDown={(event: PointerEvent) => props.onHandlePointerDown(kind, event)}
        onPointerMove={props.onHandlePointerMove}
        onPointerUp={props.onHandlePointerUp}
        onPointerCancel={props.onHandlePointerUp}
        onKeyDown={(event: KeyboardEvent) => props.onHandleKeyDown(kind, event)}
      >
        <rect
          class="ds-line-chart__timeline-hit"
          fill="transparent"
          x={isStart ? x - hitSize : x}
          y={0}
          width={hitSize}
          height={height}
        />
        <rect
          class="ds-line-chart__timeline-handle"
          x={x - HANDLE_WIDTH / 2}
          y={0}
          width={HANDLE_WIDTH}
          height={height}
        />
        {['ds-line-chart__focus-ring-halo', 'ds-line-chart__focus-ring'].map(ring => (
          <rect
            class={`ds-line-chart__timeline-focus ${ring}`}
            aria-hidden="true"
            x={x - HANDLE_WIDTH / 2 - FOCUS_OFFSET}
            y={-FOCUS_OFFSET}
            width={HANDLE_WIDTH + 2 * FOCUS_OFFSET}
            height={height + 2 * FOCUS_OFFSET}
          />
        ))}
      </g>
    )
  }

  return (
    <g class="ds-line-chart__timeline" role="group" aria-label={labels.group}>
      <rect
        class="ds-line-chart__timeline-track"
        width={width}
        height={height}
        onPointerDown={props.onTrackPointerDown}
      />
      {paths.map(path => (
        <path class="ds-line-chart__timeline-line" d={path.d} style={{ '--_c': path.color }} aria-hidden="true" />
      ))}
      <rect
        class="ds-line-chart__timeline-selection"
        x={startX}
        y={0}
        width={Math.max(0, endX - startX)}
        height={height}
        onPointerDown={props.onSelectionPointerDown}
        onPointerMove={props.onHandlePointerMove}
        onPointerUp={props.onHandlePointerUp}
        onPointerCancel={props.onHandlePointerUp}
      />
      {handle('start', startX)}
      {handle('end', endX)}
    </g>
  )
}

/** Keeps a selection inside the bounds with start at most end. A handle never crosses the other one. */
export const clampSelection = (
  selection: TimelineSelection,
  handle: TimelineHandle,
  next: number,
  bounds: TimelineSelection,
): TimelineSelection => {
  if (handle === 'start') return [Math.min(Math.max(next, bounds[0]), selection[1]), selection[1]]
  return [selection[0], Math.max(Math.min(next, bounds[1]), selection[0])]
}

/** Moves both edges by `delta` and stops at the bounds without changing the width. */
export const panSelection = (
  selection: TimelineSelection,
  delta: number,
  bounds: TimelineSelection,
): TimelineSelection => {
  const width = selection[1] - selection[0]
  const start = Math.min(Math.max(selection[0] + delta, bounds[0]), bounds[1] - width)
  return [start, start + width]
}
