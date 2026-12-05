import {
  MOVEMENT_PROPERTIES,
  mountAnimated,
  recordMotion,
  DsAccordion,
  expect,
  test,
  type DsPage,
} from '@helvetia-design/playwright'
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
    await expect(shadowSummary(accordion)).toBeFocused()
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

/**
 * MOTION — reduced motion opens the content instantly (motion-plan gate 4; 2.3.3, 2.4.7)
 * ─────────────────────────────────────────────────────
 * Timing is not asserted here; the animated cases need `config.animated` (mountAnimated).
 */

test.describe('motion', () => {
  const MARKUP = `<ds-accordion><span slot="summary">Details</span><p slot="content"><a href="#more">More</a></p></ds-accordion>`
  // Expand/collapse properties: none of them may run under reduce.
  const EXPAND = [...MOVEMENT_PROPERTIES, 'content-visibility', 'visibility']

  test('reduce: keyboard toggle opens instantly, focus ring inside is not clipped', async ({ page, a11y }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await mountAnimated(page, MARKUP)
    const summary = page.getByRole('button', { name: 'Details' })
    await summary.focus()

    const motion = recordMotion(page)
    await page.keyboard.press('Enter')
    await expect(summary).toHaveAttribute('aria-expanded', 'true')
    expect((await motion).filter(p => EXPAND.includes(p))).toEqual([])

    await page.keyboard.press('Tab')
    const link = page.getByRole('link', { name: 'More' })
    await expect(link).toBeFocused()
    // walk the composed tree from the link up to the host: no ancestor may clip the outline
    const clipping = await link.evaluate(el => {
      const found: string[] = []
      let node: Element | null = el
      while (node && node.localName !== 'ds-accordion') {
        node = node.assignedSlot ?? node.parentElement ?? ((node.getRootNode() as ShadowRoot).host || null)
        if (node && /hidden|clip/.test(getComputedStyle(node).overflow)) found.push(node.id || node.localName)
      }
      return found
    })
    expect(clipping).toEqual([])
    await a11y('ds-accordion')
  })

  test('reduce: keyboard toggle closes instantly and hides the content', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await mountAnimated(page, MARKUP.replace('<ds-accordion>', '<ds-accordion open>'))
    const summary = page.getByRole('button', { name: 'Details' })
    await summary.focus()

    const motion = recordMotion(page)
    await page.keyboard.press('Enter')
    await expect(summary).toHaveAttribute('aria-expanded', 'false')
    expect((await motion).filter(p => EXPAND.includes(p))).toEqual([])
    await expect(page.getByRole('link', { name: 'More' })).toBeHidden()
  })

  // Stale if the preference flips while open: content would stay clipped. Assert after the toggle has rendered.
  test('reduce: is-animating is never set by a toggle, content is not clipped once open', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await mountAnimated(page, MARKUP)
    const host = page.locator('ds-accordion')
    const summary = page.getByRole('button', { name: 'Details' })
    await summary.click()
    await expect(summary).toHaveAttribute('aria-expanded', 'true')
    await page.waitForChanges()
    await expect(host).not.toHaveClass(/is-animating/)
    await expect(host.locator('#content')).toHaveCSS('overflow', 'visible')
  })

  // Control for the reduce test: the same assertions observe is-animating when motion runs.
  test('no-preference: is-animating is set during the expand and cleared after', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await mountAnimated(
      page,
      MARKUP.replace('<ds-accordion>', '<ds-accordion style="--ds-alias-motion-duration-moderate: 600ms">'),
    )
    const host = page.locator('ds-accordion')
    const summary = page.getByRole('button', { name: 'Details' })
    await summary.focus()

    const motion = recordMotion(page)
    await page.keyboard.press('Enter')
    await expect(summary).toHaveAttribute('aria-expanded', 'true')
    await expect(host).toHaveClass(/is-animating/)
    await expect(host.locator('#content')).toHaveCSS('overflow', 'hidden')
    expect(await motion).toContain('grid-template-rows')
    await expect(host).not.toHaveClass(/is-animating/)
    await expect(host.locator('#content')).toHaveCSS('overflow', 'visible')
  })
})
