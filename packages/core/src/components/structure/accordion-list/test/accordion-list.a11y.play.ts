import {
  MOVEMENT_PROPERTIES,
  mountAnimated,
  recordMotion,
  DsAccordionList,
  expect,
  test,
  type DsPage,
} from '@helvetia-design/playwright'
import type { Page } from '@playwright/test'
import { contrast, shadowSummary } from '../../accordion/test/accordion.contrast'

/**
 * HELPERS
 * ─────────────────────────────────────────────────────
 */

const row = (summary: string, attrs = '', content = `<p slot="content">Answer to ${summary}.</p>`) => `
  <ds-accordion-list ${attrs}>
    <span slot="summary">${summary}</span>
    ${content}
  </ds-accordion-list>`

/** Nested rows go straight into the parent's content slot. */
const child = (summary: string, attrs = '') =>
  row(summary, `slot="content" ${attrs}`, `<p slot="content">Answer to ${summary}.</p>`)

/** Optional `ds-list > li` wrapper: list semantics, `size="lg"` and `inverted` cascade. */
const listRow = (summary: string, attrs = '') => `<li>${row(summary, attrs)}</li>`

/** Summary button of the accordion whose summary slot holds `name` (native `button` in the shadow root). */
const summaryButton = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

/**
 * AXE — standalone rows
 * ─────────────────────────────────────────────────────
 */

const ROWS = '[data-testid="rows"]'
const rows = (inner: string) => `<div data-testid="rows">${inner}</div>`

test.describe('axe', () => {
  test('closed', async ({ page, a11y }) => {
    await page.mount(rows(`${row('Question one', 'group="faq"')}${row('Question two', 'group="faq"')}`))
    await a11y(ROWS)
  })

  test('open with markers', async ({ page, a11y }) => {
    await page.mount(
      rows(`
        ${row('Caret open', 'group="faq" open')}
        ${row('Plus minus', 'group="faq" marker="plus-minus"')}
        ${row('Marker left', 'group="faq" marker-position="left"')}
        ${row('No marker', 'group="faq" marker="none"')}`),
    )
    await a11y(ROWS)
  })

  test('nested', async ({ page, a11y }) => {
    await page.mount(
      rows(`
        ${row('Switzerland', 'open', `${child('Bern', 'open')}${child('Zurich')}`)}
        ${row('Belgium', 'open', `${child('Brussels')}${child('Antwerp', 'open')}`)}`),
    )
    // Both parents open, so every nested row is rendered (axe skips hidden content) and really sits in
    // the parent's content slot.
    for (const [parent, children] of [
      ['Switzerland', ['Bern', 'Zurich']],
      ['Belgium', ['Brussels', 'Antwerp']],
    ] as const) {
      const parentRow = page.locator('ds-accordion-list', {
        has: page.locator(`span[slot="summary"]:text-is("${parent}")`),
      })
      await expect(parentRow.first().locator(':scope > ds-accordion-list[slot="content"]')).toHaveCount(2)
      for (const name of children) {
        await expect(summaryButton(page, name)).toBeVisible()
      }
    }
    await a11y(ROWS)
  })

  test('open row without region landmark', async ({ page, a11y }) => {
    await page.mount(rows(`${row('Question one', 'open')}${row('Question two')}`))
    await expect(page.getByText('Answer to Question one.')).toBeVisible()
    await a11y(ROWS)
  })

  test('nested open rows two levels deep', async ({ page, a11y }) => {
    await page.mount(rows(row('Switzerland', 'open', `${child('Bern', 'open')}${child('Zurich', 'open')}`)))
    await expect(page.getByText('Answer to Zurich.')).toBeVisible()
    await a11y(ROWS)
  })

  test('inverted', async ({ page, a11y }) => {
    await page.mount(`
      <div class="bg-primary p-base" data-testid="surface">
        ${row('Inverted closed', 'inverted')}${row('Inverted open', 'inverted open')}
      </div>`)
    await a11y('[data-testid="surface"]')
  })
})

/**
 * AXE — rows in `ds-list > li`
 * ─────────────────────────────────────────────────────
 */

