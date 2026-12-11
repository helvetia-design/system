import { expect, Locator } from '@playwright/test'
import { PageObject } from './page-object'
import { DsClose } from './close.po'
import { E2ELocator } from '../page/utils'

export class DsToast extends PageObject {
  public readonly heading: Locator
  public readonly close: DsClose
  public readonly action: Locator
  public readonly liveRegion: Locator

  constructor(el: E2ELocator) {
    super(el)
    this.liveRegion = el.locator('[part="content"][aria-live]')
    this.heading = el.locator('[part="heading"]')
    this.close = new DsClose(el.locator('ds-close') as E2ELocator)
    this.action = el.locator('#action')
  }

  async clickClose() {
    await this.close.click()
  }

  async clickAction() {
    await this.action.click()
  }

  async assertToHaveHeading(text: string) {
    await expect(this.heading).toContainText(text)
  }

  async assertToContainText(text: string) {
    await expect(this.el).toContainText(text)
  }
}
