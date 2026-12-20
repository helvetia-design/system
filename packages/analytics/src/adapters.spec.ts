import { afterEach, describe, expect, it, vi } from 'vitest'
import { adobeDataLayer } from './adobe'
import { ga4 } from './ga4'
import type { DsTrackingRecord } from './types'

const record: DsTrackingRecord = {
  action: 'click',
  component: 'ds-button',
  eventName: 'dsClick',
  trackingId: 'cta',
  path: ['hero', 'cta'],
  context: { area: 'top', component: 'evil' },
  data: { tab: 'a' },
}

afterEach(() => {
  delete window.adobeDataLayer
  delete window.dataLayer
  delete window.gtag
})

describe('adobeDataLayer', () => {
  it('creates the array and pushes, reserved keys win', () => {
    adobeDataLayer()(record)
    expect(window.adobeDataLayer).toEqual([
      {
        event: 'ds:click',
        eventInfo: { area: 'top', tab: 'a', component: 'ds-button', trackingId: 'cta', path: ['hero', 'cta'] },
      },
    ])
  })
})

describe('ga4', () => {
  const expected = {
    event: 'ds_click',
    ds_area: 'top',
    ds_tab: 'a',
    ds_component: 'ds-button',
    ds_tracking_id: 'cta',
    ds_path: 'hero>cta',
  }

  it('pushes snake_case params to dataLayer', () => {
    ga4()({ ...record, context: { area: 'top' } })
    expect(window.dataLayer).toEqual([expected])
  })

  it('snake-cases camelCase context keys and cuts values at 100 characters', () => {
    ga4()({ ...record, context: { fooBar: 'x'.repeat(150) }, data: undefined })
    expect(window.dataLayer![0]).toMatchObject({ ds_foo_bar: 'x'.repeat(100) })
  })

  it('uses gtag when asked, falls back to dataLayer without it', () => {
    const gtag = vi.fn()
    window.gtag = gtag
    ga4({ gtag: true })({ ...record, context: { area: 'top' } })
    const { event, ...params } = expected
    expect(gtag).toHaveBeenCalledWith('event', event, params)

    delete window.gtag
    ga4({ gtag: true })({ ...record, context: { area: 'top' } })
    expect(window.dataLayer).toEqual([expected])
  })
})