test.describe('in ds-list', () => {
  test('closed and open', async ({ page, a11y }) => {
    await page.mount(
      `<ds-list>${listRow('Question one', 'group="faq"')}${listRow('Question two', 'group="faq" open')}</ds-list>`,
    )
    await a11y('ds-list')
  })

  test('lg', async ({ page, a11y }) => {
    await page.mount(`<ds-list size="lg">${listRow('Large closed')}${listRow('Large open', 'open')}</ds-list>`)
    await a11y('ds-list')
  })

  test('inverted', async ({ page, a11y }) => {
    await page.mount(`
      <div class="bg-primary p-base" data-testid="surface">
        <ds-list inverted>${listRow('Inverted closed')}${listRow('Inverted open', 'open')}</ds-list>
      </div>`)
    await a11y('[data-testid="surface"]')
  })

  test('ds-list exposes a list with N items, one row each', async ({ page }) => {
    await page.mount(
      `<ds-list>${listRow('Question one', 'group="faq"')}${listRow('Question two', 'group="faq"')}${listRow('Question three', 'group="faq"')}</ds-list>`,
    )

    await expect(page.locator('ds-list')).toMatchAriaSnapshot(`
      - list:
        - listitem:
          - heading "Question one" [level=3]:
            - button "Question one" [expanded=false]
        - listitem:
          - heading "Question two" [level=3]:
            - button "Question two" [expanded=false]
        - listitem:
          - heading "Question three" [level=3]:
            - button "Question three" [expanded=false]
    `)
  })

  test('adds no role to the host', async ({ page }) => {
    await page.mount(`<ds-list>${listRow('Question one')}</ds-list>`)
    await expect(page.locator('ds-accordion-list')).not.toHaveAttribute('role')
    await expect(page.locator('ds-list li')).toHaveCount(1)
  })
})

/**
 * SEMANTICS — grouping patterns (ds-accordion-brief.md, "Accessibility contract")
 * ─────────────────────────────────────────────────────
 */

test.describe('semantics', () => {
  test('stacked rows expose one heading and button per row, no list', async ({ page }) => {
    await page.mount(rows(`${row('Question one', 'group="faq"')}${row('Question two', 'group="faq"')}`))

    await expect(page.locator(ROWS)).toMatchAriaSnapshot(`
      - heading "Question one" [level=3]:
        - button "Question one" [expanded=false]
      - heading "Question two" [level=3]:
        - button "Question two" [expanded=false]
    `)
    await expect(page.getByRole('list')).toHaveCount(0)
  })

  // F11: list panels are plain containers, not landmarks (APG: avoid region when there are many panels).
  test('nested rows: no region landmark at any level', async ({ page }) => {
    await page.mount(
      rows(`${row('Switzerland', 'open', `${child('Bern', 'open')}${child('Zurich')}`)}${row('Belgium')}`),
    )

    await expect(page.locator(ROWS)).toMatchAriaSnapshot(`
      - heading "Switzerland" [level=3]:
        - button "Switzerland" [expanded=true]
      - heading "Bern" [level=3]:
        - button "Bern" [expanded=true]
      - paragraph: Answer to Bern.
      - heading "Zurich" [level=3]:
        - button "Zurich" [expanded=false]
      - heading "Belgium" [level=3]:
        - button "Belgium" [expanded=false]
    `)
    await expect(page.getByRole('region')).toHaveCount(0)
  })

  test('heading above: summary-level nests under the section heading', async ({ page, a11y }) => {
    await page.mount(`
      <section data-testid="faq">
        <h2>Frequently asked questions</h2>
        ${row('Question one', 'summary-level="h3"')}${row('Question two', 'summary-level="h3"')}
      </section>`)

    await a11y('[data-testid="faq"]')
    await expect(page.getByRole('heading', { level: 2, name: 'Frequently asked questions' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 3 })).toHaveCount(2)
    await expect(
      page.getByRole('heading', { level: 3, name: 'Question one' }).getByRole('button'),
    ).toHaveAccessibleName('Question one')
  })

  test('summary-level is configurable', async ({ page }) => {
    await page.mount(row('Level four', 'summary-level="h4"'))
    await expect(page.getByRole('heading', { level: 4, name: 'Level four' })).toBeVisible()
  })
})

/**
 * ARIA STATE
 * ─────────────────────────────────────────────────────
 */

