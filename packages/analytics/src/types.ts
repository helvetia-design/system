export type DsTrackingAction = 'click' | 'change' | 'open' | 'close' | 'toggle' | 'select' | 'navigate' | 'upload'

export interface DsTrackingRecord {
  action: DsTrackingAction
  /** Tag name of the emitting element, e.g. `ds-button`. */
  component: string
  /** Event name, e.g. `dsClick`. */
  eventName: string
  /** Nearest `data-tracking-id`. */
  trackingId: string
  /** All ids from outermost to nearest. */
  path: string[]
  /** Merged `data-tracking-*` attributes (dataset camelCase keys), without the id. Nearest wins. */
  context: Record<string, string>
  /** Only what a `pick` function returned. */
  data?: Record<string, unknown>
}

export type DsTrackingAdapter = (record: DsTrackingRecord) => void
