import { h, type FunctionalComponent } from '@stencil/core'
import type { ChartTableController } from './chart.table-controller'

export interface ChartDataTableRow {
  header: string
  cells: string[]
}

/** What a chart puts in its data table. */
export interface ChartDataTableContent {
  caption: string
  /** Header of the first column, above the row headers. */
  cornerHeader: string
  columnHeaders: string[]
  /** Only called while the table is open. */
  rows: () => ChartDataTableRow[]
  /** Lines listed under the table, for example reference lines. */
  notes?: string[]
}

export interface ChartDataTableProps extends ChartDataTableContent {
  /** BEM block of the chart that renders this part, for example `ds-line-chart`. */
  block: string
  id: string
  table: ChartTableController
  toggleLabel: string
}

export const ChartDataTable: FunctionalComponent<ChartDataTableProps> = props => {
  const { block, id, table, caption, notes = [] } = props
  const { open, scrolls } = table
  return (
    <div class={`${block}__table-block`}>
      <button
        type="button"
        class={`${block}__table-toggle`}
        aria-expanded={open ? 'true' : 'false'}
        aria-controls={id}
        onClick={table.toggle}
      >
        {props.toggleLabel}
      </button>
      <div id={id} hidden={!open}>
        {open && (
          <div
            class={`${block}__table-wrap`}
            ref={el => table.wrapRef(el)}
            tabindex={scrolls ? 0 : undefined}
            role={scrolls ? 'region' : undefined}
            aria-label={scrolls ? caption : undefined}
          >
            <table class={`${block}__table`}>
              <caption>{caption}</caption>
              <thead>
                <tr>
                  <th>{props.cornerHeader}</th>
                  {props.columnHeaders.map(header => (
                    <th scope="col">{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {props.rows().map(row => (
                  <tr>
                    <th scope="row">{row.header}</th>
                    {row.cells.map(cell => (
                      <td>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {open && notes.length > 0 && (
          <ul class={`${block}__table-refs`}>
            {notes.map(text => (
              <li>{text}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
