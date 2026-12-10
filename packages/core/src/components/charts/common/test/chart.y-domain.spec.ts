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

  it('widens the domain to the include values', () => {
    expect(getYDomain(data, { autoScale: true, include: [50] })).toEqual([10, 50])
    expect(getYDomain(data, { autoScale: true, include: [-5] })).toEqual([-5, 30])
  })

  it('ignores NaN and Infinity in data and include', () => {
    const broken: ChartSeries[] = [
      {
        name: 'n',
        series: [
          { name: 1, value: Number.NaN },
          { name: 2, value: Number.POSITIVE_INFINITY },
          { name: 3, value: 7 },
        ],
      },
    ]
    expect(getYDomain(broken, { autoScale: true, include: [Number.NaN, Number.NEGATIVE_INFINITY] })).toEqual([7, 7])
  })

  it('returns [0, 0] without data', () => {
    expect(getYDomain([], { autoScale: true })).toEqual([0, 0])
  })

  it('includes 0 for all-negative data without autoScale', () => {
    const negative: ChartSeries[] = [
      {
        name: 'n',
        series: [
          { name: 1, value: -10 },
          { name: 2, value: -3 },
        ],
      },
    ]
    expect(getYDomain(negative, { autoScale: false })).toEqual([-10, 0])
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

  it('keeps ticks and domain together when the rough and final heights straddle a tick step', () => {
    const count = getTickCount('y', 155)
    expect(getTickCount('y', 161)).not.toBe(count)
    const rough = buildYScale([0, 450], 155, true, count)
    const final = buildYScale([0, 450], 161, true, count)
    const ticks = rough.ticks(count)
    expect(ticks[ticks.length - 1]).toBe(final.domain()[1])
  })
})
