import { Locator } from '@playwright/test'
import { E2ELocator } from '../page/utils'
import { DsChart } from './chart.po'

/** Locators every series chart (line, area) shares: grid rows, crosshair, reference lines and timeline. */
export abstract class DsSeriesChart extends DsChart {
  readonly crosshair: Locator
  readonly hoverMarkers: Locator
  readonly refLines: Locator
  readonly refLabels: Locator
  readonly timeline: Locator
  readonly resetZoom: Locator
  readonly timelineHits: Locator
  readonly timelineTrack: Locator
  readonly liveRegion: Locator

  constructor(
    el: E2ELocator,
    protected readonly block: string,
  ) {
    super(el, block)
    this.crosshair = el.locator(`.${block}__crosshair`)
    this.hoverMarkers = el.locator(`.${block}__hover-marker`)
    this.refLines = el.locator(`.${block}__ref-line`)
    this.refLabels = el.locator(`.${block}__ref-label`)
    this.timeline = el.locator(`.${block}__timeline`)
    this.resetZoom = el.locator(`.${block}__reset`)
    this.timelineHits = el.locator(`.${block}__timeline-hit`)
    this.timelineTrack = el.locator(`.${block}__timeline-track`)
    this.liveRegion = el.locator('[role="status"]')
  }

  timelineHandle(handle: 'start' | 'end'): Locator {
    return this.el.locator(`.${this.block}__timeline-thumb[data-handle="${handle}"]`)
  }

  /** The transparent hit rectangle of a timeline thumb. */
  timelineHit(handle: 'start' | 'end'): Locator {
    return this.timelineHandle(handle).locator(`.${this.block}__timeline-hit`)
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

  /** Clicks the timeline track at a fraction (0 to 1) of its width. */
  async clickTimelineAt(fraction: number) {
    const track = (await this.timelineTrack.boundingBox())!
    await this.el.page().mouse.click(track.x + track.width * fraction, track.y + track.height / 2)
  }

  /** The grid cell of a series at a position in that series, counting only the visible points. */
  cell(series: string, index: number): Locator {
    return this.el.locator(`[role="row"][data-series="${series}"] [role="gridcell"]`).nth(index)
  }

  /** The grid cell at a zero-based row and position, which also tells apart series that share a name. */
  cellAt(rowIndex: number, index: number): Locator {
    return this.el.locator('[role="row"]').nth(rowIndex).locator('[role="gridcell"]').nth(index)
  }

  /** Screen center of a data point, read from its grid cell. */
  async cellCenter(series: string, index: number) {
    const box = (await this.cell(series, index).boundingBox())!
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }

  get valueGradientStops(): Locator {
    return this.el.locator(`linearGradient.${this.block}__value-gradient stop`)
  }

  seriesGroup(name: string): Locator {
    return this.el.locator(`g.${this.block}__series[data-series="${name}"]`)
  }
}
