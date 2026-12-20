import { type DsPage, expect, test } from '@helvetia-design/playwright'

const padTop = (page: any, sel: string) =>
  page.locator(sel).evaluate((el: Element) => parseFloat(getComputedStyle(el).paddingTop))

test.describe('grid row gap', () => {
  test.use({ viewport: { width: 400, height: 800 } })

  test('should keep the column gap as vertical spacing without row-gap class', async ({ page }) => {
    await page.mount(`<div class="ds-grid"><div class="ds-col" id="c">A</div></div>`)
    await expect(page.locator('#c')).toBeVisible()
    expect(await padTop(page, '#c')).toBe(16)
  })

  test('should change vertical spacing with row-gap class but keep horizontal padding', async ({ page }) => {
    await page.mount(`<div class="ds-grid row-gap-3xl"><div class="ds-col" id="c">A</div></div>`)
    await expect(page.locator('#c')).toBeVisible()
    expect(await padTop(page, '#c')).toBeGreaterThan(16)
    await expect(page.locator('#c')).toHaveCSS('padding-left', '16px')
  })

  test('should reset the row gap in a nested grid', async ({ page }) => {
    await page.mount(`
      <div class="ds-grid row-gap-3xl"><div class="ds-col" id="o">
        <div class="ds-grid"><div class="ds-col" id="n">N</div></div>
      </div></div>`)
    await expect(page.locator('#n')).toBeVisible()
    expect(await padTop(page, '#o')).toBeGreaterThan(16)
    expect(await padTop(page, '#n')).toBe(16)
  })
})

test.describe('mobile offset', () => {
  test.use({ viewport: { width: 400, height: 800 } })

  const offsetRatio = (page: DsPage, sel: string) =>
    page
      .locator(sel)
      .evaluate((el: HTMLElement) => parseFloat(getComputedStyle(el).marginLeft) / el.parentElement!.clientWidth)

  test('should offset the column by 80% with mobile:is-offset-four-fifths', async ({ page }) => {
    await page.mount(
      `<div class="ds-grid is-mobile"><div class="ds-col is-narrow mobile:is-offset-four-fifths" id="c">A</div></div>`,
    )
    await expect(page.locator('#c')).toBeVisible()
    expect(await offsetRatio(page, '#c')).toBeCloseTo(0.8, 2)
  })

  test('should keep the deprecated mobile-offset-four-fifths working', async ({ page }) => {
    await page.mount(
      `<div class="ds-grid is-mobile"><div class="ds-col is-narrow mobile-offset-four-fifths" id="c">A</div></div>`,
    )
    await expect(page.locator('#c')).toBeVisible()
    expect(await offsetRatio(page, '#c')).toBeCloseTo(0.8, 2)
  })
})

test.describe('t-shirt column prefixes', () => {
  const widthRatio = (page: DsPage, sel: string) =>
    page
      .locator(sel)
      .evaluate((el: HTMLElement) => el.getBoundingClientRect().width / el.parentElement!.getBoundingClientRect().width)
  const offsetRatio = (page: DsPage, sel: string) =>
    page
      .locator(sel)
      .evaluate((el: HTMLElement) => parseFloat(getComputedStyle(el).marginLeft) / el.parentElement!.clientWidth)

  for (const [width, ratio, offset] of [
    [767, 1, 0],
    [768, 1 / 2, 1 / 4],
    [1023, 1 / 2, 1 / 4],
    [1024, 1 / 3, 1 / 6],
    [1599, 1 / 3, 1 / 6],
    [1600, 1 / 4, 1 / 12],
  ] as const) {
    test(`should size and offset the column at ${width}px with @md:, @lg: and @xl:`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.mount(`
        <div class="ds-grid is-multiline">
          <div class="ds-col @md:is-6 @lg:is-4 @xl:is-3" id="w">A</div>
          <div class="ds-col is-narrow @md:is-offset-one-quarter @lg:is-offset-2 @xl:is-offset-1" id="o">B</div>
        </div>`)
      await expect(page.locator('#w')).toBeVisible()
      expect(await widthRatio(page, '#w')).toBeCloseTo(ratio, 2)
      expect(await offsetRatio(page, '#o')).toBeCloseTo(offset, 2)
    })
  }
})

test.describe('@sm: column prefix', () => {
  test('should beat a bare size inside is-mobile', async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 800 })
    await page.mount(`<div class="ds-grid is-mobile"><div class="ds-col is-6 @lg:is-3" id="c">A</div></div>`)
    await expect(page.locator('#c')).toBeVisible()
    const r = await page
      .locator('#c')
      .evaluate((el: HTMLElement) => el.getBoundingClientRect().width / el.parentElement!.getBoundingClientRect().width)
    expect(r).toBeCloseTo(1 / 4, 2)
  })

  test('should keep the columns stacked below 768px without is-mobile', async ({ page }) => {
    await page.setViewportSize({ width: 400, height: 800 })
    await page.mount(
      `<div class="ds-grid"><div class="ds-col @sm:is-half" id="a">A</div><div class="ds-col @sm:is-half" id="b">B</div></div>`,
    )
    await expect(page.locator('#b')).toBeVisible()
    const [a, b] = await Promise.all(['#a', '#b'].map(s => page.locator(s).boundingBox()))
    expect(b!.y).toBeGreaterThanOrEqual(a!.y + a!.height - 1)
  })

  for (const [width, ratio] of [
    [400, 3 / 4],
    [800, 1 / 2],
  ] as const) {
    test(`should size the column from 0 up and let @md: take over at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.mount(
        `<div class="ds-grid is-mobile"><div class="ds-col @sm:is-three-quarters @md:is-half" id="c">A</div></div>`,
      )
      await expect(page.locator('#c')).toBeVisible()
      const r = await page
        .locator('#c')
        .evaluate(
          (el: HTMLElement) => el.getBoundingClientRect().width / el.parentElement!.getBoundingClientRect().width,
        )
      expect(r).toBeCloseTo(ratio, 2)
    })
  }
})
