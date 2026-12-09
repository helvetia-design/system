import { DsBadge, expect, test } from '@helvetia-design/playwright'

test.describe('component', () => {
  test('should have a default slot', async ({ page }) => {
    await page.mount(`
      <ds-badge>42</ds-badge>
    `)

    const dsBadge = new DsBadge(page.locator('ds-badge'))

    await dsBadge.assertToBeVisible()
    await dsBadge.assertToContainText('42')
  })

  test('should reflect color and size as host classes', async ({ page }) => {
    await page.mount(`<ds-badge color="green" size="sm">42</ds-badge>`)

    const badge = page.locator('ds-badge')

    await expect(badge).toHaveClass(/\bis-green\b/)
    await expect(badge).toHaveClass(/\bis-sm\b/)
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
