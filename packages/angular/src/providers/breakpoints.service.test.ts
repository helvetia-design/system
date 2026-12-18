import { describe, expect, test, vi } from 'vitest'
import type { DsBreakpoints } from '@helvetia-design/core'
import { DsBreakpointsService } from './breakpoints.service'

const all = (v: boolean): DsBreakpoints => ({
  md: v,
  lg: v,
  xl: v,
})

const create = (initial: DsBreakpoints) => {
  const attach = vi.fn()
  const detach = vi.fn()
  const service = new DsBreakpointsService({ toObject: () => initial } as never, { attach, detach } as never)
  return { service, attach, detach }
}

describe('DsBreakpointsService', () => {
  test('exposes md/lg/xl from the initial state', () => {
    const { service } = create({ ...all(false), md: true })
    expect([service.md(), service.lg(), service.xl()]).toEqual([true, false, false])
  })

  test('listenToBreakpoint updates every signal', () => {
    const { service } = create(all(false))
    service.listenToBreakpoint(all(true))
    expect([service.md(), service.lg(), service.xl()]).toEqual([true, true, true])
    expect(service.state()).toEqual(all(true))
  })

  test('attaches on construct, detaches on destroy', () => {
    const { service, attach, detach } = create(all(false))
    expect(attach).toHaveBeenCalledWith(service)
    service.ngOnDestroy()
    expect(detach).toHaveBeenCalledWith(service)
  })
})
