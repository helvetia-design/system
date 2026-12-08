import { describe, expect, it } from 'vitest'
import { buildYScale, getYDomain } from '../chart.scales'
import { getTickCount } from '../chart.ticks'
import type { ChartSeries } from '../chart.interfaces'

const data: ChartSeries[] = [
  {
    name: 'a',
    series: [
      { name: 1, value: 10 },
      { name: 2, value: 30 },
    ],
  },
  {
    name: 'b',
    series: [
      { name: 1, value: 15 },
      { name: 2, value: 20 },
    ],
  },
]

describe('y domain (S4)', () => {
  it('includes 0 without autoScale', () => {
    expect(getYDomain(data, { autoScale: false })).toEqual([0, 30])
  })

  it('uses the data extent with autoScale', () => {
    expect(getYDomain(data, { autoScale: true })).toEqual([10, 30])
  })

  it('includes min and max of range points', () => {
    const ranged: ChartSeries[] = [{ name: 'r', series: [{ name: 1, value: 10, min: 4, max: 42 }] }]
    expect(getYDomain(ranged, { autoScale: true })).toEqual([4, 42])
  })

  it('honours yScaleMin = 0', () => {
    expect(getYDomain(data, { autoScale: true, yScaleMin: 0 })).toEqual([0, 30])
  })

  it('lets yScaleMax override the data maximum', () => {
    expect(getYDomain(data, { autoScale: false, yScaleMax: 100 })).toEqual([0, 100])
  })

  it('ignores null values', () => {
    const gappy: ChartSeries[] = [
      {
        name: 'g',
        series: [
          { name: 1, value: null },
          { name: 2, value: 5 },
        ],
      },
    ]
    expect(getYDomain(gappy, { autoScale: true })).toEqual([5, 5])
  })

  it('keeps the raw domain without roundDomains', () => {
    expect(buildYScale([0, 33], 100, false).domain()).toEqual([0, 33])
  })

  it.each([
    [33, 200],
    [72, 400],
    [72, 200],
    [97, 300],
    [4.2, 150],
  ])('ends on a tick at or above the maximum %s at height %s', (max, height) => {
    const scale = buildYScale([0, max], height, true)
    const ticks = scale.ticks(getTickCount('y', height))
    expect(ticks[ticks.length - 1]).toBeGreaterThanOrEqual(max)
    expect(scale.domain()[1]).toBe(ticks[ticks.length - 1])
  })
})
