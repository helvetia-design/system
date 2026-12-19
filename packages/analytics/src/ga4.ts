import type { DsTrackingAdapter } from './types'

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

const MAX = 100 // GA4 cuts parameter values at 100 characters
const snake = (s: string) => s.replace(/[A-Z]/g, c => `_${c.toLowerCase()}`)
const cut = (v: unknown) => (typeof v === 'string' ? v.slice(0, MAX) : v)

/**
 * Pushes `{ event: 'ds_<action>', ds_* }` to `window.dataLayer` (Google Tag Manager).
 * `gtag: true` calls `gtag('event', …)` instead and falls back to `dataLayer` without it.
 */
export function ga4({ gtag = false }: { gtag?: boolean } = {}): DsTrackingAdapter {
  return record => {
    const { action, component, trackingId, path, context, data } = record
    const params: Record<string, unknown> = {}
    for (const [k, v] of Object.entries({ ...context, ...data })) params[`ds_${snake(k)}`] = cut(v)
    // Reserved keys last, so context or data cannot overwrite them.
    Object.assign(params, {
      ds_component: component,
      ds_tracking_id: cut(trackingId),
      ds_path: cut(path.join('>')),
    })
    const name = `ds_${action}`
    if (gtag && typeof window.gtag === 'function') window.gtag('event', name, params)
    else (window.dataLayer = window.dataLayer || []).push({ event: name, ...params })
  }
}
