import { expect } from '@playwright/test'
import { PageObject } from './page-object'
import { E2ELocator } from '../page/utils'

export class DsCard extends PageObject {
  constructor(el: E2ELocator) {
    super(el)
  }

  async assertToContainText(text: string) {
    await expect(this.el).toContainText(text)
  }

  private async boxes(slotted: E2ELocator) {
    const card = (await this.el.locator('#card').boundingBox())!
    const item = (await slotted.boundingBox())!
    return { card, item, cx: item.x + item.width / 2, cy: item.y + item.height / 2 }
  }

  /** Slotted badge is centered on the card's top-right corner. */
  async assertBadgePinnedTopRight(badge: E2ELocator) {
    const { card, cx, cy } = await this.boxes(badge)
    expect(Math.abs(cx - (card.x + card.width))).toBeLessThan(16)
    expect(Math.abs(cy - card.y)).toBeLessThan(3)
  }

  /** Slotted badge is NOT on the corner (old first-child positioning is gone). */
  async assertBadgeNotPinned(badge: E2ELocator) {
    const { card, cy } = await this.boxes(badge)
    expect(Math.abs(cy - card.y)).toBeGreaterThan(8)
  }

  /** Slotted label sits on the card's top edge, aligned left, center or right. */
  async assertLabelOnTopEdge(label: E2ELocator, position: 'left' | 'center' | 'right') {
    const { card, item, cx, cy } = await this.boxes(label)
    expect(Math.abs(cy - card.y)).toBeLessThan(3)
    const mid = card.x + card.width / 2
    if (position === 'center') expect(Math.abs(cx - mid)).toBeLessThan(2)
    if (position === 'left') expect(item.x + item.width).toBeLessThan(mid + item.width / 2 + 1)
    if (position === 'left') expect(cx).toBeLessThan(mid)
    if (position === 'right') expect(cx).toBeGreaterThan(mid)
  }
}

export class DsCardTitle extends PageObject {
  constructor(el: E2ELocator) {
    super(el)
  }

  async assertToContainText(text: string) {
    await expect(this.el).toContainText(text)
  }
}

export class DsCardSubtitle extends PageObject {
  constructor(el: E2ELocator) {
    super(el)
  }

  async assertToContainText(text: string) {
    await expect(this.el).toContainText(text)
  }
}

export class DsCardContent extends PageObject {
  constructor(el: E2ELocator) {
    super(el)
  }

  async assertToContainText(text: string) {
    await expect(this.el).toContainText(text)
  }
}

export class DsCardActions extends PageObject {
  constructor(el: E2ELocator) {
    super(el)
  }
}

export class DsCardHeader extends PageObject {
  constructor(el: E2ELocator) {
    super(el)
  }

  async assertToContainText(text: string) {
    await expect(this.el).toContainText(text)
  }
}
