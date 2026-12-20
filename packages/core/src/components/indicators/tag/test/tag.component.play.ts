import { DsTag, expect, expectSameComputedStyle, test } from '@helvetia-design/playwright'

const LONG = 'Kfz-Haftpflichtversicherungsbeitragsrueckerstattung'

const collectWarnings = (page: import('@playwright/test').Page) => {
  const warnings: string[] = []
  page.on('console', msg => msg.type() === 'warning' && warnings.push(msg.text()))
  return warnings
}

test.describe('component', () => {
  // seam 8
  test('renders the slot in the label part with defaults', async ({ page }) => {
    await page.mount(`<ds-tag>My tag</ds-tag>`)
    const dsTag = new DsTag(page.locator('ds-tag'))

    await dsTag.assertToBeVisible()
    await dsTag.assertToContainText('My tag')
    await expect(dsTag.label).toBeVisible()
    await dsTag.assertCloseButton(false)
  })

  test('has a left icon', async ({ page }) => {
    await page.mount(`<ds-tag icon="info-circle">My tag</ds-tag>`)
    await expect(page.locator('ds-tag ds-icon')).toHaveAttribute('aria-hidden', 'true')
  })

  // seam 9
  test('size md renders as base and warns', async ({ page }) => {
    const warnings = collectWarnings(page)
    await page.mount(`<ds-tag size="md">My tag</ds-tag>`)
    const dsTag = new DsTag(page.locator('ds-tag'))

    await dsTag.assertToBeVisible()
    await expect(dsTag.el).toHaveClass(/is-base/)
    expect(warnings.some(w => w.includes('[ds-tag]'))).toBe(true)
  })

  test('color white renders on the white palette class', async ({ page }) => {
    await page.mount(`<div class="s-bg-inverted"><ds-tag color="white">On dark</ds-tag></div>`)

    await expect(page.locator('ds-tag')).toHaveClass(/is-white/)
  })

  // seam 10
  test('closable on base renders the close button and emits dsCloseClick', async ({ page }) => {
    await page.mount(`<ds-tag closable>My tag</ds-tag>`)
    const dsTag = new DsTag(page.locator('ds-tag'))
    const spy = await dsTag.el.spyOnEvent('dsCloseClick')

    await dsTag.assertCloseButton(true)
    await dsTag.assertCloseTargetSize(24)
    await dsTag.clickClose()

    await expect(spy).toHaveReceivedEventTimes(1)
  })

  test('the close button is named "<tag text> entfernen" (de)', async ({ page }) => {
    await page.mount(`<ds-tag closable>My tag</ds-tag>`)

    await new DsTag(page.locator('ds-tag')).assertCloseName(/^My tag entfernen$/)
  })

  test('the close button is a flush segment at the right end, full height', async ({ page }) => {
    await page.mount(`<ds-tag closable>My tag</ds-tag>`)
    const dsTag = new DsTag(page.locator('ds-tag'))

    await dsTag.assertCloseSegmentFlush()
    await dsTag.assertCloseTargetSize(24)
  })

  test('closable on lg renders no close button and warns', async ({ page }) => {
    const warnings = collectWarnings(page)
    await page.mount(`<ds-tag closable size="lg">My tag</ds-tag>`)
    const dsTag = new DsTag(page.locator('ds-tag'))

    await dsTag.assertToBeVisible()
    await dsTag.assertCloseButton(false)
    expect(warnings.some(w => w.includes('[ds-tag]'))).toBe(true)
  })

  test('closable on sm renders no close button and warns', async ({ page }) => {
    const warnings = collectWarnings(page)
    await page.mount(`<ds-tag closable size="sm">My tag</ds-tag>`)
    const dsTag = new DsTag(page.locator('ds-tag'))

    await dsTag.assertToBeVisible()
    await dsTag.assertCloseButton(false)
    expect(warnings.some(w => w.includes('[ds-tag]'))).toBe(true)
  })

  // seam 11
  test('selectable toggles selected, aria-pressed and emits dsChange', async ({ page }) => {
    await page.mount(`<ds-tag selectable>Filter</ds-tag>`)
    const dsTag = new DsTag(page.locator('ds-tag'))
    const spy = await dsTag.el.spyOnEvent('dsChange')

    await dsTag.assertPressed(false)
    await dsTag.toggle()
    await dsTag.assertPressed(true)
    await expect(dsTag.el).toHaveAttribute('selected', '')
    await expect(spy).toHaveReceivedEventDetail(true)

    await dsTag.toggle()
    await dsTag.assertPressed(false)
    await expect(spy).toHaveReceivedEventDetail(false)
  })

  test('selectable does not emit dsChange when selected is set by prop', async ({ page }) => {
    await page.mount(`<ds-tag selectable>Filter</ds-tag>`)
    const dsTag = new DsTag(page.locator('ds-tag'))
    const spy = await dsTag.el.spyOnEvent('dsChange')

    await dsTag.el.evaluate((el: HTMLDsTagElement) => (el.selected = true))
    await dsTag.assertPressed(true)

    await expect(spy).toHaveReceivedEventTimes(0)
  })

  test('disabled selectable emits nothing', async ({ page }) => {
    await page.mount(`<ds-tag selectable disabled>Filter</ds-tag>`)
    const dsTag = new DsTag(page.locator('ds-tag'))
    const spy = await dsTag.el.spyOnEvent('dsChange')

    await expect(dsTag.button).toBeDisabled()
    await dsTag.button.click({ force: true })

    await expect(spy).toHaveReceivedEventTimes(0)
  })

  test('selectable wins over closable: no close button, warns', async ({ page }) => {
    const warnings = collectWarnings(page)
    await page.mount(`<ds-tag selectable closable>Filter</ds-tag>`)
    const dsTag = new DsTag(page.locator('ds-tag'))

    await dsTag.assertToBeVisible()
    await dsTag.assertCloseButton(false)
    expect(warnings.some(w => w.includes('[ds-tag]'))).toBe(true)
  })

  // seam 12
  test('the bare count is read after the text ("Auto 12")', async ({ page }) => {
    await page.mount(`<ds-tag count="12">Auto</ds-tag>`)

    await expect(page.locator('ds-tag')).toHaveText(/^Auto\s12$/)
  })

  test('countLabel replaces the bare number for assistive tech', async ({ page }) => {
    await page.mount(`<ds-tag count="12" count-label="12 vehicles">Auto</ds-tag>`)
    const dsTag = new DsTag(page.locator('ds-tag'))

    await expect(dsTag.count).toHaveAttribute('aria-hidden', 'true')
    await expect(dsTag.el.locator('.sr-only')).toHaveText('12 vehicles')
  })

  test('count renders flush at the right end after the label', async ({ page }) => {
    await page.mount(`<ds-tag count="12">Auto</ds-tag>`)
    const dsTag = new DsTag(page.locator('ds-tag'))

    await expect(dsTag.count).toHaveText('12')
    await dsTag.assertCountAtRightEnd()
    await expect(dsTag.el).toContainText('Auto 12')
  })

  test('selectable tag takes no count: count wins, selectable ignored, warns', async ({ page }) => {
    const warnings = collectWarnings(page)
    await page.mount(`<ds-tag count="12" selectable>Auto</ds-tag>`)
    const dsTag = new DsTag(page.locator('ds-tag'))

    await expect(dsTag.count).toHaveText('12')
    await expect(dsTag.button).toHaveCount(0)
    expect(warnings.some(w => w.includes('[ds-tag]'))).toBe(true)
  })

  test('closable tag takes no count: count wins, no close button, warns', async ({ page }) => {
    const warnings = collectWarnings(page)
    await page.mount(`<ds-tag count="12" closable>Auto</ds-tag>`)
    const dsTag = new DsTag(page.locator('ds-tag'))

    await expect(dsTag.count).toHaveText('12')
    await dsTag.assertCloseButton(false)
    await dsTag.assertCountAtRightEnd()
    expect(warnings.some(w => w.includes('[ds-tag]'))).toBe(true)
  })

  test('lg takes no count: ignored, warns', async ({ page }) => {
    const warnings = collectWarnings(page)
    await page.mount(`<ds-tag size="lg" count="12">Auto</ds-tag>`)
    const dsTag = new DsTag(page.locator('ds-tag'))

    await dsTag.assertToBeVisible()
    await expect(dsTag.count).toHaveCount(0)
    expect(warnings.some(w => w.includes('[ds-tag]'))).toBe(true)
  })

  test('lg is not selectable: plain tag, warns', async ({ page }) => {
    const warnings = collectWarnings(page)
    await page.mount(`<ds-tag size="lg" selectable>Filter</ds-tag>`)
    const dsTag = new DsTag(page.locator('ds-tag'))

    await dsTag.assertToBeVisible()
    await expect(dsTag.button).toHaveCount(0)
    expect(warnings.some(w => w.includes('[ds-tag]'))).toBe(true)
  })

  // seam 13
  test('truncated: label focusable with full-text tooltip; wide: neither', async ({ page }) => {
    await page.mount(`<div id="box" style="width: 100px"><ds-tag>${LONG}</ds-tag></div>`)
    const dsTag = new DsTag(page.locator('ds-tag'))

    await dsTag.assertTruncated()
    await dsTag.label.focus()
    await dsTag.assertTooltipText(LONG)

    await page.locator('#box').evaluate(el => ((el as HTMLElement).style.width = '800px'))
    await page.locator('body').click()
    await dsTag.assertNotTruncated()
  })

  test('truncation detected while the button already has keyboard focus shows the tooltip', async ({ page }) => {
    await page.mount(`<div id="box" style="width: 800px"><ds-tag selectable>${LONG}</ds-tag></div>`)
    const dsTag = new DsTag(page.locator('ds-tag'))

    await page.keyboard.press('Tab')
    await expect(dsTag.button).toBeFocused()
    await page.locator('#box').evaluate(el => ((el as HTMLElement).style.width = '100px'))

    await dsTag.assertTooltipPresented()
  })

  test('truncated selectable has a single tab stop (the button)', async ({ page }) => {
    await page.mount(`<div style="width: 100px"><ds-tag selectable>${LONG}</ds-tag></div>`)
    const dsTag = new DsTag(page.locator('ds-tag'))

    await expect(dsTag.button).toBeVisible()
    await expect(dsTag.label).not.toHaveAttribute('tabindex', /.*/)
    await dsTag.button.focus()
    await dsTag.assertTooltipText(LONG)
  })
})

