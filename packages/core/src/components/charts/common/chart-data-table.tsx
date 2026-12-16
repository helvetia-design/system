import { h, type FunctionalComponent } from '@stencil/core'

export interface ChartDataTableRow {
  header: string
  cells: string[]
}

export interface ChartDataTableProps {
  /** BEM block of the chart that renders this part, for example `ds-line-chart`. */
  block: string
  id: string
  open: boolean
  /** True when the table is wider than its wrapper, which then becomes a focusable region. */
  scrolls: boolean
  toggleLabel: string
  caption: string
  /** Header of the first column, above the row headers. */
  cornerHeader: string
  columnHeaders: string[]
  /** Only read while the table is open. */
  rows: ChartDataTableRow[]
  /** Lines listed under the table, for example reference lines. */
  notes?: string[]
  onToggle: () => void
  onWrapRef: (el: HTMLDivElement | undefined) => void
}

export const ChartDataTable: FunctionalComponent<ChartDataTableProps> = props => {
  const { block, id, open, scrolls, caption, notes = [] } = props
  return (
    <div class={`${block}__table-block`}>
      <button
        type="button"
        class={`${block}__table-toggle`}
        aria-expanded={open ? 'true' : 'false'}
        aria-controls={id}
        onClick={props.onToggle}
      >
        {props.toggleLabel}
      </button>
      <div id={id} hidden={!open}>
        {open && (
          <div
            class={`${block}__table-wrap`}
            ref={el => props.onWrapRef(el)}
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
                {props.rows.map(row => (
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
