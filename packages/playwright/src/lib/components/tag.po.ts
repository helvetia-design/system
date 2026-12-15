import { expect, Locator } from '@playwright/test'
import { PageObject } from './page-object'
import { E2ELocator } from '../page/utils'

export class DsTag extends PageObject {
  private readonly closeButton: Locator
  readonly label: Locator
  readonly button: Locator
  readonly count: Locator
  readonly tooltip: Locator

  constructor(el: E2ELocator) {
    super(el)
    this.closeButton = el.locator('ds-close')
    this.label = el.locator('[part="label"]')
    this.button = el.locator('button[part="button"]')
    this.count = el.locator('[part="count"]')
    this.tooltip = el.locator('ds-tooltip')
  }

  async clickClose() {
    await this.closeButton.click()
  }

  async assertToContainText(text: string) {
    await expect(this.el).toContainText(text)
  }

  async assertCloseButton(visible: boolean) {
    await expect(this.closeButton).toHaveCount(visible ? 1 : 0)
  }

  async assertCloseTargetSize(min: number) {
    const box = await this.closeButton.boundingBox()
    expect(box!.width).toBeGreaterThanOrEqual(min)
    expect(box!.height).toBeGreaterThanOrEqual(min)
  }

  async toggle() {
    await this.button.click()
  }

  async assertPressed(pressed: boolean) {
    await expect(this.button).toHaveAttribute('aria-pressed', String(pressed))
  }

  async assertCountAtRightEnd() {
    const host = await this.el.boundingBox()
    const count = await this.count.boundingBox()
    expect(Math.round(count!.x + count!.width)).toBe(Math.round(host!.x + host!.width))
  }

  async assertTruncated() {
    await expect(this.label).toHaveAttribute('tabindex', '0')
  }

  async assertNotTruncated() {
    await expect(this.label).not.toHaveAttribute('tabindex', /.*/)
    await expect(this.tooltip).toHaveCount(0)
  }

  async assertTooltipText(text: string) {
    await expect(this.tooltip).toContainText(text)
  }

  async assertCloseName(name: string | RegExp) {
    await expect(this.closeButton.locator('#close')).toHaveAccessibleName(name)
  }

  /** The ✕ is a flush segment: full tag height, ending at the tag's right edge. */
  async assertCloseSegmentFlush() {
    const host = (await this.el.boundingBox())!
    const close = (await this.closeButton.boundingBox())!
    expect(Math.round(close.height)).toBe(Math.round(host.height))
    expect(Math.round(close.x + close.width)).toBe(Math.round(host.x + host.width))
  }

  /** Glyph ink (descenders, the dot of "i") must never be clipped vertically. */
  async assertNotClippedVertically() {
    await expect(this.label).toHaveCSS('overflow-y', 'visible')
  }

  async assertTooltipPresented() {
    await expect(this.tooltip).toHaveAttribute('aria-hidden', 'false')
  }
}
