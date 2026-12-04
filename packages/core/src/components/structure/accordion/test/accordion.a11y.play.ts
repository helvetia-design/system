import { DsAccordion, expect, test, type DsPage } from '@helvetia-design/playwright'
import { contrast, shadowSummary } from './accordion.contrast'

test('basic', async ({ page, a11y }) => {
  await page.mount(`
    <ds-accordion summary-title>
    <div slot="summary">Details</div>
    <div slot="content" class="s-bg-1 s-height-4rem"></div>
  </ds-accordion>`)
  await a11y('ds-accordion')
})

test('open', async ({ page, a11y }) => {
  await page.mount(`
    <ds-accordion summary-title open>
    <div slot="summary">Details</div>
    <div slot="content" class="s-bg-1 s-height-4rem"></div>
  </ds-accordion>`)
  await a11y('ds-accordion')
})

test('inverted', async ({ page, a11y }) => {
  await page.mount(`
    <div class="bg-primary p-base" data-testid="surface">
      <ds-accordion inverted>
        <span slot="summary">Standalone inverted</span>
        <p slot="content">Content.</p>
      </ds-accordion>
      <ds-accordion inverted button button-label-open="Close" button-label-close="Open">
        <p slot="content">Content.</p>
      </ds-accordion>
    </div>`)
  await a11y('[data-testid="surface"]')
})

test('role="group" with aria-labelledby when there is no visible heading', async ({ page, a11y }) => {
  await page.mount(`
    <div role="group" aria-labelledby="faq-label" data-testid="group">
      <span id="faq-label" hidden>Frequently asked questions</span>
      <ds-accordion group="faq"><span slot="summary">Question one</span><p slot="content">One.</p></ds-accordion>
      <ds-accordion group="faq"><span slot="summary">Question two</span><p slot="content">Two.</p></ds-accordion>
    </div>`)

  await a11y('[data-testid="group"]')
  const group = page.getByRole('group', { name: 'Frequently asked questions' })
  await expect(group).toBeVisible()
  await expect(group.getByRole('button')).toHaveCount(2)
  // The group must never be a landmark region.
  await expect(page.getByRole('region', { name: 'Frequently asked questions' })).toHaveCount(0)
  await expect(page.locator('[data-testid="group"]')).not.toHaveAttribute('role', 'region')
})

/**
 * CONTRAST — inverted accordion on bg-primary (1.4.3 text, 1.4.11 focus ring)
 * ─────────────────────────────────────────────────────
 */

test.describe('contrast inverted', () => {
  const mountInverted = async (page: DsPage) => {
    await page.mount(
      `<div class="bg-primary p-base"><ds-accordion inverted><span slot="summary">Inverted</span><p slot="content">Content.</p></ds-accordion></div>`,
    )
    // Selector-level nth keeps the E2ELocator type that DsAccordion needs (`.first()` returns a plain Locator).
    return page.locator('ds-accordion >> nth=0')
  }

  test('summary text base >= 4.5:1', async ({ page }) => {
    const accordion = await mountInverted(page)
    const result = await contrast(shadowSummary(accordion), 'text')
    expect(result.ratio, JSON.stringify(result)).toBeGreaterThanOrEqual(4.5)
  })

  test('summary text hover >= 4.5:1', async ({ page }) => {
    const accordion = await mountInverted(page)
    await shadowSummary(accordion).hover()
    const result = await contrast(shadowSummary(accordion), 'text')
    expect(result.ratio, JSON.stringify(result)).toBeGreaterThanOrEqual(4.5)
  })

  test('summary text active >= 4.5:1', async ({ page }) => {
    const accordion = await mountInverted(page)
    await shadowSummary(accordion).hover()
    await page.mouse.down()
    const result = await contrast(shadowSummary(accordion), 'text')
    await page.mouse.up()
    expect(result.ratio, JSON.stringify(result)).toBeGreaterThanOrEqual(4.5)
  })

  test('focus ring >= 3:1', async ({ page }) => {
    const accordion = await mountInverted(page)
    await page.keyboard.press('Tab')
    // the toggle button takes focus; the ring is drawn on the summary wrapper around it
    await expect(new DsAccordion(accordion).toggle).toBeFocused()
    const result = await contrast(shadowSummary(accordion), 'focus')
    expect(result.ratio, JSON.stringify(result)).toBeGreaterThanOrEqual(3)
  })

  test('open content text >= 4.5:1', async ({ page }) => {
    await page.mount(
      `<div class="bg-primary p-base"><ds-accordion inverted open><span slot="summary">Standalone</span><p slot="content">Content text.</p></ds-accordion></div>`,
    )
    const content = page.locator('p[slot="content"]')
    await expect(content).toBeVisible()
    const result = await contrast(content, 'text')
    expect(result.ratio, JSON.stringify(result)).toBeGreaterThanOrEqual(4.5)
  })

  test('marker icon >= 3:1', async ({ page }) => {
    const accordion = await mountInverted(page)
    const path = new DsAccordion(accordion).marker.locator('svg path').first()
    const result = await contrast(path, 'fill')
    expect(result.ratio, JSON.stringify(result)).toBeGreaterThanOrEqual(3)
  })
})
