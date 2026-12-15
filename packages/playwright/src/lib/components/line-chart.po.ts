import { Locator } from '@playwright/test'
import { E2ELocator } from '../page/utils'
import { DsChart } from './chart.po'

export class DsLineChart extends DsChart {
  readonly seriesPaths: Locator
  readonly crosshair: Locator
  readonly hoverMarkers: Locator
  readonly refLines: Locator
  readonly refLabels: Locator
  readonly rangeBands: Locator
  readonly timeline: Locator
  readonly resetZoom: Locator
  readonly timelineHits: Locator
  readonly timelineTrack: Locator
  readonly liveRegion: Locator

  constructor(el: E2ELocator) {
    super(el, 'ds-line-chart')
    this.seriesPaths = el.locator('path.ds-line-chart__line')
    this.crosshair = el.locator('.ds-line-chart__crosshair')
    this.hoverMarkers = el.locator('.ds-line-chart__hover-marker')
    this.refLines = el.locator('.ds-line-chart__ref-line')
    this.refLabels = el.locator('.ds-line-chart__ref-label')
    this.rangeBands = el.locator('.ds-line-chart__range')
    this.timeline = el.locator('.ds-line-chart__timeline')
    this.resetZoom = el.locator('.ds-line-chart__reset')
    this.timelineHits = el.locator('.ds-line-chart__timeline-hit')
    this.timelineTrack = el.locator('.ds-line-chart__timeline-track')
    this.liveRegion = el.locator('[role="status"]')
  }

  timelineHandle(handle: 'start' | 'end'): Locator {
    return this.el.locator(`.ds-line-chart__timeline-thumb[data-handle="${handle}"]`)
  }

  /** The transparent hit rectangle of a timeline thumb. */
  timelineHit(handle: 'start' | 'end'): Locator {
    return this.timelineHandle(handle).locator('.ds-line-chart__timeline-hit')
  }

  /** Drags a timeline handle to a fraction (0 to 1) of the timeline track. */
  async dragTimelineHandle(handle: 'start' | 'end', toFraction: number) {
    const page = this.el.page()
    const track = (await this.timelineTrack.boundingBox())!
    const thumb = (await this.timelineHandle(handle).boundingBox())!
    const y = thumb.y + thumb.height / 2
    await page.mouse.move(thumb.x + thumb.width / 2, y)
    await page.mouse.down()
    await page.mouse.move(track.x + track.width * toFraction, y, { steps: 8 })
    await page.mouse.up()
  }

  /** Taps the timeline track at a fraction (0 to 1) of its width. */
  async tapTimelineAt(fraction: number) {
    const track = (await this.timelineTrack.boundingBox())!
    await this.el.page().touchscreen.tap(track.x + track.width * fraction, track.y + track.height / 2)
  }

  /** The grid cell of a series at a position in that series, counting only the visible points. */
  cell(series: string, index: number): Locator {
    return this.el.locator(`[role="row"][data-series="${series}"] [role="gridcell"]`).nth(index)
  }

  /** The grid cell at a zero-based row and position, which also tells apart series that share a name. */
  cellAt(rowIndex: number, index: number): Locator {
    return this.el.locator('[role="row"]').nth(rowIndex).locator('[role="gridcell"]').nth(index)
  }

  /** Clicks the timeline track at a fraction (0 to 1) of its width. */
  async clickTimelineAt(fraction: number) {
    const track = (await this.timelineTrack.boundingBox())!
    await this.el.page().mouse.click(track.x + track.width * fraction, track.y + track.height / 2)
  }

  rangeBand(name: string): Locator {
    return this.el.locator(`.ds-line-chart__range[data-series="${name}"]`)
  }

  get valueGradientStops(): Locator {
    return this.el.locator('linearGradient.ds-line-chart__value-gradient stop')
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

  seriesGroup(name: string): Locator {
    return this.el.locator(`g.ds-line-chart__series[data-series="${name}"]`)
  }

  seriesPath(name: string): Locator {
    return this.el.locator(`path.ds-line-chart__line[data-series="${name}"]`)
  }
}
