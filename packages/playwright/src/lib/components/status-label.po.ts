import { expect, Locator } from '@playwright/test'
import { PageObject } from './page-object'
import { E2ELocator } from '../page/utils'

export class DsStatusLabel extends PageObject {
  readonly label: Locator
  readonly icon: Locator
  readonly srText: Locator
  readonly badge: Locator
  readonly tooltip: Locator
  readonly badgeButton: Locator

  constructor(el: E2ELocator) {
    super(el)
    this.label = el.locator('[part="label"]')
    this.icon = el.locator('ds-icon')
    this.srText = el.locator('.sr-only')
    this.badge = el.locator('ds-badge[slot="badge"]')
    this.tooltip = el.locator('ds-tooltip')
    this.badgeButton = el.locator('button[slot="badge"]')
  }

  async assertToContainText(text: string) {
    await expect(this.el).toContainText(text)
  }

  async assertScreenReaderText(text: string) {
    await expect(this.srText).toHaveText(text)
  }

  async assertTruncated() {
    await expect(this.label).toHaveAttribute('tabindex', '0')
  }

  async assertNotTruncated() {
    await expect(this.label).not.toHaveAttribute('tabindex', /.*/)
    await expect(this.tooltip).toHaveCount(0)
  }

  async focusLabel() {
    await this.label.focus()
  }

  async assertTooltipText(text: string) {
    await expect(this.tooltip).toContainText(text)
  }

  async assertBadgeTopRight() {
    const host = await this.el.boundingBox()
    const badge = await this.badge.boundingBox()
    expect(badge!.x + badge!.width / 2).toBeGreaterThan(host!.x + host!.width / 2)
    expect(badge!.y + badge!.height / 2).toBeLessThan(host!.y + host!.height / 2)
  }

  /** The slotted native button is only a hit area: no browser button chrome, at least 24x24. */
  async assertBadgeButtonUnstyled() {
    await expect(this.badgeButton).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    await expect(this.badgeButton).toHaveCSS('border-top-width', '0px')
    await expect(this.badgeButton).toHaveCSS('padding-top', '0px')
    const box = (await this.badgeButton.boundingBox())!
    expect(box.width).toBeGreaterThanOrEqual(24)
    expect(box.height).toBeGreaterThanOrEqual(24)
  }

  async assertBadgeButtonTopRight() {
    const host = (await this.el.boundingBox())!
    const box = (await this.badgeButton.boundingBox())!
    expect(box.x + box.width / 2).toBeGreaterThan(host.x + host.width / 2)
    expect(box.y + box.height / 2).toBeLessThan(host.y + host.height / 2)
  }

  /** Glyph ink (descenders, the dot of "i") must never be clipped vertically. */
  async assertNotClippedVertically() {
    await expect(this.label).toHaveCSS('overflow-y', 'visible')
  }

  /** Icon-only is a circle: width equals height. */
  async assertIsCircle(height: number) {
    const box = (await this.el.boundingBox())!
    expect(Math.round(box.width)).toBe(height)
    expect(Math.round(box.height)).toBe(height)
  }
}
