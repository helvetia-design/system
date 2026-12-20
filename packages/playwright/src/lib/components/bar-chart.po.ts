import { Locator } from '@playwright/test'
import { E2ELocator } from '../page/utils'
import { DsChart } from './chart.po'

export class DsBarChart extends DsChart {
  readonly bars: Locator
  readonly dataLabels: Locator
  readonly hitAreas: Locator
  readonly swatches: Locator

  constructor(el: E2ELocator) {
    super(el, 'ds-bar-chart')
    this.bars = el.locator('path.ds-bar-chart__bar')
    this.dataLabels = el.locator('.ds-bar-chart__data-label')
    this.hitAreas = el.locator('.ds-bar-chart__hit')
    this.swatches = el.locator('.ds-bar-chart__swatch-dot')
  }

  bar(name: string): Locator {
    return this.el.locator(`path.ds-bar-chart__bar[data-name="${name}"]`)
  }

  /** The bars of one series, for a chart with series data. */
  seriesBars(series: string): Locator {
    return this.el.locator(`path.ds-bar-chart__bar[data-series="${series}"]`)
  }

  /** The grid cell of a bar, the element that takes keyboard focus. */
  cell(name: string): Locator {
    return this.el.locator(`[role="gridcell"][data-name="${name}"]`)
  }

  private async barCenter(name: string) {
    const box = (await this.bar(name).boundingBox())!
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }

  async hoverBar(name: string) {
    const { x, y } = await this.barCenter(name)
    await this.el.page().mouse.move(x, y)
  }

  async clickBar(name: string) {
    const { x, y } = await this.barCenter(name)
    await this.el.page().mouse.click(x, y)
  }

  /** Taps the middle of a bar. Needs a context with `hasTouch`. */
  async tapBar(name: string) {
    const { x, y } = await this.barCenter(name)
    await this.el.page().touchscreen.tap(x, y)
  }
}
