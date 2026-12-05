import { expect, test } from '@helvetia-design/playwright'

// The no-container-support fallback (@md:/@lg:/@xl: only inside @container) is checked for .ds-form-col in grid.a11y.play.ts.

const PAGE = '/components/forms/form/test/form.style.html'
// The demo page paints columns with s-bg-* placeholder fills that fail color-contrast, so axe scans a real form instead.
const FORM = `<main class="ds-container">
  <form class="ds-form" aria-label="Contact">
    ${['First name', 'Last name', 'Email', 'Phone', 'Street', 'City']
      .map(
        (l, i) =>
          `<div class="ds-form-col @md:is-6 @lg:is-4"><label for="f${i}">${l}</label><input id="f${i}" /></div>`,
      )
      .join('')}
  </form></main>`

const noHorizontalScroll = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth

test.describe('1.4.10 reflow at 320 px', () => {
  test.use({ viewport: { width: 320, height: 640 } })

  test('form page reflows', async ({ page }) => {
    await page.goto(PAGE)
    expect(await page.evaluate(noHorizontalScroll)).toBe(true)
  })

  test('form reflows and is axe-clean', async ({ page, a11y }) => {
    await page.mount(FORM)
    expect(await page.evaluate(noHorizontalScroll)).toBe(true)
    await a11y('.ds-form')
  })
})

test.describe('focus order when the container layout switches', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  for (const width of [600, 900, 1100]) {
    test(`Tab order = DOM order = visual order at container ${width}px`, async ({ page }) => {
      await page.mount(`
        <div style="width:${width}px"><form class="ds-form">
          ${[1, 2, 3, 4, 5, 6]
            .map(n => `<div class="ds-form-col @md:is-6 @lg:is-4"><label>Field ${n} <input id="f${n}" /></label></div>`)
            .join('')}
        </form></div>`)
      const boxes = await page.locator('.ds-form-col').evaluateAll(cols =>
        cols.map(c => {
          const r = c.getBoundingClientRect()
          return { top: r.top, bottom: r.bottom, left: r.left, order: getComputedStyle(c).order }
        }),
      )
      const outOfOrder = boxes.filter((b, i) => {
        if (b.order !== '0') return true
        const prev = boxes[i - 1]
        if (!prev) return false
        const sameRow = b.top < prev.bottom - 1 && b.bottom > prev.top + 1
        return sameRow ? b.left <= prev.left : b.top < prev.bottom - 1
      })
      expect(outOfOrder, 'columns reordered or out of visual order').toEqual([])
      await page.locator('#f1').focus()
      for (const n of [2, 3, 4, 5, 6]) {
        await page.keyboard.press('Tab')
        await expect(page.locator(`#f${n}`)).toBeFocused()
      }
    })
  }
})

test.describe('1.4.4 200 % zoom at 1440 (720 × 900 @2x)', () => {
  test.use({ viewport: { width: 720, height: 900 }, deviceScaleFactor: 2 })

  test('form page has no horizontal scroll and no clipped column text', async ({ page }) => {
    await page.goto(PAGE)
    expect(await page.evaluate(noHorizontalScroll)).toBe(true)
    const clipped = await page
      .locator('.ds-form-col')
      .evaluateAll(
        cols =>
          cols.filter(c => getComputedStyle(c).overflow !== 'visible' && c.scrollWidth > c.clientWidth + 1).length,
      )
    expect(clipped).toBe(0)
  })

  test('form is axe-clean', async ({ page, a11y }) => {
    await page.mount(FORM)
    expect(await page.evaluate(noHorizontalScroll)).toBe(true)
    await a11y('.ds-form')
  })
})
