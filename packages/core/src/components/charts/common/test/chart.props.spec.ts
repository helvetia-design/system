import { describe, expect, it, vi } from 'vitest'
import {
  isActiveEntryList,
  isColorScheme,
  isCustomColorList,
  isNumberList,
  isReferenceLineList,
  isSeriesList,
  isViewTuple,
  isXTickList,
  parseJsonProp,
  isBarItemList,
} from '../chart.props'

const SERIES = [{ name: 'A', series: [{ name: 1, value: 2 }] }]

describe('shape validation', () => {
  it('accepts a well-formed series list as value and as JSON', () => {
    expect(parseJsonProp(SERIES, 'data', [], undefined, isSeriesList)).toEqual(SERIES)
    expect(parseJsonProp(JSON.stringify(SERIES), 'data', [], undefined, isSeriesList)).toEqual(SERIES)
  })

  it.each([
    '{}',
    '5',
    'null',
    '"text"',
    '[{"name":"A"}]',
    '[{"name":"A","series":[null]}]',
    '[{"name":"A","series":[{"name":1,"value":"x"}]}]',
  ])('falls back and warns for the JSON %s', json => {
    const warn = vi.fn()
    expect(parseJsonProp(json, 'data', [], warn, isSeriesList)).toEqual([])
    expect(warn).toHaveBeenCalledTimes(1)
  })

  it.each(['{oops', '', '[1,'])('falls back and warns for the invalid JSON %j', json => {
    const warn = vi.fn()
    expect(parseJsonProp(json, 'data', [], warn, isSeriesList)).toEqual([])
    expect(warn).toHaveBeenCalledOnce()
    expect(warn.mock.calls[0][0]).toContain('not valid JSON')
  })

  it('returns the fallback for undefined without warning', () => {
    const warn = vi.fn()
    expect(parseJsonProp(undefined, 'data', [], warn, isSeriesList)).toEqual([])
    expect(warn).not.toHaveBeenCalled()
  })

  it('validates non-string values too', () => {
    const warn = vi.fn()
    expect(parseJsonProp({} as never, 'data', [], warn, isSeriesList)).toEqual([])
    expect(warn).toHaveBeenCalledTimes(1)
  })

  it('validates the other list props', () => {
    expect(isActiveEntryList([{ name: 'A' }])).toBe(true)
    expect(isActiveEntryList({})).toBe(false)
    expect(isActiveEntryList([{ name: 2 }])).toBe(false)
    expect(isActiveEntryList([{ name: new Date() }])).toBe(false)
    expect(isReferenceLineList([{ name: 'T', value: 3 }])).toBe(true)
    expect(isReferenceLineList([{ name: 'T' }])).toBe(false)
    expect(isXTickList([1, 'a'])).toBe(true)
    expect(isXTickList({})).toBe(false)
    expect(isNumberList([1, 2])).toBe(true)
    expect(isNumberList([1, 'a'])).toBe(false)
    expect(isViewTuple([600, 400])).toBe(true)
    expect(isViewTuple([600])).toBe(false)
    expect(isColorScheme({ domain: ['#fff'] })).toBe(true)
    expect(isColorScheme({ domain: [1] })).toBe(false)
    expect(isColorScheme({})).toBe(false)
    expect(isCustomColorList([{ name: 'a', value: '#fff' }])).toBe(true)
    expect(isCustomColorList([{ name: 'a' }])).toBe(false)
  })
})

describe('isBarItemList', () => {
  it('accepts items with a string name and a finite value', () => {
    expect(isBarItemList([{ name: 'USA', value: 311 }])).toBe(true)
    expect(isBarItemList([])).toBe(true)
  })

  it('rejects other shapes', () => {
    expect(isBarItemList({ name: 'USA', value: 311 })).toBe(false)
    expect(isBarItemList([{ name: 'USA' }])).toBe(false)
    expect(isBarItemList([{ name: 1, value: 311 }])).toBe(false)
    expect(isBarItemList([{ name: 'USA', value: null }])).toBe(false)
    expect(isBarItemList([{ name: 'USA', value: Number.NaN }])).toBe(false)
    expect(isBarItemList([{ name: 'USA', series: [] }])).toBe(false)
  })
})
