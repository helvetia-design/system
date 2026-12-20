import { Locator } from '@playwright/test'
import { E2ELocator } from '../page/utils'
import { DsSeriesChart } from './series-chart.po'

export class DsAreaChart extends DsSeriesChart {
  readonly areas: Locator
  readonly timelineAreas: Locator

  constructor(el: E2ELocator) {
    super(el, 'ds-area-chart')
    this.areas = el.locator('path.ds-area-chart__area')
    this.timelineAreas = el.locator('.ds-area-chart__timeline-line')
  }

  area(name: string): Locator {
    return this.el.locator(`path.ds-area-chart__area[data-series="${name}"]`)
  }

  /** Moves the pointer onto a data point. The point is found through its grid cell, because areas have no markers. */
  async hoverPoint(name: string, index: number) {
    const { x, y } = await this.cellCenter(name, index)
    await this.el.page().mouse.move(x, y)
  }

  async clickPoint(name: string, index: number) {
    const { x, y } = await this.cellCenter(name, index)
    await this.el.page().mouse.click(x, y)
  }

  /** Taps a data point. Needs a context with `hasTouch`. */
  async tapPoint(name: string, index: number) {
    const { x, y } = await this.cellCenter(name, index)
    await this.el.page().touchscreen.tap(x, y)
  }
}
