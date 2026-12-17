import { clampSelection, panSelection, type TimelineHandle, type TimelineSelection } from './chart-timeline'
import type { SeriesModel } from './chart.series-model'

const DRAG_THRESHOLD = 3
const LIVE_DELAY = 500

type Timeline = NonNullable<SeriesModel['timeline']>

interface TimelineDrag {
  mode: TimelineHandle | 'pan'
  startValue: number
  startSelection: TimelineSelection
  startClientX: number
  /** Distance from the pointer to the grabbed edge, so the edge does not jump to the pointer. */
  grabOffset: number
  moved: boolean
}

export interface ChartTimelineHost {
  /** The model of the last render. */
  model: () => SeriesModel | undefined
  svg: () => SVGElement | undefined
  /** The brush state of the component, `undefined` for the full range. */
  brush: () => TimelineSelection | undefined
  setBrush: (brush: TimelineSelection | undefined) => void
  /** The text the live region announces once the range settles. */
  rangeMessage: (from: number, to: number, model: SeriesModel) => string
  announce: (message: string) => void
}

/**
 * Timeline of a series chart: drag of the handles and the selection, keyboard on the handles, a tap on the track,
 * the reset, and the delayed live announcement of the range. The brush itself is component state.
 */
export class ChartTimelineController {
  private drag?: TimelineDrag
  private liveTimer?: ReturnType<typeof setTimeout>
  private focusStart = false

  constructor(private readonly host: ChartTimelineHost) {}

  destroy() {
    clearTimeout(this.liveTimer)
  }

  /** Focuses the start handle after a reset. Call it from `componentDidRender`. */
  afterRender(root: ShadowRoot | null | undefined, block: string) {
    if (!this.focusStart) return
    this.focusStart = false
    root?.querySelector<SVGElement>(`.${block}__timeline-thumb[data-handle="start"]`)?.focus()
  }

  private valueAt(clientX: number, model: SeriesModel, clamp = true): number | undefined {
    const timeline = model.timeline
    const svg = this.host.svg()
    if (!timeline || !svg) return undefined
    const rect = svg.getBoundingClientRect()
    if (rect.width === 0) return undefined
    const px = (clientX - rect.left) * (model.width / rect.width) - model.plotLeft
    const raw = px / (model.plotWidth || 1)
    const fraction = clamp ? Math.min(1, Math.max(0, raw)) : raw
    return timeline.fullDomain[0] + fraction * (timeline.fullDomain[1] - timeline.fullDomain[0])
  }

  private commit(selection: TimelineSelection, timeline: Timeline) {
    const { fullDomain: full, allX } = timeline
    let [from, to] = selection
    if (allX.length > 0 && !allX.some(value => value >= from && value <= to)) {
      const middle = (from + to) / 2
      const nearest = allX.reduce((best, value) => (Math.abs(value - middle) < Math.abs(best - middle) ? value : best))
      from = Math.min(from, nearest)
      to = Math.max(to, nearest)
    }
    this.host.setBrush(from <= full[0] && to >= full[1] ? undefined : [from, to])
  }

  private announceRange() {
    clearTimeout(this.liveTimer)
    this.liveTimer = setTimeout(() => {
      const model = this.host.model()
      if (!model?.timeline) return
      const [from, to] = model.timeline.selection
      this.host.announce(this.host.rangeMessage(from, to, model))
    }, LIVE_DELAY)
  }

  private moveNearerEdge(value: number, timeline: Timeline) {
    const [start, end] = timeline.selection
    const handle: TimelineHandle = Math.abs(value - start) <= Math.abs(value - end) ? 'start' : 'end'
    this.commit(clampSelection(timeline.selection, handle, value, timeline.fullDomain), timeline)
    this.announceRange()
  }

  private startDrag(mode: TimelineDrag['mode'], event: PointerEvent) {
    const model = this.host.model()
    const timeline = model?.timeline
    const value = model ? this.valueAt(event.clientX, model, false) : undefined
    if (!timeline || value === undefined) return
    ;(event.currentTarget as Element).setPointerCapture?.(event.pointerId)
    const edge = mode === 'start' ? timeline.selection[0] : mode === 'end' ? timeline.selection[1] : value
    this.drag = {
      mode,
      startValue: value,
      startSelection: timeline.selection,
      startClientX: event.clientX,
      grabOffset: edge - value,
      moved: false,
    }
  }

  readonly onTrackPointerDown = (event: PointerEvent) => {
    const model = this.host.model()
    const timeline = model?.timeline
    if (!model || !timeline) return
    const value = this.valueAt(event.clientX, model)
    if (value !== undefined) this.moveNearerEdge(value, timeline)
  }

  readonly onSelectionPointerDown = (event: PointerEvent) => this.startDrag('pan', event)

  readonly onHandlePointerDown = (handle: TimelineHandle, event: PointerEvent) => this.startDrag(handle, event)

  readonly onHandlePointerMove = (event: PointerEvent) => {
    const model = this.host.model()
    const timeline = model?.timeline
    const drag = this.drag
    if (!model || !timeline || !drag) return
    if (Math.abs(event.clientX - drag.startClientX) > DRAG_THRESHOLD) drag.moved = true
    if (!drag.moved) return
    const value = this.valueAt(event.clientX, model, false)
    if (value === undefined) return
    if (drag.mode === 'pan') {
      this.commit(panSelection(drag.startSelection, value - drag.startValue, timeline.fullDomain), timeline)
    } else {
      this.commit(
        clampSelection(drag.startSelection, drag.mode, value + drag.grabOffset, timeline.fullDomain),
        timeline,
      )
    }
  }

  readonly onHandlePointerUp = (event: PointerEvent) => {
    const drag = this.drag
    if (!drag) return
    ;(event.currentTarget as Element).releasePointerCapture?.(event.pointerId)
    this.drag = undefined
    const timeline = this.host.model()?.timeline
    if (drag.mode === 'pan' && !drag.moved && timeline) {
      this.moveNearerEdge(drag.startValue, timeline)
      return
    }
    this.announceRange()
  }

  readonly onHandleKeyDown = (handle: TimelineHandle, event: KeyboardEvent) => {
    const timeline = this.host.model()?.timeline
    if (!timeline) return
    const { allX, fullDomain } = timeline
    const selection = this.host.brush() ?? timeline.selection
    const current = handle === 'start' ? selection[0] : selection[1]
    const found = allX.findIndex(value => value >= current)
    const index = found === -1 ? allX.length - 1 : found
    const page = Math.max(1, Math.round(allX.length * 0.1))
    let next: number | undefined
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        next = allX.find(value => value > current) ?? current
        break
      case 'ArrowLeft':
      case 'ArrowDown':
        next = [...allX].reverse().find(value => value < current) ?? current
        break
      case 'PageUp':
        next = Math.max(current, allX[Math.min(allX.length - 1, index + page)] ?? current)
        break
      case 'PageDown':
        next = Math.min(current, allX[Math.max(0, index - page)] ?? current)
        break
      case 'Home':
        next = handle === 'start' ? fullDomain[0] : selection[0]
        break
      case 'End':
        next = handle === 'start' ? selection[1] : fullDomain[1]
        break
      default:
        return
    }
    event.preventDefault()
    if (next === undefined) return
    this.commit(clampSelection(selection, handle, next, fullDomain), timeline)
    this.announceRange()
  }

  readonly reset = () => {
    this.host.setBrush(undefined)
    this.focusStart = true
    this.announceRange()
  }
}
