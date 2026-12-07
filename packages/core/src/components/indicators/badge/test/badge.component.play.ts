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

// WCAG 2.2.2: the pulse stops on its own and never runs under reduced motion.
test.describe('motion', () => {
  const MOTION_CASES = [
    { reducedMotion: 'no-preference', iterations: '2', name: 'pulse' },
    { reducedMotion: 'reduce', iterations: '1', name: 'none' },
  ] as const

  MOTION_CASES.forEach(({ reducedMotion, iterations, name }) => {
    test(`pulse animation with reducedMotion ${reducedMotion}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion })
      await page.mount(`<ds-badge pulse>1</ds-badge>`)
      const badge = page.locator('ds-badge')
      await expect(badge).toHaveCSS('animation-name', name)
      await expect(badge).toHaveCSS('animation-iteration-count', iterations)
    })
  })
})
