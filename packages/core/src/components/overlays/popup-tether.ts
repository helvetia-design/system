import type { LimitShiftOptions } from '@floating-ui/dom'

/** Panel corner radius in px — the arrow keeps out of the rounded corner. */
export const cornerRadius = (panel: HTMLElement): number =>
  Number.parseFloat(getComputedStyle(panel).borderTopLeftRadius) || 0

/**
 * limitShift offset: the panel stops sliding while the trigger's centre is still beside the straight edge,
 * so the arrow always points at the trigger and never lands on the rounded corner.
 */
export const tetherOffset =
  (panel: HTMLElement, arrowEl?: HTMLElement): LimitShiftOptions['offset'] =>
  ({ rects, placement }) => {
    const vertical = placement.startsWith('top') || placement.startsWith('bottom')
    const triggerSize = vertical ? rects.reference.width : rects.reference.height
    return triggerSize / 2 + cornerRadius(panel) + (arrowEl?.offsetWidth ?? 0) / 2
  }
