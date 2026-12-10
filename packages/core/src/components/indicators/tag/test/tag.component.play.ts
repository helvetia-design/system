import { DsTag, expect, expectSameComputedStyle, test } from '@helvetia-design/playwright'

test.describe('component', () => {
  test('should have a default slot', async ({ page }) => {
    await page.mount(`<ds-tag closable>My tag</ds-tag>`)
    const dsTag = new DsTag(page.locator('ds-tag'))

    await dsTag.assertToBeVisible()
    await dsTag.assertToContainText('My tag')
  })

  test('should fire dsCloseClick event', async ({ page }) => {
    await page.mount(`<ds-tag closable>My tag</ds-tag>`)
    const dsTag = new DsTag(page.locator('ds-tag'))
    const spy = await dsTag.el.spyOnEvent('dsCloseClick')

    await dsTag.clickClose()

    expect(spy).toHaveReceivedEventTimes(1)
  })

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
