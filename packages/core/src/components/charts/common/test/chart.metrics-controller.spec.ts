import { describe, expect, it, vi } from 'vitest'
import { ChartMetricsController } from '../chart.metrics-controller'

const setup = (readProbes = vi.fn(() => false)) => {
  const onChange = vi.fn()
  const el = document.createElement('div')
  const controller = new ChartMetricsController(() => el, 'bar-chart', { readProbes, onChange })
  return { controller, readProbes, onChange }
}

const plot = (width: number, height: number) =>
  ({ getBoundingClientRect: () => ({ width, height }) }) as unknown as Element

describe('ChartMetricsController', () => {
  it('reports a change on the first refresh only', () => {
    const { controller, readProbes, onChange } = setup()
    controller.refresh()
    controller.refresh()
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(readProbes).toHaveBeenCalledTimes(2)
    expect(readProbes).toHaveBeenLastCalledWith(controller.metrics)
  })

  it('reports a change when a probe of the chart changed', () => {
    const { controller, onChange } = setup(vi.fn(() => true))
    controller.refresh()
    controller.refresh()
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('returns the plot size only when it changed', () => {
    const { controller } = setup()
    expect(controller.measure(plot(500, 300), undefined, undefined)).toEqual([500, 300])
    expect(controller.measure(plot(500, 300), undefined, [500, 300])).toBeUndefined()
    expect(controller.measure(plot(500, 300), [600, 250], [500, 300])).toEqual([500, 250])
  })

  it('fits an axis label into the available length', () => {
    const { controller } = setup()
    expect(controller.fitLabel(undefined, 100)).toBeUndefined()
    expect(controller.fitLabel('Year', 1000)).toBe('Year')
  })

  it('places no tooltip without a tooltip element', () => {
    const { controller } = setup()
    expect(() => controller.placeTooltip(undefined, 10, 10)).not.toThrow()
  })
})
