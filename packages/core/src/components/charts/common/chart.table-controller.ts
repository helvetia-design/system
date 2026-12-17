import { tableScrolls } from './chart.focus'

/** Open state and scroll state of a chart's data table. `update` re-renders the chart after a change. */
export class ChartTableController {
  open = false
  scrolls = false
  private wrap?: HTMLDivElement

  constructor(private readonly update: () => void) {}

  setOpen(open: boolean) {
    if (open === this.open) return
    this.open = open
    this.update()
  }

  toggle = () => this.setOpen(!this.open)

  wrapRef = (el: HTMLDivElement | undefined) => {
    this.wrap = el
  }

  /** Call after each render: the table wrapper becomes a focusable region when the table is wider than it. */
  syncScroll() {
    const scrolls = tableScrolls(this.wrap, this.open, this.scrolls)
    if (scrolls === this.scrolls) return
    this.scrolls = scrolls
    this.update()
  }
}
