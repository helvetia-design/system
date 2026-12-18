import { expect, test } from '@helvetia-design/playwright'

const VARIANTS = ['page', 'narrow', 'full', 'compact', 'fluid'] as const

test.describe('1.4.10 reflow at 320 px', () => {
  test.use({ viewport: { width: 320, height: 640 } })

  test('no variant scrolls horizontally', async ({ page, a11y }) => {
    await page.goto('/components/structure/container/test/container.style.html')
    for (const variant of VARIANTS) {
      const box = await page.getByTestId(variant).locator('.ds-container').boundingBox()
      expect(box!.x, `${variant} starts in viewport`).toBeGreaterThanOrEqual(0)
      expect(box!.x + box!.width, `${variant} ends in viewport`).toBeLessThanOrEqual(320)
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
      'no horizontal page scroll',
    ).toBe(true)
    await a11y('main')
  })
})
