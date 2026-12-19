import { Locator } from '@playwright/test'
import { E2ELocator } from '../page/utils'
import { DsSeriesChart } from './series-chart.po'

export class DsLineChart extends DsSeriesChart {
  readonly seriesPaths: Locator
  readonly rangeBands: Locator

  constructor(el: E2ELocator) {
    super(el, 'ds-line-chart')
    this.seriesPaths = el.locator('path.ds-line-chart__line')
    this.rangeBands = el.locator('.ds-line-chart__range')
  }

  rangeBand(name: string): Locator {
    return this.el.locator(`.ds-line-chart__range[data-series="${name}"]`)
  }

  markers(name: string): Locator {
    return this.el.locator(`.ds-line-chart__marker[data-series="${name}"]`)
  }

  private async pointCenter(name: string, index: number) {
    const box = (await this.markers(name).nth(index).boundingBox())!
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }

  async hoverPoint(name: string, index: number) {
    const { x, y } = await this.pointCenter(name, index)
    await this.el.page().mouse.move(x, y)
  }

  async clickPoint(name: string, index: number) {
    const { x, y } = await this.pointCenter(name, index)
    await this.el.page().mouse.click(x, y)
  }

  seriesPath(name: string): Locator {
    return this.el.locator(`path.ds-line-chart__line[data-series="${name}"]`)
  }
}
