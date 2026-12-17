import { DEFAULT_EVENT_MAP, FIELD_COMPONENTS } from './event-map'
import type { DsTrackingAction, DsTrackingAdapter, DsTrackingRecord } from './types'

export type { DsTrackingAction, DsTrackingAdapter, DsTrackingRecord } from './types'
export { DEFAULT_EVENT_MAP } from './event-map'

export interface TrackDsEventsOptions {
  adapters: DsTrackingAdapter[]
  /** `false` switches an event off, an action remaps it, an unknown name adds it. */
  events?: Partial<Record<string, DsTrackingAction | false>>
  /**
   * Opt-in values per event. The consumer owns the privacy review.
   * shortcut: `detail` is `any`, not typed from core; type it when a consumer asks.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  pick?: Partial<Record<string, (detail: any) => Record<string, unknown>>>
}

const ID = 'data-tracking-id'
const PREFIX = 'data-tracking-'

/** True for a node inside the shadow root of a `ds-*` component (its own internals). */
const isDsInternal = (node: Node): boolean => {
  const root = node.getRootNode()
  return root instanceof ShadowRoot && root.host.localName.startsWith('ds-')
}

const camel = (s: string) => s.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase())

/**
 * Listens to ds* events on `document` (capture phase) and passes one record per tracked
 * interaction to every adapter. Only elements with, or below an ancestor with, `data-tracking-id`
 * are tracked. Returns a function that removes all listeners.
 */
export function trackDsEvents({ adapters, events = {}, pick = {} }: TrackDsEventsOptions): () => void {
  if (typeof document === 'undefined') return () => {}

  const map: Record<string, DsTrackingAction> = { ...DEFAULT_EVENT_MAP }
  for (const [name, action] of Object.entries(events)) {
    if (action === false) delete map[name]
    else if (action) map[name] = action
  }

  const handler = (event: Event) => {
    const action = map[event.type]
    const path = event.composedPath()
    const origin = path[0]
    // An event from inside another ds-* component's shadow root is that component's own business.
    if (!action || !(origin instanceof Element) || isDsInternal(origin)) return
    if (event.type === 'dsClick' && events['dsClick'] == null && FIELD_COMPONENTS.has(origin.localName)) return

    // Light-DOM chain, origin outward: ds-internal shadow nodes are dropped, slotted children keep
    // the ancestors they have in the page. App shadow roots stay in.
    const chain = path.filter((n): n is Element => n instanceof Element && !isDsInternal(n))
    const ids: string[] = []
    const context: Record<string, string> = {}
    for (const el of chain) {
      const id = el.getAttribute(ID)
      if (id) ids.unshift(id)
      for (const { name, value } of Array.from(el.attributes)) {
        if (name.startsWith(PREFIX) && name !== ID) context[camel(name.slice(PREFIX.length))] ??= value
      }
    }
    if (!ids.length) return

    const record: DsTrackingRecord = {
      action,
      component: origin.localName,
      eventName: event.type,
      trackingId: ids[ids.length - 1],
      path: ids,
      context,
    }
    const data = pick[event.type]?.((event as CustomEvent).detail)
    if (data) record.data = data
    for (const adapter of adapters) {
      try {
        adapter(record)
      } catch (error) {
        // One broken adapter must not starve the others or break the page's event handling.
        console.error('[ds-analytics] adapter failed', error)
      }
    }
  }

  const names = Object.keys(map)
  for (const name of names) document.addEventListener(name, handler, true)
  return () => names.forEach(name => document.removeEventListener(name, handler, true))
}
