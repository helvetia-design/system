import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_EVENT_MAP, trackDsEvents } from './index'
import type { DsTrackingRecord } from './types'

let stop: () => void
let records: DsTrackingRecord[]
const start = (opts: Partial<Parameters<typeof trackDsEvents>[0]> = {}) => {
  stop = trackDsEvents({ adapters: [r => records.push(r)], ...opts })
}
const fire = (el: Element, name: string, detail?: unknown) =>
  el.dispatchEvent(new CustomEvent(name, { bubbles: true, composed: true, detail }))

beforeEach(() => {
  records = []
  document.body.innerHTML = ''
})
afterEach(() => stop?.())

describe('default map', () => {
  it('only lists events that still exist in core', () => {
    const dts = readFileSync(resolve(process.cwd(), '../core/src/components.d.ts'), 'utf8')
    for (const name of Object.keys(DEFAULT_EVENT_MAP)) expect(dts, name).toContain(`"${name}"`)
  })
})

describe('trackDsEvents', () => {
  it('keeps calling the other adapters when one throws', () => {
    document.body.innerHTML = '<ds-button data-tracking-id="cta"></ds-button>'
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    stop = trackDsEvents({
      adapters: [
        () => {
          throw new Error('boom')
        },
        r => records.push(r),
      ],
    })
    fire(document.querySelector('ds-button')!, 'dsClick')
    expect(records).toHaveLength(1)
    expect(error).toHaveBeenCalledOnce()
    error.mockRestore()
  })

  it('records nothing without data-tracking-id', () => {
    document.body.innerHTML = '<ds-button></ds-button>'
    start()
    fire(document.querySelector('ds-button')!, 'dsClick')
    expect(records).toEqual([])
  })

  it('merges path and context, nearest wins', () => {
    document.body.innerHTML = `<section data-tracking-id="hero" data-tracking-area="top" data-tracking-foo-bar="a">
      <ds-button data-tracking-id="cta" data-tracking-area="inner"></ds-button></section>`
    start()
    fire(document.querySelector('ds-button')!, 'dsClick')
    expect(records).toEqual([
      {
        action: 'click',
        component: 'ds-button',
        eventName: 'dsClick',
        trackingId: 'cta',
        path: ['hero', 'cta'],
        context: { area: 'inner', fooBar: 'a' },
      },
    ])
  })

  it('ignores events outside the allowlist', () => {
    document.body.innerHTML = '<ds-input data-tracking-id="x"></ds-input>'
    start()
    for (const n of ['dsFocus', 'dsBlur', 'dsInput', 'dsKeyPress', 'dsWillUpdate', 'dsDidLoad']) {
      fire(document.querySelector('ds-input')!, n)
    }
    expect(records).toEqual([])
  })

  it('skips field dsClick unless asked for, keeps dsChange', () => {
    document.body.innerHTML = '<div data-tracking-id="form"><ds-input></ds-input></div>'
    start()
    const input = document.querySelector('ds-input')!
    fire(input, 'dsClick')
    fire(input, 'dsChange', { value: 'secret' })
    expect(records.map(r => r.eventName)).toEqual(['dsChange'])
    expect(records[0].data).toBeUndefined()
    expect(JSON.stringify(records)).not.toContain('secret')
  })

  it('skips events from inside a ds-* shadow root, tracks the host', () => {
    document.body.innerHTML = '<ds-card data-tracking-id="card"></ds-card>'
    const card = document.querySelector('ds-card')!
    const inner = card.attachShadow({ mode: 'open' }).appendChild(document.createElement('ds-button'))
    start()
    fire(inner, 'dsClick')
    expect(records).toEqual([])
    fire(card, 'dsClick')
    expect(records.map(r => r.component)).toEqual(['ds-card'])
  })

  it('keeps ancestor ids for a slotted child of a ds-* component', () => {
    document.body.innerHTML = `<div data-tracking-id="page"><ds-card><ds-button></ds-button></ds-card></div>`
    const card = document.querySelector('ds-card')!
    const slot = card.attachShadow({ mode: 'open' }).appendChild(document.createElement('slot'))
    expect(slot).toBeTruthy()
    start()
    fire(document.querySelector('ds-button')!, 'dsClick')
    expect(records[0]).toMatchObject({ component: 'ds-button', path: ['page'] })
  })

  it('tracks a ds-* inside an app shadow root, with the id on the app host', () => {
    document.body.innerHTML = '<my-app data-tracking-id="app"></my-app>'
    const root = document.querySelector('my-app')!.attachShadow({ mode: 'open' })
    const btn = root.appendChild(document.createElement('ds-button'))
    start()
    fire(btn, 'dsClick')
    expect(records[0]).toMatchObject({ component: 'ds-button', path: ['app'] })
  })

  it('survives stopPropagation by the app (capture phase)', () => {
    document.body.innerHTML = '<ds-button data-tracking-id="b"></ds-button>'
    const b = document.querySelector('ds-button')!
    b.addEventListener('dsClick', e => e.stopPropagation())
    start()
    fire(b, 'dsClick')
    expect(records).toHaveLength(1)
  })

  it('supports events: off, remap, add', () => {
    document.body.innerHTML = '<ds-x data-tracking-id="x"></ds-x>'
    start({ events: { dsChange: false, dsClick: 'select', dsIncrease: 'change' } })
    const x = document.querySelector('ds-x')!
    fire(x, 'dsChange')
    fire(x, 'dsClick')
    fire(x, 'dsIncrease')
    expect(records.map(r => r.action)).toEqual(['select', 'change'])
  })

  it('adds only what pick returns', () => {
    document.body.innerHTML = '<ds-tabs data-tracking-id="t"></ds-tabs>'
    start({ pick: { dsTabSelect: d => ({ tab: d.name }) } })
    fire(document.querySelector('ds-tabs')!, 'dsTabSelect', { name: 'a', other: 1 })
    expect(records[0].data).toEqual({ tab: 'a' })
  })

  it('stop() removes all listeners', () => {
    document.body.innerHTML = '<ds-button data-tracking-id="b"></ds-button>'
    start()
    stop()
    fire(document.querySelector('ds-button')!, 'dsClick')
    expect(records).toEqual([])
  })

  it('does nothing without document', () => {
    vi.stubGlobal('document', undefined)
    expect(trackDsEvents({ adapters: [] })()).toBeUndefined()
    vi.unstubAllGlobals()
  })
})
