import { expect, Locator } from '@playwright/test'
import { PageObject } from './page-object'
import { E2ELocator } from '../page/utils'

export class DsBadge extends PageObject {
  private readonly badge: Locator
  private readonly icon: Locator
  private readonly srText: Locator

  constructor(el: E2ELocator) {
    super(el)
    this.badge = el.locator('[part="badge"]')
    this.icon = el.locator('ds-icon')
    this.srText = el.locator('.sr-only')
  }

  async assertToContainText(text: string) {
    await expect(this.badge).toContainText(text)
  }

  async assertToBeDot() {
    await expect(this.el).toHaveClass(/is-dot/)
  }

  async assertNotToBeDot() {
    await expect(this.el).not.toHaveClass(/is-dot/)
  }

  async assertScreenReaderText(text: string) {
    await expect(this.srText).toHaveText(text)
  }

  async assertVisibleTextHiddenFromAt() {
    await expect(this.badge).toHaveAttribute('aria-hidden', 'true')
  }

  async assertIconName(name: string) {
    await expect(this.icon).toHaveAttribute('name', name)
  }

  /** Inline after the label: inside the host and vertically centered, not pinned to the corner. */
  async assertInlineIn(host: E2ELocator) {
    const h = await host.boundingBox()
    const b = await this.el.boundingBox()
    expect(b!.x + b!.width).toBeLessThanOrEqual(h!.x + h!.width)
    expect(Math.abs(b!.y + b!.height / 2 - (h!.y + h!.height / 2))).toBeLessThan(3)
  }

  /** Host text color at 20% (semi-transparent fill). */
  async assertTinted() {
    await expect(this.el).toHaveCSS('background-color', /\/ 0\.2\)$/)
  }

  /** Opaque own fill (e.g. `color="danger"`). */
  async assertSolid() {
    await expect(this.el).not.toHaveCSS('background-color', /\//)
  }

  async assertHeight(px: number) {
    const box = (await this.el.boundingBox())!
    expect(Math.round(box.height)).toBe(px)
  }

  /** Glyph ink (descenders, the dot of "i") must never be clipped vertically. */
  async assertNotClippedVertically() {
    await expect(this.badge).toHaveCSS('overflow-y', 'visible')
    await expect(this.el).toHaveCSS('overflow-y', 'visible')
  }
}
