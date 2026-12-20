import { describe, expect, it, vi } from 'vitest'
import { CHART_SCHEME_PRESETS } from '../chart.colors'
import { parseActiveEntries, parseCustomColors, parseScheme, parseView, warnDuplicateNames } from '../chart.inputs'

describe('chart input parsers', () => {
  it('accept a value and its JSON string', () => {
    const warn = vi.fn()
    expect(parseView([400, 300], warn)).toEqual([400, 300])
    expect(parseView('[400,300]', warn)).toEqual([400, 300])
    expect(parseScheme({ domain: ['#fff'] }, warn)).toEqual({ domain: ['#fff'] })
    expect(parseScheme('{"domain":["#fff"]}', warn)).toEqual({ domain: ['#fff'] })
    expect(parseScheme('green', warn)).toBe(CHART_SCHEME_PRESETS.green)
    expect(parseScheme(' red ', warn)).toBe(CHART_SCHEME_PRESETS.red)
    expect(parseCustomColors([{ name: 'A', value: 'red' }], warn)).toEqual([{ name: 'A', value: 'red' }])
    expect(parseCustomColors('[{"name":"A","value":"red"}]', warn)).toEqual([{ name: 'A', value: 'red' }])
    expect(parseActiveEntries([{ name: 'A' }], warn)).toEqual([{ name: 'A' }])
    expect(parseActiveEntries('[{"name":"A"}]', warn)).toEqual([{ name: 'A' }])
    expect(warn).not.toHaveBeenCalled()
  })

  it('accept a color function', () => {
    const colors = (name: string) => (name === 'A' ? 'red' : 'blue')
    expect(parseCustomColors(colors, vi.fn())).toBe(colors)
  })

  it('fall back and log on an invalid shape', () => {
    const warn = vi.fn()
    expect(parseView('[400]', warn)).toBeUndefined()
    expect(parseScheme({ colors: [] } as never, warn)).toBeUndefined()
    expect(parseCustomColors('[{"name":1}]', warn)).toBeUndefined()
    expect(parseActiveEntries('{', warn)).toEqual([])
    expect(warn.mock.calls.map(([message]) => message)).toEqual([
      '"view" has an unexpected shape, ignoring it',
      '"scheme" has an unexpected shape, ignoring it',
      '"customColors" has an unexpected shape, ignoring it',
      '"activeEntries" is not valid JSON, ignoring it',
    ])
  })
})

describe('warnDuplicateNames', () => {
  it('names every repeated name once', () => {
    const warn = vi.fn()
    warnDuplicateNames([{ name: 'A' }, { name: 'B' }, { name: 'A' }, { name: 'A' }], 'item', warn)
    expect(warn).toHaveBeenCalledWith(
      '"data" has more than one item named "A". They share color, highlight and events.',
    )
  })

  it('stays quiet for unique names', () => {
    const warn = vi.fn()
    warnDuplicateNames([{ name: 'A' }, { name: 'B' }], 'series', warn)
    expect(warn).not.toHaveBeenCalled()
  })
})