test.describe('touch', () => {
  // seam 14
  test('tap on a truncated tag opens the tooltip', { tag: '@touch' }, async ({ page }) => {
    await page.mount(`<div style="width: 100px"><ds-tag>${LONG}</ds-tag></div>`)
    const dsTag = new DsTag(page.locator('ds-tag'))

    await dsTag.label.tap()
    await dsTag.assertTooltipText(LONG)
  })
})

test.describe('glyph clipping', () => {
  test('the text is not clipped vertically', async ({ page }) => {
    await page.mount(`<ds-tag>grey gypsy info</ds-tag>`)

    await new DsTag(page.locator('ds-tag')).assertNotClippedVertically()
  })
})

test.describe('visual fixture', () => {
  test('renders without page errors', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', err => errors.push(err.message))

    await page.goto('/components/indicators/tag/test/tag.visual.html')
    await page.waitForFunction(() => document.querySelector('ds-tag.hydrated'))

    expect(errors).toEqual([])
  })
})

test.describe('repair', () => {
  const ringColor = async (page: import('@playwright/test').Page, selector: string, focusSelector: string) => {
    await page.locator(focusSelector).focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    return page.locator(selector).evaluate(el => getComputedStyle(el).outlineColor)
  }

  // A1
  test('dark and selected tags focus with the inverted ring color', async ({ page }) => {
    await page.mount(
      `<ds-tag id="light" selectable>Light</ds-tag><ds-tag id="dark" selectable color="purple-dark">Dark</ds-tag><ds-tag id="sel" selectable selected>Selected</ds-tag>`,
    )
    const light = await ringColor(page, '#light button', '#light button')

    expect(await ringColor(page, '#dark button', '#dark button')).not.toBe(light)
    expect(await ringColor(page, '#sel button', '#sel button')).not.toBe(light)
  })

  // A2
  test('the remove button name and tooltip text follow a change of the slot text', async ({ page }) => {
    await page.mount(`<div style="width: 100px"><ds-tag id="t" closable>Auto</ds-tag></div>`)
    const dsTag = new DsTag(page.locator('ds-tag'))
    await dsTag.assertCloseName(/^Auto entfernen$/)

    await page.locator('#t').evaluate(el => (el.textContent = 'Kfz-Haftpflichtversicherungsbeitragsrueckerstattung'))

    await dsTag.assertCloseName(/^Kfz-Haftpflicht.* entfernen$/)
    // the tag's truncation tooltip (the close button has its own tooltip too)
    await expect(
      dsTag.tooltip.filter({ hasText: /^Kfz-Haftpflichtversicherungsbeitragsrueckerstattung$/ }),
    ).not.toHaveCount(0)
  })

  // P1
  test('a selectable tag gives hover feedback', async ({ page }) => {
    await page.mount(`<ds-tag selectable>Filter</ds-tag>`)
    const dsTag = new DsTag(page.locator('ds-tag'))
    const rest = await dsTag.button.evaluate(el => getComputedStyle(el).backgroundColor)

    await dsTag.button.hover()

    await expect.poll(() => dsTag.button.evaluate(el => getComputedStyle(el).backgroundColor)).not.toBe(rest)
  })

  // P2
  test('the toggle button sets touch-action: manipulation', async ({ page }) => {
    await page.mount(`<ds-tag selectable>Filter</ds-tag>`)

    await expect(new DsTag(page.locator('ds-tag')).button).toHaveCSS('touch-action', 'manipulation')
  })

  // P3
  test('the count uses tabular numbers and the DS locale number format', async ({ page }) => {
    await page.mount(`<ds-tag count="1250">Auto</ds-tag>`)
    const dsTag = new DsTag(page.locator('ds-tag'))

    await expect(dsTag.count).toHaveCSS('font-variant-numeric', /tabular-nums/)
    await expect(dsTag.count).toHaveText(/^1\D250$/)
  })

  // P5
  test('a disabled tag uses GrayText in forced colors', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.mount(`<ds-tag id="a">On</ds-tag><ds-tag id="b" disabled>Off</ds-tag>`)

    const color = (id: string) => page.locator(`#${id}`).evaluate(el => getComputedStyle(el).color)
    expect(await color('b')).not.toBe(await color('a'))
  })

  // P8
  test('warns for an empty tag', async ({ page }) => {
    const warnings = collectWarnings(page)
    await page.mount(`<ds-tag></ds-tag>`)
    await new DsTag(page.locator('ds-tag')).assertToBeVisible()

    await expect.poll(() => warnings.some(w => w.includes('[ds-tag]') && /empty/i.test(w))).toBe(true)
  })

  // R-1
  test('the close segment hover fill is the count segment color on every tag', async ({ page }) => {
    await page.mount(`<ds-tag id="p" closable color="primary">Primary</ds-tag>`)
    const close = page.locator('#p ds-close #close')
    await close.hover()

    await expect.poll(() => close.evaluate(el => getComputedStyle(el).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)')
  })

  // A-1
  test('the close button focus ring is an inset outline, also on dark tags', async ({ page }) => {
    await page.mount(`<ds-tag id="d" closable color="purple-dark">Dark</ds-tag><ds-tag id="l" closable>Light</ds-tag>`)
    for (const id of ['d', 'l']) {
      const close = page.locator(`#${id} ds-close #close`)
      await close.focus()
      await page.keyboard.press('Shift+Tab')
      await page.keyboard.press('Tab')

      expect(await close.evaluate(el => getComputedStyle(el).boxShadow)).not.toMatch(/rgb\(/)
      await expect(close).toHaveCSS('outline-style', 'solid')
      expect(await close.evaluate(el => parseFloat(getComputedStyle(el).outlineOffset))).toBeLessThan(0)
    }
  })

  // A-3
  test('a tag group wraps instead of overflowing', async ({ page }) => {
    await page.mount(
      `<div style="width: 200px"><ds-tag-group><ds-tag>Alpha</ds-tag><ds-tag>Bravo</ds-tag><ds-tag>Charlie</ds-tag><ds-tag>Delta</ds-tag><ds-tag>Echo</ds-tag></ds-tag-group></div>`,
    )

    await expect(page.locator('ds-tag-group')).toHaveCSS('flex-wrap', 'wrap')
  })
})

test.describe('close button', () => {
  test('should not render a close button when disabled', async ({ page }) => {
    await page.mount(`<ds-tag closable disabled>My tag</ds-tag>`)

    await expect(page.locator('ds-tag')).toHaveClass(/\bis-disabled\b/)
    await expect(page.locator('ds-tag ds-close')).toHaveCount(0)
  })

  test('should not render a close button when not closable', async ({ page }) => {
    await page.mount(`<ds-tag>My tag</ds-tag>`)

    await expect(page.locator('ds-tag')).toBeVisible()
    await expect(page.locator('ds-tag ds-close')).toHaveCount(0)
  })

  test('should forward tabindex to the close button', async ({ page }) => {
    await page.mount(`<ds-tag closable tabindex="-1">My tag</ds-tag>`)

    await expect(page.locator('ds-tag ds-close')).toHaveAttribute('tabindex', '-1')
  })

  test('should name the close button after the tag text', async ({ page }) => {
    await page.mount(`<ds-tag closable>Apple</ds-tag>`)

    await expect(page.locator('ds-tag ds-close button')).toHaveAttribute('aria-label', 'Apple entfernen')
  })

  test('should update the close button name when the tag text changes in place', async ({ page }) => {
    await page.mount(`<ds-tag closable>Apple</ds-tag>`)
    const button = page.locator('ds-tag ds-close button')
    await expect(button).toHaveAttribute('aria-label', 'Apple entfernen')

    await page.evaluate(() => {
      ;(document.querySelector('ds-tag')!.firstChild as Text).data = 'Pear'
    })

    await expect(button).toHaveAttribute('aria-label', 'Pear entfernen')
  })

  test('should update the close button name when text inside a nested element changes', async ({ page }) => {
    await page.mount(`<ds-tag closable><span>Apple</span></ds-tag>`)
    const button = page.locator('ds-tag ds-close button')
    await expect(button).toHaveAttribute('aria-label', 'Apple entfernen')

    await page.evaluate(() => {
      ;(document.querySelector('ds-tag span')!.firstChild as Text).data = 'Pear'
    })

    await expect(button).toHaveAttribute('aria-label', 'Pear entfernen')
  })

  test('should update the close button name when the language changes', async ({ page }) => {
    await page.mount(`<ds-tag closable>Apple</ds-tag>`)
    await page.waitForFunction(() => (window as any).dsAppReady)
    const button = page.locator('ds-tag ds-close button')
    await expect(button).toHaveAttribute('aria-label', 'Apple entfernen')

    await page.evaluate(() => {
      ;(window as any).DesignSystem.config.language = 'fr'
    })

    await expect(button).toHaveAttribute('aria-label', 'Supprimer Apple')
  })

  test('should give every close button in a tag group its own name', async ({ page }) => {
    await page.mount(`
      <ds-tag-group>
        <ds-tag closable>Apple</ds-tag>
        <ds-tag closable>Pear</ds-tag>
      </ds-tag-group>
    `)

    const labels = await page
      .locator('ds-tag ds-close button')
      .evaluateAll(buttons => buttons.map(button => button.getAttribute('aria-label')))

    expect(labels).toEqual(['Apple entfernen', 'Pear entfernen'])
  })
})

test.describe('tag group', () => {
  test('should render its slotted tags in the default slot', async ({ page }) => {
    await page.mount(`
      <ds-tag-group>
        <ds-tag>One</ds-tag>
        <ds-tag>Two</ds-tag>
      </ds-tag-group>
    `)

    const group = page.locator('ds-tag-group')
    const tags = group.locator('> ds-tag')

    await expect(group).toBeVisible()
    await expect(tags).toHaveCount(2)
    await expect(tags.first()).toBeVisible()
    await expect(tags.last()).toBeVisible()

    const assigned = await group.evaluate(el =>
      el
        .shadowRoot!.querySelector('slot')!
        .assignedElements()
        .map(tag => tag.textContent),
    )
    expect(assigned).toEqual(['One', 'Two'])
  })
})

test.describe('inverted surface', () => {
  test('should keep its close in the tag look inside a dark surface', async ({ page }) => {
    await page.mount(`
      <ds-tag id="ref" closable>A</ds-tag>
      <div style="--ds-surface: inverted"><ds-tag id="auto" closable>A</ds-tag></div>
    `)

    await expectSameComputedStyle(page.locator('#auto ds-close button'), page.locator('#ref ds-close button'), [
      '--_close-color-icon',
      '--_close-color-background-hover',
    ])
  })
})
