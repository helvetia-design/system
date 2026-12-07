import { expect, Locator } from '@playwright/test'
import { PageObject } from './page-object'
import { DsClose } from './close.po'
import { E2ELocator } from '../page/utils'

export class DsModal extends PageObject {
  public readonly dialog: Locator
  public readonly title: Locator
  public readonly body: Locator
  public readonly close: DsClose

  constructor(el: E2ELocator) {
    super(el)
    this.dialog = el.locator('[part="dialog"]')
    this.title = el.locator('[part="title"]')
    this.body = el.locator('[part="body"]')
    this.close = new DsClose(el.locator('[part="close"]') as E2ELocator)
  }

  async clickClose() {
    await this.close.click()
  }

  async assertToBeOpen() {
    await expect(this.dialog).toHaveAttribute('open')
  }

  async assertToBeClosed() {
    await expect(this.el).not.toHaveAttribute('open')
  }

  async assertTitleText(text: string) {
    // The shadow h2[part="title"] contains a <slot name="header"> — slotted text
    // is in light DOM and not readable via the shadow locator. Query the slotted
    // element directly (ds-modal-header sets slot="header" on itself; direct usage
    // also uses slot="header").
    await expect(this.el.locator('[slot="header"]')).toContainText(text)
  }

  async present() {
    await this.el.evaluate((el: any) => el.present())
  }

  async dismiss() {
    await this.el.evaluate((el: any) => el.dismiss())
  }

  /** The native `<dialog>`'s `open` state — what actually blocks or releases the page. */
  async dialogOpen() {
    return this.dialog.evaluate((d: HTMLDialogElement) => d.open)
  }

  /** Whether the dialog is in the top layer as modal (makes the rest of the page inert). */
  async dialogIsModal() {
    return this.dialog.evaluate((d: HTMLDialogElement) => d.matches(':modal'))
  }
}
