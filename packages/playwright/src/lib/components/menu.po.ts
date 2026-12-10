import { expect, Locator } from '@playwright/test'
import { PageObject } from './page-object'
import { E2ELocator } from '../page/utils'

export class DsMenu extends PageObject {
  public readonly panel: Locator

  constructor(el: E2ELocator) {
    super(el)
    this.panel = el.locator('[part="panel"]')
  }

  item(text: string | RegExp): Locator {
    return this.el.locator(':scope > ds-menu-item').filter({ hasText: text })
  }

  async assertToBeOpen() {
    await expect(this.el).toHaveAttribute('open', '')
  }

  async assertToBeClosed() {
    await expect(this.el).not.toHaveAttribute('open', '')
  }
}
