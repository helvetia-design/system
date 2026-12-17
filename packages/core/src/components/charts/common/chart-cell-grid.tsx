import { h, type FunctionalComponent } from '@stencil/core'

export interface ChartCellGridProps {
  label: string
  /** Id of the keyboard hint. */
  hintId: string
  rowCount: number
  colCount: number
  onKeyDown: (event: KeyboardEvent) => void
}

/** The `role="grid"` wrapper of the focusable data cells. The chart passes the rows as children. */
export const ChartCellGrid: FunctionalComponent<ChartCellGridProps> = (props, children) => (
  <g
    key="grid"
    role="grid"
    aria-label={props.label}
    aria-describedby={props.hintId}
    aria-rowcount={props.rowCount}
    aria-colcount={props.colCount}
    onKeyDown={props.onKeyDown}
  >
    {children}
  </g>
)
