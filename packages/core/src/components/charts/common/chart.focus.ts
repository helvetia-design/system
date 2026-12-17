const CELL = '[role="gridcell"]'

type Root = ShadowRoot | null | undefined

/** The grid cell a keyboard event comes from, with its `data-row` and `data-cell` indexes. */
export const readGridCell = (event: Event): { row: number; cell: number } | undefined => {
  const target = event.target as Element | null
  if (target?.getAttribute?.('role') !== 'gridcell') return undefined
  return { row: Number(target.getAttribute('data-row') ?? 0), cell: Number(target.getAttribute('data-cell')) }
}

/**
 * Moves the tab stop to the focused cell now, not on the next render, so a Tab right after an arrow key
 * leaves from it. Returns the cell.
 */
export const moveTabStop = (root: Root, event: FocusEvent): SVGElement => {
  const target = event.target as SVGElement
  root?.querySelectorAll(CELL).forEach(element => element.setAttribute('tabindex', element === target ? '0' : '-1'))
  return target
}

/** True when the focus ring should show. A browser without `:focus-visible` always shows it. */
export const isFocusVisible = (target: Element): boolean => {
  try {
    return target.matches(':focus-visible')
  } catch {
    return true
  }
}

/** True when a grid cell has the focus, so it can be restored after the data changes. */
export const hasCellFocus = (root: Root): boolean => !!root?.activeElement?.matches?.(CELL)

/** Focuses the cell that holds the tab stop. */
export const restoreCellFocus = (root: Root): void => {
  root?.querySelector<SVGElement>(`${CELL}[tabindex="0"]`)?.focus()
}

/** Focuses the cell that matches the extra attribute selector, for example `[data-cell="2"]`. */
export const focusCell = (root: Root, selector: string): void => {
  root?.querySelector<SVGElement>(`${CELL}${selector}`)?.focus()
}

/** True when the open data table is wider than its wrapper. Returns `current` while the table is closed. */
export const tableScrolls = (wrap: HTMLElement | undefined, open: boolean, current: boolean): boolean =>
  open && wrap ? wrap.scrollWidth > wrap.clientWidth : current

export interface ChartGridKeyActions {
  /** Called for Enter and Space. */
  select: () => void
  /** The attribute selector of the cell a navigation key moves to, or `undefined` for a key the grid does not handle. */
  next: (key: string) => string | undefined
  /** Called before the focus moves. */
  onMove: () => void
}

/** Handles a key on a grid cell: selects on Enter and Space, moves the focus on a navigation key. */
export const handleGridKey = (event: KeyboardEvent, root: Root, actions: ChartGridKeyActions): void => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    actions.select()
    return
  }
  const selector = actions.next(event.key)
  if (selector === undefined) return
  event.preventDefault()
  actions.onMove()
  focusCell(root, selector)
}
