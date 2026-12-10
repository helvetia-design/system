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

/**
 * DISABLED — native `disabled` (4.1.2) plus a visible disabled look (F5), default and button mode.
 * 1.4.3 / 1.4.11 exempt inactive components, so only "differs from the enabled one" is asserted.
 * ─────────────────────────────────────────────────────
 */

test.describe('disabled', () => {
  const MODES = { summary: { attrs: '' }, button: { attrs: 'button' } } as const

  const accordion = (name: string, attrs: string) =>
    `<ds-accordion ${attrs}><span slot="summary">${name}</span><p slot="content">Content of ${name}.</p></ds-accordion>`

  const hostOf = (page: DsPage, name: string) =>
    page.locator('ds-accordion', { has: page.locator(`span[slot="summary"]:text-is("${name}")`) }).first()

  const button = (page: DsPage, name: string) => page.getByRole('button', { name, exact: true })

  const surfaces = {
    default: { attr: '', wrap: (inner: string) => `<div data-testid="surface">${inner}</div>` },
    inverted: {
      attr: 'inverted',
      wrap: (inner: string) => `<div class="bg-primary p-base" data-testid="surface">${inner}</div>`,
    },
  }

  const STATES = [
    { state: 'closed', attr: '', open: false, expanded: 'false' },
    { state: 'open', attr: 'open', open: true, expanded: 'true' },
  ] as const

  for (const [mode, { attrs }] of Object.entries(MODES)) {
    test(`${mode}: disabled and skipped in the Tab sequence`, async ({ page }) => {
      await page.mount(
        `<button data-testid="before">Before</button>${accordion('Disabled', `disabled ${attrs}`)}<button data-testid="after">After</button>`,
      )
      await expect(button(page, 'Disabled')).toBeDisabled()

      await page.getByTestId('before').focus()
      await page.keyboard.press('Tab')
      await expect(page.getByTestId('after')).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(page.getByTestId('before')).toBeFocused()
    })

    for (const { state, attr, open, expanded } of STATES) {
      test(`${mode} ${state}: Enter, Space and click leave aria-expanded unchanged`, async ({ page }) => {
        await page.mount(accordion('Disabled', `disabled ${attrs} ${attr}`))
        const summary = button(page, 'Disabled')

        await summary.focus()
        await expect(summary).not.toBeFocused()
        await page.keyboard.press('Enter')
        await page.keyboard.press('Space')
        await summary.click({ force: true })
        await page.waitForChanges()

        await expect(summary).toHaveAttribute('aria-expanded', expanded)
        await expect(page.locator('ds-accordion')).toHaveJSProperty('open', open)
      })
    }

    for (const [surface, { wrap, attr }] of Object.entries(surfaces)) {
      const all = `${attrs} ${attr}`

      test(`${mode} ${surface}: disabled summary color differs from the enabled one`, async ({ page }) => {
        await page.mount(wrap(`${accordion('Enabled', all)}${accordion('Disabled', `disabled ${all}`)}`))
        const color = (name: string) => shadowSummary(hostOf(page, name)).evaluate(el => getComputedStyle(el).color)
        expect(await color('Disabled')).not.toBe(await color('Enabled'))
      })

      test(`${mode} ${surface}: axe`, async ({ page, a11y }) => {
        await page.mount(
          wrap(
            `${accordion('Disabled closed', `disabled ${all}`)}${accordion('Disabled open', `disabled open ${all}`)}`,
          ),
        )
        await a11y('[data-testid="surface"]')
      })
    }
  }

  // Button mode renders no trailing marker by default, so the marker check is summary mode only.
  for (const [surface, { wrap, attr }] of Object.entries(surfaces)) {
    test(`summary ${surface}: disabled marker color differs from the enabled one`, async ({ page }) => {
      await page.mount(wrap(`${accordion('Enabled', attr)}${accordion('Disabled', `disabled ${attr}`)}`))
      const fill = (name: string) =>
        hostOf(page, name)
          .locator('[part="marker"]')
          .first()
          .locator('svg path')
          .first()
          .evaluate(el => getComputedStyle(el).fill)
      expect(await fill('Disabled')).not.toBe(await fill('Enabled'))
    })
  }
})
