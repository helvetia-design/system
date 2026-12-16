import { expect, Locator } from '@playwright/test'
import { PageObject } from './page-object'
import { E2ELocator } from '../page/utils'

export class DsChoiceList extends PageObject {
  public readonly list: Locator
  public readonly items: Locator

  constructor(el: E2ELocator) {
    super(el)
    this.list = el.locator('[part="list"]')
    this.items = el.locator('ds-choice-item')
  }

  /** The row (host element) with the given `value`. */
  item(value: string): Locator {
    return this.el.locator(`ds-choice-item[value="${value}"]`)
  }

  /** The element in a row that draws it: a link, a button or a div. */
  row(value: string): Locator {
    return this.item(value).locator('[part="item"]')
  }

  async assertSelected(...values: string[]) {
    const count = await this.items.count()
    for (let i = 0; i < count; i++) {
      const item = this.items.nth(i)
      const value = await item.getAttribute('value')
      await expect(item).toHaveAttribute('aria-selected', values.includes(value ?? '') ? 'true' : 'false')
    }
  }

  async assertFocused(value: string) {
    await expect(this.item(value)).toBeFocused()
  }

  async press(key: string) {
    await this.el.page().keyboard.press(key)
  }
}
