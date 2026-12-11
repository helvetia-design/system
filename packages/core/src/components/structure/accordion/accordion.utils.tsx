import { h, type EventEmitter } from '@stencil/core'
import { hasValue, motionDurationMs, prefersReducedMotion } from '@utils'
import type { AccordionMarker, AccordionToggle, AccordionToggleDetail } from './accordion.interfaces'

/**
 * Behavior shared by `ds-accordion` and `ds-accordion-list`.
 * Plain helpers, no base class: both components keep their own props, events and render.
 */

// One counter for both tags: the group listener tells "self" from "other" by id.
let accordionIds = 1
export const createAccordionId = () => `ds-accordion-${accordionIds++}`

/** `true` when an open accordion has to close because another one of its group opened. */
export const shouldCloseForGroup = (self: { id: string; group: string; open: boolean }, event: AccordionToggle) => {
  const { id, group } = event.detail
  if (id === self.id) return false
  // ungrouped accordions are ignored
  if (!hasValue(self.group) || group !== self.group) return false
  return self.open
}

/** `true` when the click hit a nested interactive element of the summary, which must not toggle. */
export const isNestedInteractiveClick = (event: MouseEvent) => {
  const target = event.target as HTMLElement
  const interactiveElement = target.closest('a, button, input, ds-toggle, ds-checkbox')
  return !!interactiveElement && interactiveElement !== (event.currentTarget as HTMLElement)
}

export const emitToggle = (
  emitters: {
    dsToggle: EventEmitter<AccordionToggleDetail>
    dsOpened: EventEmitter<AccordionToggleDetail>
    dsClosed: EventEmitter<AccordionToggleDetail>
  },
  detail: AccordionToggleDetail,
) => {
  emitters.dsToggle.emit(detail)
  if (detail.open) emitters.dsOpened.emit(detail)
  else emitters.dsClosed.emit(detail)
}

const markerIconName = (marker: AccordionMarker | undefined, open: boolean) => {
  if (marker === 'plus') return 'plus'
  if (marker === 'plus-minus') return open ? 'minus' : 'plus'
  return 'caret-down'
}

export const renderMarker = (marker: AccordionMarker | undefined, open: boolean) => (
  <ds-icon
    id="marker"
    part="marker"
    class={{
      'has-marker-caret': marker !== 'plus' && marker !== 'plus-minus',
      'has-marker-plus': marker === 'plus' || (marker === 'plus-minus' && !open),
      'has-marker-minus': marker === 'plus-minus' && open,
    }}
    name={markerIconName(marker, open)}
  ></ds-icon>
)

/** Whether a toggle starts the expand transition. Under reduced motion or a 0 duration no `transitionend` fires to clear the flag. */
export const startsExpandTransition = (animated: boolean, el: Element) =>
  !!animated && !prefersReducedMotion() && motionDurationMs(el, 'moderate') > 0

/** `true` when the event is the content's own transition, not one bubbled up from slotted content. */
export const isOwnContentTransition = (event: TransitionEvent) => event.target === event.currentTarget