test.describe('aria', () => {
  test('summary is a native button with aria-expanded and aria-controls the panel, no region', async ({ page }) => {
    await page.mount(row('Question one'))
    const accordion = new DsAccordionList(page.locator('ds-accordion-list'))

    await expect(accordion.summary).toHaveJSProperty('tagName', 'BUTTON')
    await expect(accordion.summary).toHaveAttribute('type', 'button')
    await expect(accordion.summary).toHaveAttribute('aria-expanded', 'false')
    await expect(accordion.summary).toHaveAttribute('aria-controls', 'content')
    await expect(accordion.content).toHaveAttribute('id', 'content')
    await expect(accordion.content).toBeHidden()
    // ARIA 1.2 prohibits aria-labelledby on a generic div, so both attributes must be gone.
    await expect(accordion.content).not.toHaveAttribute('role')
    await expect(accordion.content).not.toHaveAttribute('aria-labelledby')

    await accordion.clickSummary()

    await expect(accordion.summary).toHaveAttribute('aria-expanded', 'true')
    await expect(accordion.content).toBeVisible()
    await expect(page.getByText('Answer to Question one.')).toBeVisible()
    await expect(page.getByRole('region')).toHaveCount(0)
  })

  test('aria-controls resolves to the visible panel that holds the content (flat + nested)', async ({ page }) => {
    await page.mount(row('Switzerland', 'open', child('Bern', 'open')))

    for (const name of ['Switzerland', 'Bern']) {
      const panel = await summaryButton(page, name).evaluate(button => {
        const target = (button.getRootNode() as ShadowRoot).getElementById(button.getAttribute('aria-controls') ?? '')
        const slot = target?.querySelector<HTMLSlotElement>('slot[name="content"]')
        return {
          part: target?.getAttribute('part') ?? null,
          visible: !!target && target.checkVisibility(),
          slotted: slot?.assignedElements().length ?? 0,
        }
      })
      expect(panel.part, name).toBe('content')
      expect(panel.visible, name).toBe(true)
      expect(panel.slotted, name).toBeGreaterThan(0)
    }
    await expect(page.getByRole('region')).toHaveCount(0)
  })

  test('group: opening a row sets aria-expanded=false on the other row', async ({ page }) => {
    await page.mount(`${row('Question one', 'group="faq" open')}${row('Question two', 'group="faq"')}`)

    await expect(summaryButton(page, 'Question one')).toHaveAttribute('aria-expanded', 'true')
    await summaryButton(page, 'Question two').focus()
    await page.keyboard.press('Enter')
    await expect(summaryButton(page, 'Question two')).toHaveAttribute('aria-expanded', 'true')
    await expect(summaryButton(page, 'Question one')).toHaveAttribute('aria-expanded', 'false')
  })
})

/**
 * DISABLED — native `disabled` (4.1.2) plus a visible disabled color (F5)
 * 1.4.3 / 1.4.11 exempt inactive components, so only "differs from base" is asserted, not a ratio.
 * ─────────────────────────────────────────────────────
 */

test.describe('disabled', () => {
  const pair = (attrs = '') => `
    <button data-testid="before">Before</button>
    ${row('Enabled row', attrs)}
    ${row('Disabled row', `disabled ${attrs}`)}
    <button data-testid="after">After</button>`

  const hostOf = (page: Page, name: string) =>
    page.locator('ds-accordion-list', { has: page.locator(`span[slot="summary"]:text-is("${name}")`) }).first()

  test('summary is disabled and skipped in the Tab sequence', async ({ page }) => {
    await page.mount(
      `<button data-testid="before">Before</button>${row('Disabled row', 'disabled')}<button data-testid="after">After</button>`,
    )
    await expect(summaryButton(page, 'Disabled row')).toBeDisabled()

    await page.getByTestId('before').focus()
    await page.keyboard.press('Tab')
    await expect(page.getByTestId('after')).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(page.getByTestId('before')).toBeFocused()
  })

  const STATES = [
    { state: 'closed', attr: '', open: false, expanded: 'false' },
    { state: 'open', attr: 'open', open: true, expanded: 'true' },
  ] as const

  for (const { state, attr, open, expanded } of STATES) {
    test(`${state}: Enter, Space and click leave aria-expanded unchanged`, async ({ page }) => {
      await page.mount(row('Disabled row', `disabled ${attr}`))
      const button = summaryButton(page, 'Disabled row')

      await button.focus()
      await expect(button).not.toBeFocused()
      await page.keyboard.press('Enter')
      await page.keyboard.press('Space')
      await button.click({ force: true })
      await page.waitForChanges()

      await expect(button).toHaveAttribute('aria-expanded', expanded)
      await expect(page.locator('ds-accordion-list')).toHaveJSProperty('open', open)
    })
  }

  const surfaces = {
    default: (inner: string) => `<div data-testid="surface">${inner}</div>`,
    inverted: (inner: string) => `<div class="bg-primary p-base" data-testid="surface">${inner}</div>`,
  }

  for (const [surface, wrap] of Object.entries(surfaces)) {
    const attrs = surface === 'inverted' ? 'inverted' : ''

    test(`${surface}: summary and marker color differ from the enabled row`, async ({ page }) => {
      await page.mount(wrap(pair(attrs)))
      const colors = async (name: string) => {
        const marker = hostOf(page, name).locator('[part="marker"]').first()
        return {
          text: await shadowSummary(hostOf(page, name)).evaluate(el => getComputedStyle(el).color),
          marker: await marker
            .locator('svg path')
            .first()
            .evaluate(el => getComputedStyle(el).fill),
        }
      }
      const enabled = await colors('Enabled row')
      const disabled = await colors('Disabled row')
      expect(disabled.text, JSON.stringify({ enabled, disabled })).not.toBe(enabled.text)
      expect(disabled.marker, JSON.stringify({ enabled, disabled })).not.toBe(enabled.marker)
    })

    test(`${surface}: hover does not change the disabled summary color`, async ({ page }) => {
      await page.mount(wrap(pair(attrs)))
      const summary = shadowSummary(hostOf(page, 'Disabled row'))
      const base = await summary.evaluate(el => getComputedStyle(el).color)
      await summary.hover({ force: true })
      expect(await summary.evaluate(el => getComputedStyle(el).color)).toBe(base)
    })

    test(`${surface}: axe`, async ({ page, a11y }) => {
      await page.mount(
        wrap(`${row('Disabled closed', `disabled ${attrs}`)}${row('Disabled open', `disabled open ${attrs}`)}`),
      )
      await a11y('[data-testid="surface"]')
    })
  }
})

