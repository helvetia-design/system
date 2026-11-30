import { DsBadge, test } from '@helvetia-design/playwright'
import { expect } from '@playwright/test'

test.describe('component', () => {
  test('gugus', async ({ page }) => {
    await page.mount(`
      <ds-badge>42</ds-badge>
    `)

    // Expect a title "to contain" a substring.
    expect(true).toBe(true)
  })

  test('should have a default slot', async ({ page }) => {
    await page.mount(`
      <ds-badge>42</ds-badge>
    `)

    const dsBadge = new DsBadge(page.locator('ds-badge'))

    await dsBadge.assertToBeVisible()
    await dsBadge.assertToContainText('42')
  })
})

test.describe('pulse', () => {
  test('should not pulse with the harness default config (animation disabled)', async ({ page }) => {
    await page.mount(`<ds-badge pulse>42</ds-badge>`)
    await page.waitForFunction(() => (window as any).dsAppReady)
    const badge = page.locator('ds-badge')
    await expect(badge).toHaveClass(/\bhydrated\b/)

    await expect(badge).not.toHaveClass(/\bis-pulse\b/)
  })

  test('should stop pulsing when the global config disables animation at runtime', async ({ page }) => {
    await page.mount(`<div id="host"></div>`)
    await page.waitForFunction(() => (window as any).dsAppReady)
    await page.evaluate(() => {
      ;(window as any).DesignSystem.config.animated = true
      document.querySelector('#host')!.innerHTML = '<ds-badge pulse>42</ds-badge>'
    })
    const badge = page.locator('ds-badge')
    await expect(badge).toHaveClass(/\bis-pulse\b/)

    await page.evaluate(() => ((window as any).DesignSystem.config.animated = false))

    await expect(badge).not.toHaveClass(/\bis-pulse\b/)
  })

  const MOTION_CASES = [
    { reducedMotion: 'no-preference', animationName: 'pulse' },
    { reducedMotion: 'reduce', animationName: 'none' },
  ] as const

  MOTION_CASES.forEach(({ reducedMotion, animationName }) => {
    test(`should use animation ${animationName} with reducedMotion ${reducedMotion}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion })
      await page.mount(`<div id="host"></div>`)
      await page.waitForFunction(() => (window as any).dsAppReady)
      await page.evaluate(() => {
        ;(window as any).DesignSystem.config.animated = true
        document.querySelector('#host')!.innerHTML = '<ds-badge pulse>42</ds-badge>'
      })
      const badge = page.locator('ds-badge')
      await expect(badge).toHaveClass(/\bis-pulse\b/)

      await expect(badge).toHaveCSS('animation-name', animationName)
    })
  })
})
