import { describe, expect, it, vi } from 'vitest'
import { ChartActiveController } from '../chart.active-controller'
import type { ChartActiveEntry } from '../chart.interfaces'

const setup = (external: ChartActiveEntry[] = []) => {
  const host = {
    active: [] as ChartActiveEntry[],
    dsActivateEventEmitter: { emit: vi.fn() },
    dsDeactivateEventEmitter: { emit: vi.fn() },
  }
  const controller = new ChartActiveController(host)
  controller.setExternal(external)
  const names = () => host.active.map(entry => entry.name)
  return { host, controller, names }
}

describe('ChartActiveController', () => {
  it('emits activate and deactivate once per change', () => {
    const { host, controller, names } = setup()
    controller.activate({ name: 'A' })
    controller.activate({ name: 'A' })
    expect(names()).toEqual(['A'])
    expect(host.dsActivateEventEmitter.emit).toHaveBeenCalledTimes(1)
    expect(host.dsActivateEventEmitter.emit).toHaveBeenCalledWith({ value: { name: 'A' }, entries: [{ name: 'A' }] })
    controller.deactivate({ name: 'A' })
    controller.deactivate({ name: 'A' })
    expect(names()).toEqual([])
    expect(host.dsDeactivateEventEmitter.emit).toHaveBeenCalledTimes(1)
  })

  it('never drops an entry set from outside', () => {
    const { controller, names } = setup([{ name: 'A' }])
    expect(names()).toEqual(['A'])
    controller.setPointer({ name: 'A' })
    controller.setPointer(undefined)
    controller.setKeyboard({ name: 'A' })
    controller.releaseKeyboard()
    controller.releaseLegend('A')
    expect(names()).toEqual(['A'])
  })

  it('keeps an entry the pointer still holds when keyboard focus leaves', () => {
    const { host, controller, names } = setup()
    controller.setKeyboard({ name: 'A' })
    controller.setPointer({ name: 'A' })
    controller.releaseKeyboard()
    expect(names()).toEqual(['A'])
    expect(host.dsDeactivateEventEmitter.emit).not.toHaveBeenCalled()
    controller.setPointer(undefined)
    expect(names()).toEqual([])
    expect(host.dsDeactivateEventEmitter.emit).toHaveBeenCalledTimes(1)
  })

  it('keeps an entry held by pointer and keyboard until both leave', () => {
    const { controller, names } = setup()
    controller.setPointer({ name: 'A' })
    controller.setKeyboard({ name: 'A' })
    controller.setPointer(undefined)
    expect(names()).toEqual(['A'])
    controller.releaseKeyboard()
    expect(names()).toEqual([])
  })

  it('keeps a keyboard entry when the pointer moves on', () => {
    const { controller, names } = setup()
    controller.setKeyboard({ name: 'A' })
    controller.setPointer({ name: 'A' })
    controller.setPointer({ name: 'B' })
    expect(names()).toEqual(['A', 'B'])
  })

  it('ends a legend highlight unless keyboard focus holds it', () => {
    const { controller, names } = setup()
    controller.activate({ name: 'A' })
    controller.releaseLegend('A')
    expect(names()).toEqual([])
    controller.setKeyboard({ name: 'B' })
    controller.releaseLegend('B')
    expect(names()).toEqual(['B'])
  })
})