/**
 * KEYBOARD
 * ─────────────────────────────────────────────────────
 */

test.describe('keyboard', () => {
  test('Enter toggles a list row and keeps focus on the summary', async ({ page }) => {
    await page.mount(row('Question one'))
    const button = summaryButton(page, 'Question one')

    await button.focus()
    await page.keyboard.press('Enter')
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await expect(button).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await expect(button).toBeFocused()
  })

  test('Space toggles a list row and keeps focus on the summary', async ({ page }) => {
    await page.mount(row('Question one'))
    const button = summaryButton(page, 'Question one')

    await button.focus()
    await page.keyboard.press('Space')
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await expect(button).toBeFocused()
    await page.keyboard.press('Space')
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await expect(button).toBeFocused()
  })

  test('Tab skips closed content and enters open content in DOM order', async ({ page }) => {
    await page.mount(`
      <button data-testid="before">Before</button>
      ${row('Question one', '', `<p slot="content"><a href="#one">Link one</a></p>`)}
      ${row('Question two')}`)

    await page.getByTestId('before').focus()
    await page.keyboard.press('Tab')
    await expect(summaryButton(page, 'Question one')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(summaryButton(page, 'Question two')).toBeFocused()

    await page.keyboard.press('Shift+Tab')
    await expect(summaryButton(page, 'Question one')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(summaryButton(page, 'Question one')).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Link one' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(summaryButton(page, 'Question two')).toBeFocused()
  })

  test('nested: Enter on an inner row leaves the parent open', async ({ page }) => {
    await page.mount(`
      ${row('Switzerland', 'open', `${child('Bern')}${child('Zurich')}`)}`)

    const parentContent = page.locator('ds-accordion-list > ds-accordion-list[slot="content"]').first()
    await expect(parentContent.getByRole('button', { name: 'Bern', exact: true })).toBeVisible()
    await summaryButton(page, 'Bern').focus()
    await page.keyboard.press('Enter')
    await expect(summaryButton(page, 'Bern')).toHaveAttribute('aria-expanded', 'true')
    await expect(summaryButton(page, 'Switzerland')).toHaveAttribute('aria-expanded', 'true')
  })
})

/**
 * CONTRAST — inverted rows on bg-primary (1.4.3 text, 1.4.11 border + focus ring)
 * axe's color-contrast rule cannot see text over pseudo-element / transparent shadow
 * backgrounds reliably, so ratios are computed from the rendered styles.
 * ─────────────────────────────────────────────────────
 */

test.describe('contrast inverted', () => {
  const mountInverted = async (page: DsPage, mode: 'list' | 'standalone') => {
    await page.mount(
      mode === 'list'
        ? `<div class="bg-primary p-base"><ds-list inverted>${listRow('Inverted row')}${listRow('Second row')}</ds-list></div>`
        : `<div class="bg-primary p-base"><ds-accordion-list inverted><span slot="summary">Inverted row</span><p slot="content">Content.</p></ds-accordion-list></div>`,
    )
    // Selector-level nth keeps the E2ELocator type that DsAccordion needs (`.first()` returns a plain Locator).
    return page.locator('ds-accordion-list >> nth=0')
  }

  for (const mode of ['list', 'standalone'] as const) {
    test(`${mode}: summary text base >= 4.5:1`, async ({ page }) => {
      const accordion = await mountInverted(page, mode)
      const result = await contrast(shadowSummary(accordion), 'text')
      expect(result.ratio, JSON.stringify(result)).toBeGreaterThanOrEqual(4.5)
    })

    test(`${mode}: summary text hover >= 4.5:1`, async ({ page }) => {
      const accordion = await mountInverted(page, mode)
      await shadowSummary(accordion).hover()
      const result = await contrast(shadowSummary(accordion), 'text')
      expect(result.ratio, JSON.stringify(result)).toBeGreaterThanOrEqual(4.5)
    })

    test(`${mode}: summary text active >= 4.5:1`, async ({ page }) => {
      const accordion = await mountInverted(page, mode)
      await shadowSummary(accordion).hover()
      await page.mouse.down()
      const result = await contrast(shadowSummary(accordion), 'text')
      await page.mouse.up()
      expect(result.ratio, JSON.stringify(result)).toBeGreaterThanOrEqual(4.5)
    })

    test(`${mode}: focus ring >= 3:1`, async ({ page }) => {
      const accordion = await mountInverted(page, mode)
      await page.keyboard.press('Tab')
      await expect(shadowSummary(accordion)).toBeFocused()
      const result = await contrast(shadowSummary(accordion), 'focus')
      expect(result.ratio, JSON.stringify(result)).toBeGreaterThanOrEqual(3)
    })
  }

  test('list: row bottom border ratio is reported (1.4.11 does not require it)', async ({ page }) => {
    const accordion = await mountInverted(page, 'list')
    const result = await contrast(shadowSummary(accordion), 'border')
    // Row separators are decorative; the button's state is conveyed by text + marker, so no 3:1 floor applies.
    expect(result.ratio).toBeGreaterThan(1)
  })

  test('list: marker icon >= 3:1', async ({ page }) => {
    const accordion = await mountInverted(page, 'list')
    // ds-icon paints its svg with `fill`; measure the painted path, not the host `color`.
    const path = new DsAccordionList(accordion).marker.locator('svg path').first()
    const result = await contrast(path, 'fill')
    expect(result.ratio, JSON.stringify(result)).toBeGreaterThanOrEqual(3)
  })

  // Unstyled slotted content must inherit a readable color from the inverted host (1.4.3).
  const openContent = {
    'ds-list inverted row': `<ds-list inverted><li>${row('Inverted open', 'open', '<p slot="content">Content text.</p>')}</li></ds-list>`,
    'standalone ds-accordion-list inverted': `<ds-accordion-list inverted open><span slot="summary">Standalone list</span><p slot="content">Content text.</p></ds-accordion-list>`,
  }

  for (const [name, markup] of Object.entries(openContent)) {
    test(`${name}: open content text >= 4.5:1`, async ({ page }) => {
      await page.mount(`<div class="bg-primary p-base">${markup}</div>`)
      const content = page.locator('p[slot="content"]')
      await expect(content).toBeVisible()
      const result = await contrast(content, 'text')
      expect(result.ratio, JSON.stringify(result)).toBeGreaterThanOrEqual(4.5)
    })
  }
})

/**
 * MOTION — reduced motion opens the content instantly (motion-plan gate 4; 2.3.3, 2.4.7)
 * ─────────────────────────────────────────────────────
 * Timing is not asserted here; the animated cases need `config.animated` (mountAnimated).
 */

test.describe('motion', () => {
  const MARKUP = `<ds-accordion-list><span slot="summary">Details</span><p slot="content"><a href="#more">More</a></p></ds-accordion-list>`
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
      while (node && node.localName !== 'ds-accordion-list') {
        node = node.assignedSlot ?? node.parentElement ?? ((node.getRootNode() as ShadowRoot).host || null)
        if (node && /hidden|clip/.test(getComputedStyle(node).overflow)) found.push(node.id || node.localName)
      }
      return found
    })
    expect(clipping).toEqual([])
    await a11y('ds-accordion-list')
  })

  test('reduce: keyboard toggle closes instantly and hides the content', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await mountAnimated(page, MARKUP.replace('<ds-accordion-list>', '<ds-accordion-list open>'))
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
    const host = page.locator('ds-accordion-list')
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
      MARKUP.replace('<ds-accordion-list>', '<ds-accordion-list style="--ds-alias-motion-duration-moderate: 600ms">'),
    )
    const host = page.locator('ds-accordion-list')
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
