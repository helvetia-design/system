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

const widthOf = (page: any, sel: string) =>
  page.locator(sel).evaluate((el: Element) => el.getBoundingClientRect().width)

// S10 — @md:/@lg:/@xl: follow the grid's container width, tablet: stays viewport-based
test.describe('grid container queries', () => {
  test.use({ viewport: { width: 1440, height: 800 } })

  test('@md:is-6 is 50% in an 800px grid at a 1440px viewport', async ({ page }) => {
    await page.mount(`
      <div style="width:800px"><div class="ds-grid is-multiline">
        <div class="ds-col is-12 @md:is-6" id="c">A</div><div class="ds-col is-12 @md:is-6">B</div>
      </div></div>`)
    expect(await widthOf(page, '#c')).toBeCloseTo(400 + 16, 0) // grid has -1rem margins: 832 wide
  })

  test('@md:is-6 stays 100% in a 600px grid at a 1440px viewport', async ({ page }) => {
    await page.mount(`
      <div style="width:600px"><div class="ds-grid is-multiline">
        <div class="ds-col is-12 @md:is-6" id="c">A</div><div class="ds-col is-12 @md:is-6">B</div>
      </div></div>`)
    expect(await widthOf(page, '#c')).toBeCloseTo(600 + 32, 0)
  })

  test('@lg:is-4 and @xl:is-3 switch at 64em and 90em of container width', async ({ page }) => {
    await page.mount(`
      <div style="width:1000px"><div class="ds-grid is-multiline">
        <div class="ds-col is-12 @lg:is-4 @xl:is-3" id="c">A</div>
      </div></div>`)
    expect(await widthOf(page, '#c')).toBeCloseTo((1000 + 32) / 3, 0)
    await page.locator('#c').evaluate(el => ((el.closest('div[style]') as HTMLElement).style.width = '1500px'))
    expect(await widthOf(page, '#c')).toBeCloseTo((1500 + 32) / 4, 0)
  })

  test('tablet:is-6 is still viewport-based in a narrow grid', async ({ page }) => {
    await page.mount(`
      <div style="width:400px"><div class="ds-grid is-multiline">
        <div class="ds-col tablet:is-6" id="c">A</div>
      </div></div>`)
    expect(await widthOf(page, '#c')).toBeCloseTo((400 + 32) / 2, 0)
  })

  test('auto-width columns in nested grids still share the row', async ({ page }) => {
    await page.mount(`
      <div style="width:800px"><div class="ds-grid"><div class="ds-col">
        <div class="ds-grid"><div class="ds-col" id="a">A</div><div class="ds-col" id="b">B</div></div>
      </div></div></div>`)
    expect(await widthOf(page, '#a')).toBeCloseTo(await widthOf(page, '#b'), 0)
    expect(await widthOf(page, '#a')).toBeGreaterThan(100)
  })
})

// S12 — 1.4.10 reflow
test.describe('grid reflow at 320px', () => {
  test.use({ viewport: { width: 320, height: 640 } })

  test('grid page has no horizontal overflow', async ({ page }) => {
    await page.goto('/components/structure/grid/test/grid.style.html')
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    ).toBe(true)
  })
})

// non-breaking: a legacy-only grid is not a size container, so it keeps its content width in a shrink-to-fit parent
test.describe('grid legacy shrink-to-fit', () => {
  const mountRow = (page: any, col: string) =>
    page.mount(
      `<div style="display:inline-flex"><div class="ds-grid" id="g"><div class="${col}">Some content here</div></div></div>`,
    )

  test('tablet:/desktop: grid in an inline-flex row has the same width as one without responsive classes', async ({
    page,
  }) => {
    await mountRow(page, 'ds-col is-narrow')
    const plain = await widthOf(page, '#g')
    await mountRow(page, 'ds-col is-narrow tablet:is-6 desktop:is-4')
    expect(plain).toBeGreaterThan(50)
    expect(await widthOf(page, '#g')).toBeCloseTo(plain, 0)
  })

  test('an outer grid keeps its width when a nested grid uses @md:', async ({ page }) => {
    const row = (nestedCol: string) => `
      <div style="display:inline-flex"><div class="ds-grid" id="g"><div class="ds-col is-narrow">
        <div class="ds-grid"><div class="${nestedCol}">Some content here</div></div>
      </div></div></div>`
    await page.mount(row('ds-col is-narrow'))
    const plain = await widthOf(page, '#g')
    await page.mount(row('ds-col is-narrow @md:is-6'))
    expect(plain).toBeGreaterThan(50)
    expect(await widthOf(page, '#g')).toBeCloseTo(plain, 0)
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
