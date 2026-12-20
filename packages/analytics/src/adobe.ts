import type { DsTrackingAdapter } from './types'

declare global {
  interface Window {
    adobeDataLayer?: unknown[]
  }
}

/** Pushes `{ event: 'ds:<action>', eventInfo }` to the Adobe Client Data Layer. */
export function adobeDataLayer(): DsTrackingAdapter {
  return record => {
    const { action, component, trackingId, path, context, data } = record
    // Reserved keys last, so a `data-tracking-component` attribute cannot overwrite them.
    const eventInfo = { ...context, ...data, component, trackingId, path }
    // Creating the array first is the documented way to push before the data layer script loads.
    ;(window.adobeDataLayer = window.adobeDataLayer || []).push({ event: `ds:${action}`, eventInfo })
  }
}
