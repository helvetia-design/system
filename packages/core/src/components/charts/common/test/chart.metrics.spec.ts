import { describe, expect, it } from 'vitest'
import { CHART_DEFAULT_COLORS } from '../chart.colors'
import {
  DEFAULT_CHART_METRICS,
  getChartPalette,
  measurePlot,
  nextPlotSize,
  readChartMetrics,
  resolveChartSize,
} from '../chart.metrics'

const plot = (width: number, height: number) =>
  ({ getBoundingClientRect: () => ({ width, height }) }) as unknown as Element

describe('measurePlot', () => {
  it('rounds the measured size', () => {
    expect(measurePlot(plot(599.6, 300.4), undefined, 400)).toEqual([600, 300])
  })

  it('prefers the fixed height and falls back when the element has no height', () => {
    expect(measurePlot(plot(600, 300), 250, 400)).toEqual([600, 250])
    expect(measurePlot(plot(600, 0), undefined, 400)).toEqual([600, 400])
  })

  it('returns nothing without an element or a width', () => {
    expect(measurePlot(undefined, undefined, 400)).toBeUndefined()
    expect(measurePlot(plot(0, 300), undefined, 400)).toBeUndefined()
  })
})

describe('resolveChartSize', () => {
  it('uses the default until the chart is measured', () => {
    expect(resolveChartSize(undefined, undefined, [600, 400])).toEqual([600, 400])
    expect(resolveChartSize(undefined, [320, 200], [600, 400])).toEqual([320, 200])
  })

  it('keeps the fixed height and takes the measured width', () => {
    expect(resolveChartSize([500, 300], undefined, [600, 400])).toEqual([500, 300])
    expect(resolveChartSize([500, 300], [320, 280], [600, 400])).toEqual([320, 300])
  })
})

describe('getChartPalette', () => {
  it('references the private color variables of the chart', () => {
    const palette = getChartPalette('bar-chart')
    expect(palette[0]).toBe('var(--_bar-chart-color-1)')
    expect(palette).toHaveLength(8)
  })
})

describe('nextPlotSize', () => {
  it('returns the measured size when it changed', () => {
    expect(nextPlotSize(plot(600, 300), undefined, [500, 300], [600, 400])).toEqual([600, 300])
  })

  it('returns undefined when the size is unchanged or not measurable', () => {
    expect(nextPlotSize(plot(600, 300), undefined, [600, 300], [600, 400])).toBeUndefined()
    expect(nextPlotSize(plot(0, 300), undefined, undefined, [600, 400])).toBeUndefined()
  })

  it('keeps the height of a fixed view', () => {
    expect(nextPlotSize(plot(600, 300), [800, 200], undefined, [600, 400])).toEqual([600, 200])
  })
})

describe('readChartMetrics', () => {
  const el = document.createElement('div')

  it('reports a change on the first read and builds a measurer', () => {
    const { metrics, changed } = readChartMetrics(el, 'bar-chart')
    expect(changed).toBe(true)
    expect(metrics.measurerKey).not.toBe(DEFAULT_CHART_METRICS.measurerKey)
  })

  it('keeps the measurer and the palette when nothing changed', () => {
    const first = readChartMetrics(el, 'bar-chart').metrics
    const { metrics, changed } = readChartMetrics(el, 'bar-chart', first)
    expect(changed).toBe(false)
    expect(metrics.measureText).toBe(first.measureText)
    expect(metrics.palette).toBe(first.palette)
  })

  it('reports a change when the swatch size differs', () => {
    const first = readChartMetrics(el, 'bar-chart').metrics
    expect(readChartMetrics(el, 'bar-chart', { ...first, swatchWidth: first.swatchWidth + 1 }).changed).toBe(true)
  })

  it('falls back to the built-in colors when a palette color does not resolve', () => {
    expect(readChartMetrics(el, 'bar-chart').metrics.palette).toEqual(CHART_DEFAULT_COLORS)
  })
})
