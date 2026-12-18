import { type DsPage, expect, test } from '@helvetia-design/playwright'

const appRoot = (page: DsPage) => page.locator('body > ds-root')

test.describe('grid overlay', () => {
  test('axe finds no violations with the overlay on', async ({ page, a11y }) => {
    await page.mount(`<button id="action">Action</button><p>Content under the overlay</p>`)
    await expect(appRoot(page)).toHaveAttribute('ready')

    await page.keyboard.press('Control+Alt+G')
    await expect(appRoot(page)).toHaveClass(/\bds-root--grid-overlay\b/)

    await a11y('ds-root')
  })

  test('badge exposes no text to assistive technology', async ({ page }) => {
    await page.mount(`<button id="action">Action</button>`)
    await expect(appRoot(page)).toHaveAttribute('ready')

    await page.keyboard.press('Control+Alt+G')
    await expect(appRoot(page)).toHaveClass(/\bds-root--grid-overlay\b/)

    // positive control: the badge actually renders (guards against a vacuous pass where
    // ::after produced nothing at all)
    const content = await page.evaluate(
      () => getComputedStyle(document.querySelector('body > ds-root')!, '::after').content,
    )
    expect(content).not.toBe('none')
    expect(content).toContain('px')

    // the badge renders e.g. "md · 768px" visually; the `/ ''` alternative text must keep
    // it out of the accessibility tree
    const snapshot = await appRoot(page).ariaSnapshot()
    expect(snapshot).not.toContain('px')
    expect(snapshot).not.toContain('·')
  })

  test('focus order is unchanged with the overlay on', async ({ page }) => {
    await page.mount(`<button id="first">First</button><button id="second">Second</button>`)
    await expect(appRoot(page)).toHaveAttribute('ready')

    await page.keyboard.press('Control+Alt+G')
    await expect(appRoot(page)).toHaveClass(/\bds-root--grid-overlay\b/)

    await page.locator('#first').focus()
    await expect(page.locator('#first')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.locator('#second')).toBeFocused()
  })
})
