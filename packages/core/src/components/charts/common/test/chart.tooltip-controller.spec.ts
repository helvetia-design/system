import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ChartTooltipController, TOOLTIP_HIDE_DELAY } from '../chart.tooltip-controller'

let frames: Map<number, () => void>
let frameId: number
const runFrames = () => {
  const pending = [...frames.values()]
  frames.clear()
  pending.forEach(run => run())
}

beforeEach(() => {
  vi.useFakeTimers()
  frames = new Map()
  frameId = 0
  vi.stubGlobal('requestAnimationFrame', (run: () => void) => {
    frames.set(++frameId, run)
    return frameId
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id))
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const anchor = (connected = true) =>
  ({
    isConnected: connected,
    getBoundingClientRect: () => ({ left: 10, top: 20, width: 4, height: 8 }),
  }) as unknown as Element

describe('ChartTooltipController', () => {
  it('hides after the delay, and not when cancelled', () => {
    const onHide = vi.fn()
    const controller = new ChartTooltipController(onHide)
    controller.scheduleHide()
    vi.advanceTimersByTime(TOOLTIP_HIDE_DELAY - 1)
    expect(onHide).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(onHide).toHaveBeenCalledTimes(1)

    controller.scheduleHide()
    controller.cancelHide()
    vi.advanceTimersByTime(TOOLTIP_HIDE_DELAY)
    expect(onHide).toHaveBeenCalledTimes(1)
  })

  it('keeps the tooltip open when a touch pointer leaves', () => {
    const onHide = vi.fn()
    new ChartTooltipController(onHide).scheduleHide({ pointerType: 'touch' } as PointerEvent)
    vi.advanceTimersByTime(TOOLTIP_HIDE_DELAY)
    expect(onHide).not.toHaveBeenCalled()
  })

  it('applies only the latest pointer position, once per frame, and cancels a pending hide', () => {
    const onHide = vi.fn()
    const apply = vi.fn()
    const controller = new ChartTooltipController(onHide)
    controller.scheduleHide()
    const stale = vi.fn()
    controller.queueMove(1, 2, stale)
    controller.queueMove(3, 4, apply)
    expect(frames.size).toBe(1)
    runFrames()
    expect(stale).not.toHaveBeenCalled()
    expect(apply).toHaveBeenCalledTimes(1)
    expect(apply).toHaveBeenCalledWith(3, 4)
    vi.advanceTimersByTime(TOOLTIP_HIDE_DELAY)
    expect(onHide).not.toHaveBeenCalled()
  })

  it('drops a queued position on dropMove', () => {
    const apply = vi.fn()
    const controller = new ChartTooltipController(() => undefined)
    controller.queueMove(1, 2, apply)
    controller.dropMove()
    runFrames()
    expect(apply).not.toHaveBeenCalled()
  })

  it('cancels a pending hide on dropMove', () => {
    const onHide = vi.fn()
    const controller = new ChartTooltipController(onHide)
    controller.scheduleHide()
    controller.dropMove()
    vi.advanceTimersByTime(TOOLTIP_HIDE_DELAY)
    expect(onHide).not.toHaveBeenCalled()
  })

  it('places the tooltip at the center of its anchor on the next frame', () => {
    const place = vi.fn()
    const tooltip = { hidden: false } as HTMLElement
    const controller = new ChartTooltipController(() => undefined)
    controller.followAnchor(
      anchor(),
      () => tooltip,
      () => true,
      place,
    )
    runFrames()
    expect(place).toHaveBeenCalledWith(12, 24)
  })

  it('does not follow a hidden tooltip, a detached anchor or a hover that changed', () => {
    const place = vi.fn()
    const controller = new ChartTooltipController(() => undefined)
    controller.followAnchor(
      anchor(),
      () => ({ hidden: true }) as HTMLElement,
      () => true,
      place,
    )
    controller.followAnchor(
      anchor(false),
      () => ({ hidden: false }) as HTMLElement,
      () => true,
      place,
    )
    controller.followAnchor(
      undefined,
      () => ({ hidden: false }) as HTMLElement,
      () => true,
      place,
    )
    expect(frames.size).toBe(0)
    controller.followAnchor(
      anchor(),
      () => ({ hidden: false }) as HTMLElement,
      () => false,
      place,
    )
    runFrames()
    expect(place).not.toHaveBeenCalled()
  })

  it('cancels every timer and frame on destroy', () => {
    const onHide = vi.fn()
    const apply = vi.fn()
    const controller = new ChartTooltipController(onHide)
    controller.queueMove(1, 2, apply)
    controller.followAnchor(
      anchor(),
      () => ({ hidden: false }) as HTMLElement,
      () => true,
      apply,
    )
    controller.scheduleHide()
    controller.destroy()
    expect(frames.size).toBe(0)
    vi.advanceTimersByTime(TOOLTIP_HIDE_DELAY)
    expect(onHide).not.toHaveBeenCalled()
  })
})
