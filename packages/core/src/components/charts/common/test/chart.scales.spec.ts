import { describe, expect, it } from 'vitest'
import {
  buildBandScale,
  buildXScale,
  getScaleType,
  getYDomain,
  numberExtent,
  resolveRoundDomains,
  resolveScaleType,
  sortSeriesByX,
} from '../chart.scales'
import { toXValue } from '../chart.props'
import type { ChartDataItem } from '../chart.interfaces'

describe('x scale inference (S3)', () => {
  it('infers time when every x is a Date', () => {
    expect(getScaleType([new Date(2024, 0, 1), new Date(2024, 0, 2)])).toBe('time')
  })

  it('infers linear when every x is a number', () => {
    expect(getScaleType([1, 2, 3])).toBe('linear')
  })

  it('infers ordinal for strings and mixed values', () => {
    expect(getScaleType(['a', 'b'])).toBe('ordinal')
    expect(getScaleType(['a', 1])).toBe('ordinal')
    expect(getScaleType(['2024-01-01', '2024-01-02'])).toBe('ordinal')
  })

  it('keeps an explicit scale type and only infers for auto', () => {
    expect(resolveScaleType('linear', ['a'])).toBe('linear')
    expect(resolveScaleType('auto', [1, 2])).toBe('linear')
  })

  it('turns ISO strings and epoch numbers into Dates with time', () => {
    expect(toXValue('2024-01-02T00:00:00.000Z', 'time')).toEqual(new Date('2024-01-02T00:00:00.000Z'))
    expect(toXValue(0, 'time')).toEqual(new Date(0))
  })

  it('reads a date-only ISO string as local midnight', () => {
    expect(toXValue('2025-01-31', 'time')).toEqual(new Date(2025, 0, 31))
  })

  it('keeps an unparsable string with time', () => {
    expect(toXValue('garbage', 'time')).toBe('garbage')
  })

  it('leaves values untouched for the other scale types', () => {
    expect(toXValue('2024-01-02', 'ordinal')).toBe('2024-01-02')
    expect(toXValue(5, 'linear')).toBe(5)
  })

  it('sorts time and linear series by x and keeps ordinal order', () => {
    const items: ChartDataItem[] = [
      { name: 3, value: 1 },
      { name: 1, value: 2 },
      { name: 2, value: 3 },
    ]
    expect(sortSeriesByX(items, 'linear').map(i => i.name)).toEqual([1, 2, 3])
    expect(sortSeriesByX(items, 'ordinal').map(i => i.name)).toEqual([3, 1, 2])
  })
})

describe('roundDomains resolution', () => {
  it.each([
    ['y', { x: false, y: true }],
    [undefined, { x: false, y: true }],
    [true, { x: true, y: true }],
    ['', { x: true, y: true }],
    ['true', { x: true, y: true }],
    [false, { x: false, y: false }],
    ['false', { x: false, y: false }],
  ])('resolves %j', (value, expected) => {
    expect(resolveRoundDomains(value as boolean | string | undefined)).toEqual(expected)
  })
})

describe('x scale', () => {
  it('dedupes ordinal names and keeps their order', () => {
    expect(buildXScale('ordinal', ['b', 'a', 'b'], 100).domain()).toEqual(['b', 'a'])
  })

  it('builds a time scale over Dates', () => {
    const first = new Date(2024, 0, 1)
    const last = new Date(2024, 0, 31)
    const scale = buildXScale('time', [last, first], 100)
    expect(scale.domain()).toEqual([first, last])
    expect(scale.range()).toEqual([0, 100])
  })

  it('lets xScaleMin and xScaleMax override the data extent', () => {
    expect(buildXScale('linear', [2, 4], 100, { xScaleMin: 0, xScaleMax: 10 }).domain()).toEqual([0, 10])
  })

  it('falls back to [0, 1] without values', () => {
    expect(buildXScale('linear', [], 100).domain()).toEqual([0, 1])
  })

  it('widens to nice ends with roundDomains', () => {
    expect(buildXScale('linear', [0.3, 9.7], 500).domain()).toEqual([0.3, 9.7])
    expect(buildXScale('linear', [0.3, 9.7], 500, { roundDomains: true }).domain()).toEqual([0, 10])
  })
})

describe('large data (G14)', () => {
  const big = Array.from({ length: 300_000 }, (_, index) => index)

  it('computes the extent without spreading', () => {
    expect(numberExtent(big)).toEqual([0, 299_999])
    expect(numberExtent([])).toBeUndefined()
  })

  it('builds the domains of a very large series', () => {
    const series = [{ name: 'A', series: big.map(value => ({ name: value, value })) }]
    expect(getYDomain(series, { autoScale: true })).toEqual([0, 299_999])
    expect(buildXScale('linear', big, 100).domain()).toEqual([0, 299_999])
  })
})

describe('buildBandScale', () => {
  it('fills the axis with bands and a fixed gap between them', () => {
    const scale = buildBandScale(3, 308, 4)
    expect(scale.band).toBeCloseTo(100)
    expect(scale.step).toBeCloseTo(104)
    expect(scale.start(0)).toBeCloseTo(0)
    expect(scale.start(1)).toBeCloseTo(104)
    expect(scale.start(2) + scale.band).toBeCloseTo(308)
    expect(scale.center(1)).toBeCloseTo(154)
  })

  it('caps the band and keeps it centered in its slot', () => {
    const scale = buildBandScale(2, 408, 8, 64)
    expect(scale.band).toBe(64)
    expect(scale.start(0)).toBeCloseTo(68)
    expect(scale.center(0)).toBeCloseTo(100)
  })

  it('drops the gap when the bands would get thinner than a pixel', () => {
    const scale = buildBandScale(100, 100, 8)
    expect(scale.band).toBeCloseTo(1)
    expect(scale.step).toBeCloseTo(1)
  })

  it('returns an empty scale without bands or space', () => {
    expect(buildBandScale(0, 300, 8).band).toBe(0)
    expect(buildBandScale(3, 0, 8).start(2)).toBe(0)
  })
})
