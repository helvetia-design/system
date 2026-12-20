import { describe, expect, it } from 'vitest'
import { buildSeriesModel, type SeriesModelInput } from '../chart.series-model'
import { getNearestCell, getNextSeriesCell, getSeriesRoving, staysInRow } from '../chart-series-grid'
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
const build = (results: ChartSeries[], overrides: Partial<SeriesModelInput> = {}) =>
  buildSeriesModel(input({ results, ...overrides }), () => '')

const line = (name: string, xs: (number | string)[]): ChartSeries => ({
  name,
  series: xs.map((x, index) => ({ name: x, value: index + 1 })),
})

describe('getNearestCell', () => {
  it('returns the cell of the row whose x is nearest', () => {
    const model = build([line('A', [1, 2, 3, 4, 5]), line('B', [1, 3, 5])])
    expect(getNearestCell(model, model.rows[0].cells[1], model.rows[1])).toBe(0)
    expect(getNearestCell(model, model.rows[0].cells[2], model.rows[1])).toBe(1)
    expect(getNearestCell(model, model.rows[0].cells[4], model.rows[1])).toBe(2)
  })

  it('prefers the earlier cell on a tie', () => {
    const model = build([line('A', [2]), line('B', [1, 3])])
    expect(getNearestCell(model, model.rows[0].cells[0], model.rows[1])).toBe(0)
  })
})

describe('getSeriesRoving', () => {
  it('returns undefined when no row has a cell', () => {
    expect(getSeriesRoving(build([]), undefined)).toBeUndefined()
  })

  it('starts at the first cell of the first filled row', () => {
    const model = build([{ name: 'Empty', series: [] }, line('B', [1, 2])])
    expect(getSeriesRoving(model, undefined)).toEqual({ row: 1, cell: 0 })
  })

  it('keeps the last focused cell by key', () => {
    const model = build([line('A', [1, 2, 3]), line('B', [1, 2, 3])])
    expect(getSeriesRoving(model, { rowIndex: 1, key: '3', index: 2 })).toEqual({ row: 1, cell: 2 })
  })

  it('falls back to the first cell when the row is gone', () => {
    const model = build([line('A', [1, 2, 3])])
    expect(getSeriesRoving(model, { rowIndex: 4, key: '2', index: 1 })).toEqual({ row: 0, cell: 0 })
  })

  it('moves to the numerically nearest key when the key is gone', () => {
    const model = build([line('A', [1, 5, 10])])
    expect(getSeriesRoving(model, { rowIndex: 0, key: '4', index: 3 })).toEqual({ row: 0, cell: 1 })
    expect(getSeriesRoving(model, { rowIndex: 0, key: '9', index: 3 })).toEqual({ row: 0, cell: 2 })
  })

  it('keeps the index on an ordinal scale and clamps it to the row', () => {
    const model = build([line('A', ['Mon', 'Tue', 'Wed'])])
    expect(model.scaleType).toBe('ordinal')
    expect(getSeriesRoving(model, { rowIndex: 0, key: 'Gone', index: 1 })).toEqual({ row: 0, cell: 1 })
    expect(getSeriesRoving(model, { rowIndex: 0, key: 'Gone', index: 7 })).toEqual({ row: 0, cell: 2 })
  })
})

describe('getNextSeriesCell', () => {
  const model = build([line('A', [1, 2, 3, 4, 5]), line('B', [1, 3, 5])])
  const [first, second] = model.rows

  it('moves along the row with the arrows', () => {
    expect(getNextSeriesCell(model, first, 0, 'ArrowRight', false)).toBe('[data-row="0"][data-cell="1"]')
    expect(getNextSeriesCell(model, first, 2, 'ArrowLeft', false)).toBe('[data-row="0"][data-cell="1"]')
  })

  it('moves to the nearest cell of the next row with ArrowDown', () => {
    expect(getNextSeriesCell(model, first, 3, 'ArrowDown', false)).toBe('[data-row="1"][data-cell="1"]')
    expect(getNextSeriesCell(model, second, 1, 'ArrowUp', false)).toBe('[data-row="0"][data-cell="2"]')
  })

  it('goes to the row ends with Home and End and to the grid ends with Ctrl', () => {
    expect(getNextSeriesCell(model, first, 2, 'End', false)).toBe('[data-row="0"][data-cell="4"]')
    expect(getNextSeriesCell(model, first, 2, 'Home', false)).toBe('[data-row="0"][data-cell="0"]')
    expect(getNextSeriesCell(model, first, 2, 'End', true)).toBe('[data-row="1"][data-cell="2"]')
    expect(getNextSeriesCell(model, second, 1, 'Home', true)).toBe('[data-row="0"][data-cell="0"]')
  })

  it('returns undefined for a key the grid does not handle', () => {
    expect(getNextSeriesCell(model, first, 0, 'a', false)).toBeUndefined()
  })

  it('uses the row index of the series, also when an earlier row is empty', () => {
    const gap = build([{ name: 'Empty', series: [] }, line('B', [1, 2]), line('C', [1, 2])])
    expect(getNextSeriesCell(gap, gap.rows[1], 0, 'ArrowDown', false)).toBe('[data-row="2"][data-cell="0"]')
  })
})

describe('staysInRow', () => {
  const row = { series: 'A', rowIndex: 1, cells: [] }
  const focusEvent = (target: { role: string; row: string } | null) =>
    ({
      relatedTarget: target && {
        getAttribute: (name: string) => (name === 'role' ? target.role : name === 'data-row' ? target.row : null),
      },
    }) as unknown as FocusEvent

  it('is true for a grid cell of the same row', () => {
    expect(staysInRow(row, focusEvent({ role: 'gridcell', row: '1' }))).toBe(true)
  })

  it('is false for a cell of another row, another element or no target', () => {
    expect(staysInRow(row, focusEvent({ role: 'gridcell', row: '0' }))).toBe(false)
    expect(staysInRow(row, focusEvent({ role: 'button', row: '1' }))).toBe(false)
    expect(staysInRow(row, focusEvent(null))).toBe(false)
  })
})
