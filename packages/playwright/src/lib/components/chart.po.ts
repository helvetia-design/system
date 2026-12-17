import { Locator } from '@playwright/test'
import { E2ELocator } from '../page/utils'
import { PageObject } from './page-object'

/** Locators every chart shares. `block` is the BEM block of the chart, for example `ds-line-chart`. */
export abstract class DsChart extends PageObject {
  readonly chart: Locator
  readonly plot: Locator
  readonly figure: Locator
  readonly summary: Locator
  readonly heading: Locator
  readonly subheading: Locator
  readonly legend: Locator
  readonly legendItems: Locator
  readonly legendTitle: Locator
  readonly legendList: Locator
  readonly tooltip: Locator
  readonly xAxisGroup: Locator
  readonly yAxisGroup: Locator
  readonly xTickTexts: Locator
  readonly yTickTexts: Locator
  readonly gridLines: Locator
  readonly axisLabels: Locator
  readonly grid: Locator
  readonly cells: Locator
  readonly focusRing: Locator
  readonly tableToggle: Locator
  readonly table: Locator
  readonly tableRegion: Locator

  constructor(el: E2ELocator, block: string) {
    super(el)
    this.chart = el.locator('svg[part="chart"]')
    this.plot = el.locator(`.${block}__plot`)
    this.figure = el.locator(`figure.${block}`)
    this.summary = el.locator(`.${block}__summary`)
    this.heading = el.locator(`.${block}__heading`)
    this.subheading = el.locator(`.${block}__subheading`)
    this.legend = el.locator('[part="legend"]')
    this.legendItems = el.locator('[part="legend-item"]')
    this.legendTitle = el.locator(`.${block}__legend-title`)
    this.legendList = el.locator(`.${block}__legend-list`)
    this.tooltip = el.locator('[part="tooltip"]')
    this.xAxisGroup = el.locator(`.${block}__x-axis`)
    this.yAxisGroup = el.locator(`.${block}__y-axis`)
    this.xTickTexts = el.locator(`.${block}__x-axis .${block}__tick-text`)
    this.yTickTexts = el.locator(`.${block}__y-axis .${block}__tick-text`)
    this.gridLines = el.locator(`.${block}__grid-line`)
    this.axisLabels = el.locator(`.${block}__axis-label`)
    this.grid = el.locator('[role="grid"]')
    this.cells = el.locator('[role="gridcell"]')
    this.focusRing = el.locator(`.${block}__focus-ring`)
    this.tableToggle = el.locator(`.${block}__table-toggle`)
    this.table = el.locator(`table.${block}__table`)
    this.tableRegion = el.locator(`.${block}__table-wrap`)
  }

  legendItem(name: string): Locator {
    return this.legendItems.filter({ hasText: name })
  }

  /** Taps a fraction (0 to 1) of the chart box. Needs a context with `hasTouch`. */
  async tapAt(xFraction: number, yFraction = 0.5) {
    const box = (await this.chart.boundingBox())!
    await this.el.page().touchscreen.tap(box.x + box.width * xFraction, box.y + box.height * yFraction)
  }

  /** Moves the pointer to a fraction (0 to 1) of the chart box. */
  async hoverAt(xFraction: number, yFraction = 0.5) {
    const box = (await this.chart.boundingBox())!
    await this.el.page().mouse.move(box.x + box.width * xFraction, box.y + box.height * yFraction)
  }
}
