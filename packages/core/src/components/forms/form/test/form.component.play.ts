import { type DsPage, expect, test } from '@helvetia-design/playwright'

const widthRatio = (page: DsPage, sel: string) =>
  page
    .locator(sel)
    .evaluate((el: HTMLElement) => el.getBoundingClientRect().width / el.parentElement!.getBoundingClientRect().width)

test.describe('form column t-shirt prefixes', () => {
  for (const [width, ratio] of [
    [767, 1],
    [768, 1 / 2],
    [1023, 1 / 2],
    [1024, 1 / 3],
    [1599, 1 / 3],
    [1600, 1 / 4],
  ] as const) {
    test(`should size the column at ${width}px with @md:, @lg: and @xl:`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.mount(`<div class="ds-form"><div class="ds-form-col @md:is-6 @lg:is-4 @xl:is-3" id="c">A</div></div>`)
      await expect(page.locator('#c')).toBeVisible()
      expect(await widthRatio(page, '#c')).toBeCloseTo(ratio, 2)
    })
  }

  test('should size the column from 0 up with @sm: and take semantic sizes', async ({ page }) => {
    await page.setViewportSize({ width: 400, height: 800 })
    await page.mount(`<div class="ds-form"><div class="ds-form-col @sm:is-half @lg:is-one-third" id="c">A</div></div>`)
    expect(await widthRatio(page, '#c')).toBeCloseTo(1 / 2, 2)
    await page.setViewportSize({ width: 1100, height: 800 })
    expect(await widthRatio(page, '#c')).toBeCloseTo(1 / 3, 2)
  })

  test('should keep the deprecated tablet: and desktop: sizes', async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 800 })
    await page.mount(`<div class="ds-form"><div class="ds-form-col tablet:is-6 desktop:is-4" id="c">A</div></div>`)
    expect(await widthRatio(page, '#c')).toBeCloseTo(1 / 3, 2)
  })
})
