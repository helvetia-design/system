import { expect, test } from '@helvetia-design/playwright'

// Gutter (rounded to 2 px) and max width per variant at 360, 768, 1024, 1440 and 1920 px (ADR 0059, #650).
const WIDTHS = [360, 768, 1024, 1440, 1920]
const EXPECTED = {
  page: { gutter: [16, 46, 66, 96, 96], max: 1592 },
  narrow: { gutter: [16, 28, 36, 48, 48], max: 896 },
  full: { gutter: [16, 22, 26, 32, 32], max: Infinity },
} as const
const CLASSES = { page: '', narrow: 'is-narrow', full: 'is-full' }
const ALIASES = { 'is-compact': 'narrow', 'is-fluid': 'full' } as const

const mount = (page: any, cls: string) => page.mount(`<div class="ds-container ${cls}" id="c">content</div>`)
const measure = (page: any) =>
  page.locator('#c').evaluate((el: HTMLElement) => {
    const s = getComputedStyle(el)
    return {
      left: parseFloat(s.paddingLeft),
      right: parseFloat(s.paddingRight),
      width: el.getBoundingClientRect().width,
    }
  })

test.describe('component', () => {
  for (const [variant, { gutter, max }] of Object.entries(EXPECTED)) {
    test(`${variant} gutter and max width`, async ({ page }) => {
      await mount(page, CLASSES[variant as keyof typeof CLASSES])
      for (const [i, width] of WIDTHS.entries()) {
        await page.setViewportSize({ width, height: 800 })
        const m = await measure(page)
        expect(m.left, `${variant} gutter at ${width}`).toBe(gutter[i])
        expect(m.right).toBe(gutter[i])
        expect(m.width, `${variant} width at ${width}`).toBe(Math.min(width, max))
      }
    })
  }

  for (const [cls, target] of Object.entries(ALIASES)) {
    test(`${cls} renders like ${CLASSES[target]}`, async ({ page }) => {
      await mount(page, cls)
      const expected = EXPECTED[target]
      for (const [i, width] of WIDTHS.entries()) {
        await page.setViewportSize({ width, height: 800 })
        const m = await measure(page)
        expect(m.left).toBe(expected.gutter[i])
        expect(m.width).toBe(Math.min(width, expected.max))
      }
    })
  }
})
