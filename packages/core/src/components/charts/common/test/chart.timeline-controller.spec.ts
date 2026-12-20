import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildSeriesModel, type SeriesModel, type SeriesModelInput } from '../chart.series-model'
import { ChartTimelineController, type ChartTimelineHost } from '../chart.timeline-controller'
import type { TimelineSelection } from '../chart-timeline'
import type { ChartSeries } from '../chart.interfaces'

const input = (overrides: Partial<SeriesModelInput> = {}): SeriesModelInput => ({
  width: 600,
  height: 400,
  results: [
    {
      name: 'A',
      series: [
        { name: 1, value: 10 },
        { name: 2, value: 30 },
        { name: 3, value: 20 },
      ],
    },
  ],
  xScaleType: 'auto',
  timeline: false,
  timelineHeight: 48,
  referenceLines: [],
  autoScale: false,
  xAxis: true,
  yAxis: true,
  roundDomains: 'y',
  trimXAxisTicks: true,
  trimYAxisTicks: true,
  maxXAxisTickLength: 16,
  maxYAxisTickLength: 16,
  rotateXAxisTicks: true,
  wrapTicks: false,
  locale: 'de-CH',
  tickFontSize: 14,
  measureText: text => text.length * 8,
  palette: ['#000001', '#000002', '#000003'],
  resolvedSchemeColors: ['#000001', '#000002', '#000003'],
  schemeType: 'ordinal',
  curve: 'linear',
  gradientId: 'gradient',
  tryFormat: (_label, formatter, argument) => String(formatter(argument)),
  log: () => undefined,
  metricsVersion: 0,
  ...overrides,
})
const results: ChartSeries[] = [
  {
    name: 'A',
    series: Array.from({ length: 10 }, (_, index) => ({ name: index + 1, value: index * 3 })),
  },
]

interface SetupOptions {
  svgRect?: { left: number; width: number }
  overrides?: Partial<SeriesModelInput>
}

const setup = (
  initialBrush?: TimelineSelection,
  { svgRect = { left: 0, width: 600 }, overrides }: SetupOptions = {},
) => {
  let brush = initialBrush
  const build = () => buildSeriesModel(input({ results, timeline: true, ...overrides, brush }), () => '')
  let model: SeriesModel = build()
  const setBrush = vi.fn((next: TimelineSelection | undefined) => {
    brush = next
    model = build()
  })
  const announce = vi.fn()
  const rangeMessage = vi.fn((from: number, to: number) => `${from}-${to}`)
  const svg = {
    getBoundingClientRect: () => ({
      left: svgRect.left,
      top: 0,
      width: svgRect.width,
      height: 400,
      right: svgRect.left + svgRect.width,
      bottom: 400,
    }),
  } as SVGElement
  const host: ChartTimelineHost = {
    model: () => model,
    svg: () => svg,
    brush: () => brush,
    setBrush,
    rangeMessage,
    announce,
  }
  const controller = new ChartTimelineController(host)
  const xAt = (value: number) => {
    const { plotLeft, plotWidth } = model
    const [from, to] = model.timeline!.fullDomain
    return plotLeft + ((value - from) / (to - from)) * plotWidth
  }
  return { controller, setBrush, announce, rangeMessage, xAt, getBrush: () => brush }
}

const pointerEvent = (clientX: number) => {
  const target = { setPointerCapture: vi.fn(), releasePointerCapture: vi.fn() }
  return { clientX, pointerId: 1, currentTarget: target } as unknown as PointerEvent & { currentTarget: typeof target }
}

const keyEvent = (key: string) => ({ key, preventDefault: vi.fn() }) as unknown as KeyboardEvent

