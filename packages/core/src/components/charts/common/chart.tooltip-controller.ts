export const TOOLTIP_HIDE_DELAY = 100

/** The screen position a chart tooltip follows, shared by every chart's hover state. */
export interface ChartTooltipAnchor {
  clientX: number
  clientY: number
  /** The focused grid cell when the keyboard drives the tooltip. */
  cell?: Element
  /** Screen radius around the anchor, the box the tooltip keeps clear of. */
  radius?: number
}

/**
 * Owns the timers of a chart tooltip: the delayed hide, the pointer move throttle and the scroll follow.
 * The component keeps the hover state and calls this from its handlers and `@Listen` methods.
 */
export class ChartTooltipController {
  private hideTimer?: ReturnType<typeof setTimeout>
  private moveFrame?: number
  private scrollFrame?: number
  private pendingMove?: { clientX: number; clientY: number; apply: (clientX: number, clientY: number) => void }

  constructor(
    private readonly onHide: () => void,
    private readonly hideDelay = TOOLTIP_HIDE_DELAY,
  ) {}

  /** Hides after a short delay, so the pointer can travel to the tooltip. Touch keeps the tooltip open. */
  scheduleHide = (event?: PointerEvent) => {
    if (event?.pointerType === 'touch') return
    clearTimeout(this.hideTimer)
    this.hideTimer = setTimeout(() => this.onHide(), this.hideDelay)
  }

  cancelHide = () => clearTimeout(this.hideTimer)

  /** Calls the latest `apply` with the latest pointer position, at most once per animation frame. */
  queueMove(clientX: number, clientY: number, apply: (clientX: number, clientY: number) => void) {
    this.cancelHide()
    this.pendingMove = { clientX, clientY, apply }
    if (this.moveFrame !== undefined) return
    this.moveFrame = requestAnimationFrame(() => {
      this.moveFrame = undefined
      const move = this.pendingMove
      this.pendingMove = undefined
      if (move) move.apply(move.clientX, move.clientY)
    })
  }

  /** Drops a queued pointer position and a pending hide, for a handler that applies the pointer itself. */
  dropMove() {
    this.cancelHide()
    this.pendingMove = undefined
  }

  /** Moves the tooltip with its anchor on the next frame while the page scrolls. */
  followAnchor(
    anchor: Element | undefined,
    getTooltip: () => HTMLElement | undefined,
    isCurrent: () => boolean,
    place: (clientX: number, clientY: number) => void,
  ) {
    const tooltip = getTooltip()
    if (!anchor?.isConnected || !tooltip || tooltip.hidden) return
    if (this.scrollFrame !== undefined) cancelAnimationFrame(this.scrollFrame)
    this.scrollFrame = requestAnimationFrame(() => {
      this.scrollFrame = undefined
      if (!getTooltip() || !isCurrent() || !anchor.isConnected) return
      const rect = anchor.getBoundingClientRect()
      place(rect.left + rect.width / 2, rect.top + rect.height / 2)
    })
  }

  destroy() {
    if (this.moveFrame !== undefined) cancelAnimationFrame(this.moveFrame)
    if (this.scrollFrame !== undefined) cancelAnimationFrame(this.scrollFrame)
    this.moveFrame = undefined
    this.scrollFrame = undefined
    this.pendingMove = undefined
    clearTimeout(this.hideTimer)
  }
}
