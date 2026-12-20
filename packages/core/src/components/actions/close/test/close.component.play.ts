import {
  DsClose,
  expect,
  expectDifferentComputedStyle,
  expectSameComputedStyle,
  test,
} from '@helvetia-design/playwright'

test.describe('component', () => {
  test('should be visible', async ({ page }) => {
    await page.mount(`
      <ds-close></ds-close>
    `)

    const dsClose = new DsClose(page.locator('ds-close'))

    await dsClose.assertToBeVisible()
  })

  test('should forward native click', async ({ page }) => {
    await page.mount(`
      <ds-close></ds-close>
    `)
    const spy = await page.locator('ds-close').spyOnEvent('click')

    await page.locator('ds-close button').click()

    await expect(spy).toHaveReceivedEventTimes(1)
  })

  test('should show its label as tooltip instead of native title', async ({ page }) => {
    await page.mount(`
      <ds-close></ds-close>
    `)

    const nativeButton = page.locator('ds-close button')
    const tooltip = page.locator('ds-close ds-tooltip')

    await expect(nativeButton).not.toHaveAttribute('title')
    await expect(tooltip).toHaveText('Schliessen')

    await nativeButton.hover()
    await expect(tooltip).toHaveAttribute('aria-hidden', 'false')
  })

  test('should use closeLabel as accessible name and tooltip text', async ({ page }) => {
    await page.mount(`
      <ds-close close-label="Remove Apple"></ds-close>
    `)

    await expect(page.locator('ds-close button')).toHaveAttribute('aria-label', 'Remove Apple')
    await expect(page.locator('ds-close ds-tooltip')).toHaveText('Remove Apple')
  })

  test('should use closeLabel as button text of the button variant', async ({ page }) => {
    await page.mount(`
      <ds-close button close-label="Remove Apple"></ds-close>
    `)

    await expect(page.locator('ds-close ds-button')).toHaveText('Remove Apple')
  })

  test('should render a ds-button with the localized label when button is set', async ({ page }) => {
    await page.mount(`
      <ds-close button></ds-close>
    `)

    await expect(page.locator('ds-close ds-button')).toHaveText('Schliessen')

    await page.evaluate(() => ((window as any).DesignSystem.config.language = 'en'))
    await page.waitForChanges()

    await expect(page.locator('ds-close ds-button')).toHaveText('Close')
  })

  test('should disable the native button when disabled', async ({ page }) => {
    await page.mount(`
      <ds-close disabled></ds-close>
    `)

    await expect(page.locator('ds-close button')).toBeDisabled()
  })

  test('should not forward a click when disabled', async ({ page }) => {
    await page.mount(`
      <ds-close disabled></ds-close>
    `)
    const spy = await page.locator('ds-close').spyOnEvent('click')

    const box = await page.locator('ds-close button').boundingBox()
    await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2)

    await expect(spy).toHaveReceivedEventTimes(0)
  })

  test('should forward disabled to the inner ds-button of the button variant', async ({ page }) => {
    await page.mount(`
      <ds-close button disabled></ds-close>
    `)

    await expect(page.locator('ds-close ds-button')).toHaveAttribute('disabled')
    await expect(page.locator('ds-close ds-button button')).toBeDisabled()
  })

  test.describe('inverted surface', () => {
    const PROPS = [
      '--_close-color-icon',
      '--_close-color-background',
      '--_close-color-background-hover',
      '--_close-color-focus',
    ]

    for (const [state, cls] of [
      ['', 'ds-close'],
      ['disabled', 'ds-close is-disabled'],
    ]) {
      test(`should look inverted inside a dark surface ${state}`, async ({ page }) => {
        await page.mount(`
          <ds-close id="ref" inverted ${state}></ds-close>
          <div style="--ds-surface: inverted"><ds-close id="auto" ${state}></ds-close></div>
          <ds-close id="plain" ${state}></ds-close>
        `)

        await expectSameComputedStyle(page.locator('#auto button'), page.locator('#ref button'), PROPS)
        // outside a surface the default look stays
        await expectDifferentComputedStyle(page.locator('#plain button'), page.locator('#ref button'), PROPS)
      })

      test(`should look inverted inside a dark surface as .ds-close ${state}`, async ({ page }) => {
        await page.mount(`
          <button id="ref" class="${cls} is-inverted"></button>
          <div style="--ds-surface: inverted"><button id="auto" class="${cls}"></button></div>
        `)

        await expectSameComputedStyle(page.locator('#auto'), page.locator('#ref'), PROPS)
      })
    }
  })
})

test.describe('action', () => {
  test('names the button "Schliessen" (default language de) by default', async ({ page }) => {
    await page.mount(`<ds-close></ds-close>`)

    await new DsClose(page.locator('ds-close')).assertAccessibleName(/^Schliessen$/)
  })

  test('action="remove" names the button "Entfernen" (de)', async ({ page }) => {
    await page.mount(`<ds-close action="remove"></ds-close>`)

    await new DsClose(page.locator('ds-close')).assertAccessibleName(/^Entfernen$/)
  })

  test('subject is appended to the name', async ({ page }) => {
    await page.mount(`<ds-close action="remove" subject="Auto"></ds-close>`)

    await new DsClose(page.locator('ds-close')).assertAccessibleName(/^Entfernen Auto$/)
  })

  // A-4
  test('the focus ring is the double shadow by default and follows --close-focus-ring', async ({ page }) => {
    await page.mount(
      `<ds-close id="a" label="a"></ds-close><ds-close id="b" label="b" style="--close-focus-ring: none"></ds-close>`,
    )
    const ring = async (id: string) => {
      const button = page.locator(`#${id} #close`)
      await button.focus()
      await page.keyboard.press('Shift+Tab')
      await page.keyboard.press('Tab')
      return button.evaluate(el => getComputedStyle(el).boxShadow)
    }

    await expect.poll(() => ring('a')).toMatch(/0px 0px 0px 2px.*0px 0px 0px 5px/)
    await expect.poll(() => ring('b')).toBe('none')
  })
})
