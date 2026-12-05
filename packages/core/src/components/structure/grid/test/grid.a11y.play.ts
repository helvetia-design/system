import { expect, test } from '@helvetia-design/playwright'
import type { Page } from '@playwright/test'

const noHorizontalScroll = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth

// 1.3.2 / 2.4.3: DOM order must stay visual order — rows top to bottom, LTR within a row.
// Counts, per parent, children that are reordered (`order`, reverse flex) or sit before their DOM predecessor.
const readingOrderBroken = (page: Page, sel: string) =>
  page.locator(sel).evaluateAll(els => {
    const groups = new Map<Element, Element[]>()
    els.forEach(el => groups.set(el.parentElement!, [...(groups.get(el.parentElement!) ?? []), el]))
    let broken = 0
    groups.forEach((kids, parent) => {
      const flex = getComputedStyle(parent)
      if (/reverse/.test(flex.flexDirection + flex.flexWrap)) broken++
      const boxes = kids.map(k => k.getBoundingClientRect())
      kids.forEach((k, i) => {
        if (getComputedStyle(k).order !== '0') broken++
        if (i === 0) return
        const [prev, b] = [boxes[i - 1], boxes[i]]
        const sameRow = b.top < prev.bottom - 1 && b.bottom > prev.top + 1 // vertical overlap (vcentered rows)
        if (sameRow ? b.left <= prev.left : b.top < prev.bottom - 1) broken++
      })
    })
    return broken
  })

test.describe('1.4.10 reflow at 320 px', () => {
  test.use({ viewport: { width: 320, height: 640 } })

  test('grid page reflows and is axe-clean', async ({ page, a11y }) => {
    await page.goto('/components/structure/grid/test/grid.style.html')
    expect(await page.evaluate(noHorizontalScroll)).toBe(true)
    await a11y('main')
  })
})

test.describe('reading order when the container layout switches', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  for (const width of [600, 900, 1100]) {
    test(`DOM order = visual order at container ${width}px`, async ({ page }) => {
      await page.mount(`
        <div style="width:${width}px"><div class="ds-grid is-multiline">
          ${[1, 2, 3, 4, 5, 6].map(n => `<div class="ds-col is-12 @md:is-6 @lg:is-4">Col ${n}</div>`).join('')}
        </div></div>`)
      expect(await readingOrderBroken(page, '.ds-col')).toBe(0)
    })
  }

  for (const width of [320, 1440]) {
    test(`grid page keeps DOM order = visual order at viewport ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/components/structure/grid/test/grid.style.html')
      expect(await readingOrderBroken(page, '.ds-grid > .ds-col')).toBe(0)
    })
  }
})

test('fallback: container-based columns exist only inside @container, so no support = mobile layout', async ({
  page,
}) => {
  await page.goto('/components/structure/grid/test/grid.style.html')
  const { leaked, contained } = await page.evaluate(() => {
    const out = { leaked: [] as string[], contained: 0 }
    const walk = (rules: CSSRuleList, inContainer: boolean) => {
      for (const rule of Array.from(rules)) {
        const isContainerCol =
          rule instanceof CSSStyleRule && /\.ds-(form-)?col\.\\@(md|lg|xl)\\:/.test(rule.selectorText)
        if (isContainerCol && inContainer) out.contained++
        else if (isContainerCol) out.leaked.push((rule as CSSStyleRule).selectorText)
        if ('cssRules' in rule)
          walk((rule as CSSGroupingRule).cssRules, inContainer || rule instanceof CSSContainerRule)
      }
    }
    for (const sheet of Array.from(document.styleSheets)) walk(sheet.cssRules, false)
    return out
  })
  expect(contained, '@md:/@lg:/@xl: column rules found').toBeGreaterThan(0)
  expect(leaked).toEqual([])
})

test.describe('1.4.4 200 % zoom at 1440 (720 × 900 @2x)', () => {
  test.use({ viewport: { width: 720, height: 900 }, deviceScaleFactor: 2 })

  test('grid page has no horizontal scroll, no clipped column text, and is axe-clean', async ({ page, a11y }) => {
    await page.goto('/components/structure/grid/test/grid.style.html')
    expect(await page.evaluate(noHorizontalScroll)).toBe(true)
    const clipped = await page
      .locator('.ds-col')
      .evaluateAll(
        cols =>
          cols.filter(c => getComputedStyle(c).overflow !== 'visible' && c.scrollWidth > c.clientWidth + 1).length,
      )
    expect(clipped).toBe(0)
    await a11y('main')
  })
})
