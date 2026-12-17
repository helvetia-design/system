export const CHART_PAGE_STEP = 10

export interface ChartGridPosition {
  /** Position among the rows that have cells. */
  row: number
  cell: number
}

export interface ChartGridNavOptions {
  /** Number of cells per row, only rows that have cells. */
  rowLengths: number[]
  ctrlKey?: boolean
  pageStep?: number
  /** Cell in `toRow` that is nearest to `cell` of `fromRow`. Without it, ArrowUp and ArrowDown move along the row. */
  nearestCell?: (fromRow: number, cell: number, toRow: number) => number
}

/**
 * The cell a key moves the focus to in a chart grid, or `undefined` for a key the grid does not handle.
 * Arrows move one cell or row, PageUp and PageDown move `pageStep` cells, Home and End go to the row ends,
 * and with Ctrl to the first and the last cell of the grid.
 */
export const getNextCell = (
  key: string,
  position: ChartGridPosition,
  options: ChartGridNavOptions,
): ChartGridPosition | undefined => {
  const { rowLengths, ctrlKey = false, pageStep = CHART_PAGE_STEP, nearestCell } = options
  const { row, cell } = position
  const last = (rowLengths[row] ?? 1) - 1
  const lastRow = rowLengths.length - 1
  const inRow = (next: number): ChartGridPosition => ({ row, cell: Math.min(Math.max(next, 0), last) })
  const toRow = (direction: 1 | -1): ChartGridPosition => {
    if (!nearestCell) return inRow(cell + direction)
    const next = row + direction
    if (next < 0 || next > lastRow) return position
    return { row: next, cell: nearestCell(row, cell, next) }
  }
  switch (key) {
    case 'ArrowRight':
      return inRow(cell + 1)
    case 'ArrowLeft':
      return inRow(cell - 1)
    case 'ArrowDown':
      return toRow(1)
    case 'ArrowUp':
      return toRow(-1)
    case 'PageDown':
      return inRow(cell + pageStep)
    case 'PageUp':
      return inRow(cell - pageStep)
    case 'Home':
      return ctrlKey ? { row: 0, cell: 0 } : inRow(0)
    case 'End':
      return ctrlKey ? { row: lastRow, cell: (rowLengths[lastRow] ?? 1) - 1 } : inRow(last)
    default:
      return undefined
  }
}