describe('ChartTimelineController', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('keyboard on the handles', () => {
    it('moves the start handle to the next and previous x value with the arrows', () => {
      const { controller, getBrush } = setup([3, 6])
      controller.onHandleKeyDown('start', keyEvent('ArrowRight'))
      expect(getBrush()).toEqual([4, 6])
      controller.onHandleKeyDown('start', keyEvent('ArrowLeft'))
      controller.onHandleKeyDown('start', keyEvent('ArrowLeft'))
      expect(getBrush()).toEqual([2, 6])
    })

    it('treats ArrowUp like ArrowRight and ArrowDown like ArrowLeft', () => {
      const { controller, getBrush } = setup([3, 6])
      controller.onHandleKeyDown('end', keyEvent('ArrowUp'))
      expect(getBrush()).toEqual([3, 7])
      controller.onHandleKeyDown('end', keyEvent('ArrowDown'))
      expect(getBrush()).toEqual([3, 6])
    })

    it('never moves the start handle past the end handle', () => {
      const { controller, getBrush } = setup([3, 4])
      controller.onHandleKeyDown('start', keyEvent('ArrowRight'))
      controller.onHandleKeyDown('start', keyEvent('ArrowRight'))
      expect(getBrush()).toEqual([4, 4])
    })

    it('moves Home and End to the domain edge or the other handle', () => {
      const { controller, getBrush } = setup([3, 6])
      controller.onHandleKeyDown('start', keyEvent('Home'))
      expect(getBrush()).toEqual([1, 6])
      controller.onHandleKeyDown('start', keyEvent('End'))
      expect(getBrush()).toEqual([6, 6])
      controller.onHandleKeyDown('end', keyEvent('End'))
      expect(getBrush()).toEqual([6, 10])
      controller.onHandleKeyDown('end', keyEvent('Home'))
      expect(getBrush()).toEqual([6, 6])
    })

    it('moves PageUp and PageDown by ten percent of the x values', () => {
      const { controller, getBrush } = setup([3, 6])
      controller.onHandleKeyDown('start', keyEvent('PageUp'))
      expect(getBrush()).toEqual([4, 6])
      controller.onHandleKeyDown('start', keyEvent('PageDown'))
      controller.onHandleKeyDown('start', keyEvent('PageDown'))
      expect(getBrush()).toEqual([2, 6])
    })

    it('prevents the default of a handled key', () => {
      const { controller } = setup([3, 6])
      const event = keyEvent('ArrowRight')
      controller.onHandleKeyDown('start', event)
      expect(event.preventDefault).toHaveBeenCalled()
    })

    it('does nothing and keeps the default for an unknown key', () => {
      const { controller, setBrush, announce } = setup([3, 6])
      const event = keyEvent('a')
      controller.onHandleKeyDown('start', event)
      vi.advanceTimersByTime(1000)
      expect(event.preventDefault).not.toHaveBeenCalled()
      expect(setBrush).not.toHaveBeenCalled()
      expect(announce).not.toHaveBeenCalled()
    })

    describe('with an x domain wider than the data', () => {
      const overrides = { xScaleMin: -2, xScaleMax: 12 }

      it.each(['ArrowRight', 'ArrowUp', 'PageUp'])('keeps the end handle at the domain end on %s', key => {
        const { controller, getBrush } = setup(undefined, { overrides })
        controller.onHandleKeyDown('end', keyEvent(key))
        expect(getBrush()).toBeUndefined()
      })

      it.each(['ArrowLeft', 'ArrowDown', 'PageDown'])('keeps the start handle at the domain start on %s', key => {
        const { controller, getBrush } = setup(undefined, { overrides })
        controller.onHandleKeyDown('start', keyEvent(key))
        expect(getBrush()).toBeUndefined()
      })

      it('moves the end handle from the domain end to the last x value on ArrowLeft', () => {
        const { controller, getBrush } = setup(undefined, { overrides })
        controller.onHandleKeyDown('end', keyEvent('ArrowLeft'))
        expect(getBrush()).toEqual([-2, 10])
      })
    })
  })

  describe('track pointer', () => {
    it('moves the start handle when the pointer lands nearer to it', () => {
      const { controller, xAt, getBrush } = setup([3, 6])
      controller.onTrackPointerDown(pointerEvent(xAt(2)))
      expect(getBrush()?.[0]).toBeCloseTo(2)
      expect(getBrush()?.[1]).toBe(6)
    })

    it('moves the end handle when the pointer lands nearer to it', () => {
      const { controller, xAt, getBrush } = setup([3, 6])
      controller.onTrackPointerDown(pointerEvent(xAt(9)))
      expect(getBrush()?.[0]).toBe(3)
      expect(getBrush()?.[1]).toBeCloseTo(9)
    })

    it('clamps a pointer beyond the track to the domain', () => {
      const { controller, getBrush } = setup([3, 6])
      controller.onTrackPointerDown(pointerEvent(599))
      expect(getBrush()?.[1]).toBeCloseTo(10, 0)
    })

    it('maps the pointer on an svg that renders at half the model width and off the left edge', () => {
      const { controller, xAt, getBrush } = setup([3, 6], { svgRect: { left: 40, width: 300 } })
      controller.onTrackPointerDown(pointerEvent(40 + xAt(2) / 2))
      expect(getBrush()?.[0]).toBeCloseTo(2)
      expect(getBrush()?.[1]).toBe(6)
    })

    it('ignores a pointer down while the svg has no width', () => {
      const { controller, xAt, setBrush } = setup([3, 6], { svgRect: { left: 0, width: 0 } })
      controller.onTrackPointerDown(pointerEvent(xAt(2)))
      expect(setBrush).not.toHaveBeenCalled()
    })
  })

  describe('drag', () => {
    it('drags the start handle without a jump to the pointer', () => {
      const { controller, xAt, getBrush } = setup([3, 6])
      controller.onHandlePointerDown('start', pointerEvent(xAt(3) + 4))
      controller.onHandlePointerMove(pointerEvent(xAt(2) + 4))
      expect(getBrush()?.[0]).toBeCloseTo(2)
      expect(getBrush()?.[1]).toBe(6)
    })

    it('ignores a movement within the 3px threshold', () => {
      const { controller, xAt, setBrush } = setup([3, 6])
      controller.onHandlePointerDown('start', pointerEvent(xAt(3)))
      controller.onHandlePointerMove(pointerEvent(xAt(3) - 3))
      expect(setBrush).not.toHaveBeenCalled()
      controller.onHandlePointerMove(pointerEvent(xAt(3) - 4))
      expect(setBrush).toHaveBeenCalledTimes(1)
    })

    it('pans the selection and keeps its width', () => {
      const { controller, xAt, getBrush } = setup([3, 6])
      controller.onSelectionPointerDown(pointerEvent(xAt(4.5)))
      controller.onHandlePointerMove(pointerEvent(xAt(5.5)))
      expect(getBrush()?.[0]).toBeCloseTo(4)
      expect(getBrush()?.[1]).toBeCloseTo(7)
    })

    it('stops a pan at the domain end', () => {
      const { controller, xAt, getBrush } = setup([3, 6])
      controller.onSelectionPointerDown(pointerEvent(xAt(4.5)))
      controller.onHandlePointerMove(pointerEvent(xAt(9.5)))
      expect(getBrush()?.[0]).toBeCloseTo(7)
      expect(getBrush()?.[1]).toBeCloseTo(10)
    })

    it('ignores a move without a drag', () => {
      const { controller, xAt, setBrush } = setup([3, 6])
      controller.onHandlePointerMove(pointerEvent(xAt(5)))
      expect(setBrush).not.toHaveBeenCalled()
    })

    it('captures the pointer on down and releases it on up', () => {
      const { controller, xAt } = setup([3, 6])
      const down = pointerEvent(xAt(3))
      controller.onHandlePointerDown('start', down)
      expect(down.currentTarget.setPointerCapture).toHaveBeenCalledWith(1)
      const up = pointerEvent(xAt(3))
      controller.onHandlePointerUp(up)
      expect(up.currentTarget.releasePointerCapture).toHaveBeenCalledWith(1)
    })

    it('moves the nearer edge on a click on the selection without movement', () => {
      const { controller, xAt, getBrush } = setup([3, 6])
      controller.onSelectionPointerDown(pointerEvent(xAt(5)))
      controller.onHandlePointerUp(pointerEvent(xAt(5)))
      expect(getBrush()?.[0]).toBe(3)
      expect(getBrush()?.[1]).toBeCloseTo(5)
    })

    it('announces the range once after a drag', () => {
      const { controller, xAt, announce } = setup([3, 6])
      controller.onHandlePointerDown('end', pointerEvent(xAt(6)))
      controller.onHandlePointerMove(pointerEvent(xAt(7)))
      controller.onHandlePointerUp(pointerEvent(xAt(7)))
      vi.advanceTimersByTime(500)
      expect(announce).toHaveBeenCalledTimes(1)
    })
  })

  describe('full domain', () => {
    it('sets the brush to undefined when the selection covers the full domain', () => {
      const { controller, getBrush } = setup([3, 10])
      controller.onHandleKeyDown('start', keyEvent('Home'))
      expect(getBrush()).toBeUndefined()
    })

    it('sets the brush to undefined when a drag reaches both domain ends', () => {
      const { controller, xAt, getBrush } = setup([1, 6])
      controller.onHandlePointerDown('end', pointerEvent(xAt(6)))
      controller.onHandlePointerMove(pointerEvent(xAt(12)))
      expect(getBrush()).toBeUndefined()
    })
  })

  describe('reset and focus', () => {
    it('clears the brush', () => {
      const { controller, getBrush } = setup([3, 6])
      controller.reset()
      expect(getBrush()).toBeUndefined()
    })

    it('focuses the start thumb once after the next render', () => {
      const { controller } = setup([3, 6])
      const focus = vi.fn()
      const querySelector = vi.fn(() => ({ focus }))
      const root = { querySelector } as unknown as ShadowRoot
      controller.afterRender(root, 'ds-line-chart')
      expect(focus).not.toHaveBeenCalled()
      controller.reset()
      controller.afterRender(root, 'ds-line-chart')
      expect(querySelector).toHaveBeenCalledWith('.ds-line-chart__timeline-thumb[data-handle="start"]')
      expect(focus).toHaveBeenCalledTimes(1)
      controller.afterRender(root, 'ds-line-chart')
      expect(focus).toHaveBeenCalledTimes(1)
    })

    it('does not throw without a shadow root', () => {
      const { controller } = setup([3, 6])
      controller.reset()
      expect(() => controller.afterRender(null, 'ds-line-chart')).not.toThrow()
    })
  })

  describe('announcement', () => {
    it('announces the range 500 ms after the last change', () => {
      const { controller, announce, rangeMessage } = setup([3, 6])
      controller.onHandleKeyDown('start', keyEvent('ArrowRight'))
      vi.advanceTimersByTime(499)
      expect(announce).not.toHaveBeenCalled()
      controller.onHandleKeyDown('start', keyEvent('ArrowRight'))
      vi.advanceTimersByTime(499)
      expect(announce).not.toHaveBeenCalled()
      vi.advanceTimersByTime(1)
      expect(announce).toHaveBeenCalledTimes(1)
      expect(rangeMessage).toHaveBeenCalledWith(5, 6, expect.anything())
      expect(announce).toHaveBeenCalledWith('5-6')
    })

    it('does not announce after destroy', () => {
      const { controller, announce } = setup([3, 6])
      controller.onHandleKeyDown('start', keyEvent('ArrowRight'))
      controller.destroy()
      vi.advanceTimersByTime(1000)
      expect(announce).not.toHaveBeenCalled()
    })
  })
})
