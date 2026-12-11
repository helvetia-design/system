import { expect, Locator } from '@playwright/test'
import { E2ELocator } from '../page/utils'
import { PageObject } from './page-object'

export class DsSegment extends PageObject {
  constructor(el: E2ELocator) {
    super(el)
  }

  itemInput(value: string): Locator {
    return this.el.locator(`#group input[value="${value}"]`)
  }

  itemBadge(value: string): Locator {
    return this.el.locator(`#group label:has(input[value="${value}"]) ds-badge`)
  }

  /** The badge sits inline in the label, after the text (never overlapping it). */
  async assertBadgeAfterLabel(value: string) {
    const label = (await this.el
      .locator(`#group label:has(input[value="${value}"]) #content > .item-label`)
      .boundingBox())!
    const badge = (await this.itemBadge(value).boundingBox())!
    expect(badge.x).toBeGreaterThan(label.x)
    expect(badge.x + badge.width).toBeLessThanOrEqual(label.x + label.width + 1)
  }

  itemLabel(value: string): Locator {
    return this.el.locator(`#group label:has(input[value="${value}"])`)
  }

  async select(value: string) {
    await this.itemInput(value).click()
  }

  async assertSelectedValue(value: string) {
    await expect(this.itemInput(value)).toBeChecked()
  }

  async assertNoSelection() {
    const inputs = this.el.locator('#group input[type="radio"]')
    const count = await inputs.count()
    for (let i = 0; i < count; i++) {
      await expect(inputs.nth(i)).not.toBeChecked()
    }
  }

  async assertToBeDisabled() {
    const inputs = this.el.locator('#group input[type="radio"]')
    const count = await inputs.count()
    for (let i = 0; i < count; i++) {
      await expect(inputs.nth(i)).toBeDisabled()
    }
  }
}
