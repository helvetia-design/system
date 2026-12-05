import { describe, expect, test, vi } from 'vitest'
import type { DsBreakpoints } from '@helvetia-design/core'
import { DsBreakpointsService } from './breakpoints.service'

const all = (v: boolean): DsBreakpoints => ({
  md: v,
  lg: v,
  xl: v,
  mobile: v,
  tablet: v,
  touch: v,
  desktop: v,
  desktopLg: v,
  desktopXl: v,
  desktop2Xl: v,
})

const create = (initial: DsBreakpoints) => {
  const attach = vi.fn()
  const detach = vi.fn()
  const service = new DsBreakpointsService({ toObject: () => initial } as never, { attach, detach } as never)
  return { service, attach, detach }
}

describe('DsBreakpointsService', () => {
  test('exposes md/lg/xl and the deprecated signals from the initial state', () => {
    const { service } = create({ ...all(false), md: true, tablet: true, mobile: true })
    expect([service.md(), service.lg(), service.xl()]).toEqual([true, false, false])
    expect([service.tablet(), service.mobile(), service.desktop()]).toEqual([true, true, false])
  })

  test('listenToBreakpoint updates every signal', () => {
    const { service } = create(all(false))
    service.listenToBreakpoint(all(true))
    expect([service.md(), service.lg(), service.xl()]).toEqual([true, true, true])
    expect([
      service.mobile(),
      service.tablet(),
      service.touch(),
      service.desktop(),
      service.desktopLg(),
      service.desktopXl(),
      service.desktop2Xl(),
    ]).toEqual(Array(7).fill(true))
    expect(service.state()).toEqual(all(true))
  })

  test('attaches on construct, detaches on destroy', () => {
    const { service, attach, detach } = create(all(false))
    expect(attach).toHaveBeenCalledWith(service)
    service.ngOnDestroy()
    expect(detach).toHaveBeenCalledWith(service)
  })
})
