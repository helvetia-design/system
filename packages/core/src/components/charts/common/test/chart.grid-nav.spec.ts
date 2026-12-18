import { describe, expect, it } from 'vitest'
import { getNextCell } from '../chart.grid-nav'

const oneRow = { rowLengths: [25] }
const at = (cell: number, row = 0) => ({ row, cell })

describe('getNextCell in one row', () => {
  it.each([
    ['ArrowRight', 0, 1],
    ['ArrowRight', 12, 13],
    ['ArrowRight', 24, 24],
    ['ArrowDown', 0, 1],
    ['ArrowDown', 24, 24],
    ['ArrowLeft', 0, 0],
    ['ArrowLeft', 12, 11],
    ['ArrowUp', 12, 11],
    ['ArrowUp', 0, 0],
    ['PageDown', 0, 10],
    ['PageDown', 20, 24],
    ['PageUp', 24, 14],
    ['PageUp', 5, 0],
    ['Home', 12, 0],
    ['End', 0, 24],
  ])('%s from cell %i goes to cell %i', (key, from, to) => {
    expect(getNextCell(key, at(from), oneRow)).toEqual(at(to))
  })

  it('ignores keys the grid does not handle', () => {
    expect(getNextCell('a', at(3), oneRow)).toBeUndefined()
    expect(getNextCell('Enter', at(3), oneRow)).toBeUndefined()
  })

  it('takes the page step from the options', () => {
    expect(getNextCell('PageDown', at(0), { ...oneRow, pageStep: 3 })).toEqual(at(3))
  })
})

describe('getNextCell in several rows', () => {
  const options = {
    rowLengths: [5, 3, 4],
    nearestCell: (_from: number, cell: number, to: number) => Math.min(cell, to),
  }

  it('moves to the nearest cell of the next and the previous row', () => {
    expect(getNextCell('ArrowDown', at(4, 0), options)).toEqual(at(1, 1))
    expect(getNextCell('ArrowUp', at(2, 2), options)).toEqual(at(1, 1))
  })

  it('stays on the first and the last row', () => {
    expect(getNextCell('ArrowUp', at(2, 0), options)).toEqual(at(2, 0))
    expect(getNextCell('ArrowDown', at(3, 2), options)).toEqual(at(3, 2))
  })

  it('clamps arrows and pages to the current row', () => {
    expect(getNextCell('ArrowRight', at(2, 1), options)).toEqual(at(2, 1))
    expect(getNextCell('PageDown', at(0, 2), options)).toEqual(at(3, 2))
  })

  it('goes to the row ends, and with Ctrl to the grid ends', () => {
    expect(getNextCell('Home', at(2, 1), options)).toEqual(at(0, 1))
    expect(getNextCell('End', at(0, 1), options)).toEqual(at(2, 1))
    expect(getNextCell('Home', at(2, 1), { ...options, ctrlKey: true })).toEqual(at(0, 0))
    expect(getNextCell('End', at(0, 1), { ...options, ctrlKey: true })).toEqual(at(3, 2))
  })
})
