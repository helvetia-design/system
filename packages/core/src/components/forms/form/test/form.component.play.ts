import { expect, test } from '@helvetia-design/playwright'

const widthOf = (page: any, sel: string) =>
  page.locator(sel).evaluate((el: Element) => el.getBoundingClientRect().width)

// S10 (form) — @md:/@lg:/@xl: follow the form's container width, tablet: stays viewport-based
test.describe('form container queries', () => {
  test.use({ viewport: { width: 1440, height: 800 } })

  test('@md:is-6 is 50% in an 800px form at a 1440px viewport', async ({ page }) => {
    await page.mount(`
      <div style="width:800px"><div class="ds-form">
        <div class="ds-form-col @md:is-6" id="c">A</div><div class="ds-form-col @md:is-6">B</div>
      </div></div>`)
    expect(await widthOf(page, '#c')).toBeCloseTo((800 + 32) / 2, 0)
  })

  test('@md:is-6 stays 100% in a 600px form at a 1440px viewport', async ({ page }) => {
    await page.mount(`
      <div style="width:600px"><div class="ds-form">
        <div class="ds-form-col @md:is-6" id="c">A</div>
      </div></div>`)
    expect(await widthOf(page, '#c')).toBeCloseTo(600 + 32, 0)
  })

  test('tablet:is-6 is still viewport-based in a narrow form', async ({ page }) => {
    await page.mount(`
      <div style="width:400px"><div class="ds-form">
        <div class="ds-form-col tablet:is-6" id="c">A</div>
      </div></div>`)
    expect(await widthOf(page, '#c')).toBeCloseTo((400 + 32) / 2, 0)
  })
})

// S12 — 1.4.10 reflow
test.describe('form reflow at 320px', () => {
  test.use({ viewport: { width: 320, height: 640 } })

  test('form page has no horizontal overflow', async ({ page }) => {
    await page.goto('/components/forms/form/test/form.style.html')
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    ).toBe(true)
  })
})
