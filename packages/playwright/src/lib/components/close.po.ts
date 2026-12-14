import { expect } from '@playwright/test'
import { PageObject } from './page-object'
import { E2ELocator } from '../page/utils'

export class DsClose extends PageObject {
  constructor(el: E2ELocator) {
    super(el)
  }

  async click() {
    await this.el.click()
  }

  async assertAccessibleName(name: string | RegExp) {
    await expect(this.el.locator('#close')).toHaveAccessibleName(name)
  }
}
