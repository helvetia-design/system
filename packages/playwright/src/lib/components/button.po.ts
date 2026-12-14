import { expect } from '@playwright/test'
import { PageObject } from './page-object'
import { E2ELocator } from '../page/utils'

export class DsButton extends PageObject {
  constructor(el: E2ELocator) {
    super(el)
  }

  async click() {
    await this.el.click()
  }

  async assertToContainText(text: string) {
    await expect(this.el).toContainText(text)
  }

  /** Computed accessible name and description of the inner native control, read from the accessibility tree (CDP). */
  async accessibleNameAndDescription(): Promise<{ name: string; description: string }> {
    const page = this.el.page()
    const cdp = await page.context().newCDPSession(page)
    await this.el.evaluate(host => host.setAttribute('data-ax-probe', ''))
    try {
      const { result } = await cdp.send('Runtime.evaluate', {
        expression: `document.querySelector('[data-ax-probe]').shadowRoot.querySelector('#button')`,
      })
      const { nodes } = await cdp.send('Accessibility.getPartialAXTree', {
        objectId: result.objectId,
        fetchRelatives: false,
      })
      const node = nodes[0]
      return { name: node?.name?.value ?? '', description: node?.description?.value ?? '' }
    } finally {
      await this.el.evaluate(host => host.removeAttribute('data-ax-probe'))
      await cdp.detach()
    }
  }

  async assertToBeDisabled() {
    await expect(this.el).toHaveAttribute('disabled')
  }

  async assertToBeEnabled() {
    await expect(this.el).not.toHaveAttribute('disabled')
  }
}
