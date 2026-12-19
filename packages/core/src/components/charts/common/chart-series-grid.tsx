import { h, type FunctionalComponent } from '@stencil/core'
import { ChartCellGrid } from './chart-cell-grid'
import { getNextCell } from './chart.grid-nav'
import type { GridCell, GridRow, SeriesModel } from './chart.series-model'

/** The last focused cell, kept by key so it survives a data or brush change. */
export interface SeriesFocusCell {
  rowIndex: number
  key: string | number
  index: number
}

/** Row and cell that hold the roving tab stop. */
export interface SeriesRoving {
  row: number
  cell: number
}

/** The cell of `row` whose x position is nearest to the x position of `cell`. */
export const getNearestCell = (model: SeriesModel, cell: GridCell, row: GridRow): number => {
  const x = model.columns[cell.columnIndex].x
  let best = 0
  row.cells.forEach((candidate, index) => {
    if (
      Math.abs(model.columns[candidate.columnIndex].x - x) < Math.abs(model.columns[row.cells[best].columnIndex].x - x)
    )
      best = index
  })
  return best
}

/** The cell that holds the tab stop: the last focused one, its nearest neighbor, or the first cell. */
export const getSeriesRoving = (model: SeriesModel, last: SeriesFocusCell | undefined): SeriesRoving | undefined => {
  const filled = model.rows.filter(row => row.cells.length > 0)
  if (filled.length === 0) return undefined
  const row = last ? filled.find(entry => entry.rowIndex === last.rowIndex) : undefined
  if (!last || !row) return { row: filled[0].rowIndex, cell: 0 }
  const exact = row.cells.findIndex(cell => cell.key === last.key)
  if (exact >= 0) return { row: row.rowIndex, cell: exact }
  if (model.scaleType === 'ordinal') return { row: row.rowIndex, cell: Math.min(last.index, row.cells.length - 1) }
  let best = 0
  row.cells.forEach((cell, index) => {
    if (Math.abs(Number(cell.key) - Number(last.key)) < Math.abs(Number(row.cells[best].key) - Number(last.key)))
      best = index
  })
  return { row: row.rowIndex, cell: best }
}

/** The attribute selector of the cell a navigation key moves to, or `undefined` for a key the grid does not handle. */
export const getNextSeriesCell = (
  model: SeriesModel,
  row: GridRow,
  cellIndex: number,
  key: string,
  ctrlKey: boolean,
): string | undefined => {
  const filled = model.rows.filter(entry => entry.cells.length > 0)
  const next = getNextCell(
    key,
    { row: filled.indexOf(row), cell: cellIndex },
    {
      rowLengths: filled.map(entry => entry.cells.length),
      ctrlKey,
      nearestCell: (from, index, to) => getNearestCell(model, filled[from].cells[index], filled[to]),
    },
  )
  return next && `[data-row="${filled[next.row].rowIndex}"][data-cell="${next.cell}"]`
}

/** True when focus moves to another cell of the same row, so the series stays highlighted. */
export const staysInRow = (row: GridRow, event: FocusEvent): boolean => {
  const next = event.relatedTarget as Element | null
  return next?.getAttribute?.('role') === 'gridcell' && next.getAttribute('data-row') === String(row.rowIndex)
}

export interface ChartSeriesGridProps {
  block: string
  model: SeriesModel
  roving: SeriesRoving
  label: string
  hintId: string
  /** Radius of a cell, the pointer and touch target (WCAG 2.5.8). */
  radius: number
  cellName: (row: GridRow, cell: GridCell) => string
  onKeyDown: (event: KeyboardEvent) => void
  onCellFocus: (row: GridRow, cellIndex: number, event: FocusEvent) => void
  onCellBlur: (row: GridRow, event: FocusEvent) => void
}

/** The ARIA grid of a series chart: one row per series, one focusable circle per point, one roving tab stop. */
export const ChartSeriesGrid: FunctionalComponent<ChartSeriesGridProps> = props => {
  const { block, model, roving } = props
  return (
    <ChartCellGrid
      label={props.label}
      hintId={props.hintId}
      rowCount={model.results.length}
      colCount={model.colIndex.size + 1}
      onKeyDown={props.onKeyDown}
    >
      {model.rows.map(row => (
        <g key={`row-${row.rowIndex}`} role="row" aria-rowindex={row.rowIndex + 1} data-series={row.series}>
          <text role="rowheader" class={`${block}__rowheader`} aria-colindex={1}>
            {row.series}
          </text>
          {row.cells.map((cell, cellIndex) => (
            <circle
              role="gridcell"
              class={`${block}__cell`}
              data-row={row.rowIndex}
              data-cell={cellIndex}
              aria-colindex={(model.colIndex.get(cell.key) ?? 0) + 1}
              aria-label={props.cellName(row, cell)}
              tabindex={roving.row === row.rowIndex && roving.cell === cellIndex ? 0 : -1}
              cx={model.columns[cell.columnIndex].x}
              cy={model.yScale(cell.item.value as number)}
              r={props.radius}
              onFocus={event => props.onCellFocus(row, cellIndex, event)}
              onBlur={event => props.onCellBlur(row, event)}
            />
          ))}
        </g>
      ))}
    </ChartCellGrid>
  )
}

export interface ChartSeriesFocusRingProps {
  block: string
  model: SeriesModel
  cell?: SeriesFocusCell
  visible: boolean
  radius: (rowIndex: number) => number
}

/** Ring and halo around the focused point. Drawn after the series, because SVG has no `box-shadow` focus. */
export const ChartSeriesFocusRing: FunctionalComponent<ChartSeriesFocusRingProps> = ({
  block,
  model,
  cell,
  visible,
  radius,
}) => {
  if (!visible || !cell) return null
  const row = model.rows[cell.rowIndex]
  const target = row?.cells.find(entry => entry.key === cell.key)
  if (!row || !target) return null
  const cx = model.columns[target.columnIndex].x
  const cy = model.yScale(target.item.value as number)
  const r = radius(row.rowIndex)
  return (
    <g key="ring" aria-hidden="true">
      <circle class={`${block}__focus-ring-halo`} cx={cx} cy={cy} r={r} />
      <circle class={`${block}__focus-ring`} cx={cx} cy={cy} r={r} />
    </g>
  )
}
