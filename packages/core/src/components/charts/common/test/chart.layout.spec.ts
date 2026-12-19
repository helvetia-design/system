import { describe, expect, it } from 'vitest'
import { CHART_MARGIN, CHART_NARROW_WIDTH, computeLayout, getChartMargin, type ChartLayoutInput } from '../chart.layout'

const BASE: ChartLayoutInput = {
  width: 600,
  height: 400,
  margin: { top: 10, right: 20, bottom: 10, left: 20 },
  yAxisWidth: 0,
  yLabelWidth: 0,
  xAxisHeight: 0,
  xLabelHeight: 0,
  timelineBlock: 0,
}

describe('chart layout', () => {
  it('fills the box inside the margins without axes', () => {
    const layout = computeLayout(BASE)
    expect(layout).toEqual({ plotLeft: 20, plotTop: 10, plotWidth: 560, plotHeight: 380, timelineTop: 380 })
  })

  it('moves the plot right by the y axis and its label', () => {
    const layout = computeLayout({ ...BASE, yAxisWidth: 40, yLabelWidth: 18 })
    expect(layout.plotLeft).toBe(78)
    expect(layout.plotWidth).toBe(502)
  })

  it('reserves the bottom for the x axis, its label and the timeline', () => {
    const layout = computeLayout({ ...BASE, xAxisHeight: 24, xLabelHeight: 18, timelineBlock: 58 })
    expect(layout.plotHeight).toBe(380 - 24 - 18 - 58)
  })

  it('puts the timeline below the x axis with a gap', () => {
    const layout = computeLayout({ ...BASE, xAxisHeight: 24, xLabelHeight: 18, timelineBlock: 58 })
    expect(layout.timelineTop).toBe(layout.plotHeight + 24 + 18 + 10)
  })

  it('has no timeline gap without a timeline', () => {
    const layout = computeLayout({ ...BASE, xAxisHeight: 24 })
    expect(layout.timelineTop).toBe(layout.plotHeight + 24)
  })

  it('never returns a negative size in a tiny box', () => {
    const layout = computeLayout({ ...BASE, width: 30, height: 20, yAxisWidth: 40, xAxisHeight: 40 })
    expect(layout.plotWidth).toBe(0)
    expect(layout.plotHeight).toBe(0)
  })
})

describe('getChartMargin', () => {
  it('keeps the full margin from the narrow width up', () => {
    expect(getChartMargin(CHART_NARROW_WIDTH)).toEqual(CHART_MARGIN)
  })

  it('drops most of the left margin below the narrow width and keeps the right one for the last tick', () => {
    const margin = getChartMargin(CHART_NARROW_WIDTH - 1)
    expect(margin.left).toBeLessThan(CHART_MARGIN.left)
    expect(margin.right).toBe(CHART_MARGIN.right)
  })
})
