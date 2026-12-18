import { expect, test } from '@helvetia-design/playwright'

const ITEMS = `
  <ds-carousel-item name="s1"><div style="height:150px;color:#fff;background:#4a5568">Slide 1</div></ds-carousel-item>
  <ds-carousel-item name="s2"><div style="height:150px;color:#fff;background:#2d3748">Slide 2</div></ds-carousel-item>
  <ds-carousel-item name="s3"><div style="height:150px;color:#fff;background:#1a202c">Slide 3</div></ds-carousel-item>
`

const PRODUCT_ITEMS = `
  <ds-carousel-item name="p1">Item 1</ds-carousel-item>
  <ds-carousel-item name="p2">Item 2</ds-carousel-item>
  <ds-carousel-item name="p3">Item 3</ds-carousel-item>
`

test.describe('a11y — image variant', () => {
  test('basic with dots', async ({ page, a11y }) => {
    await page.mount(`<ds-carousel label="Image gallery">${ITEMS}</ds-carousel>`)
    await a11y('ds-carousel')
  })

  test('no controls', async ({ page, a11y }) => {
    await page.mount(`<ds-carousel label="Image gallery" controls="none">${ITEMS}</ds-carousel>`)
    await a11y('ds-carousel')
  })

  test('preset value', async ({ page, a11y }) => {
    await page.mount(`<ds-carousel label="Image gallery" value="s2">${ITEMS}</ds-carousel>`)
    await a11y('ds-carousel')
  })

  test('below controls', async ({ page, a11y }) => {
    await page.mount(`<ds-carousel label="Image gallery" controls="large-below">${ITEMS}</ds-carousel>`)
    await a11y('ds-carousel')
  })
})

test.describe('a11y — tile variant', () => {
  test('basic', async ({ page, a11y }) => {
    await page.mount(`<ds-carousel variant="tile" controls="large" label="Products">${PRODUCT_ITEMS}</ds-carousel>`)
    await a11y('ds-carousel')
  })

  test('below controls', async ({ page, a11y }) => {
    await page.mount(
      `<ds-carousel variant="tile" controls="large-below" label="Products">${PRODUCT_ITEMS}</ds-carousel>`,
    )
    await a11y('ds-carousel')
  })
})

test.describe('1.4.10 reflow at 320 px', () => {
  test.use({ viewport: { width: 320, height: 640 } })

  test('carousel page reflows and is axe-clean', async ({ page, a11y }) => {
    await page.goto('/components/structure/carousel/test/carousel.visual.html')
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    ).toBe(true)
    await a11y('main')
  })
})

// S11: items-per-view md:/lg: switch on the carousel's own width — keyboard must still reach every item
test.describe('keyboard reaches every item when the container layout switches', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  const TILES = [1, 2, 3, 4, 5, 6].map(n => `<ds-carousel-item name="p${n}">Item ${n}</ds-carousel-item>`).join('')

  for (const width of [600, 900]) {
    // 2.4.11 bar: the focused item is not entirely hidden. Full visibility fails at 900px (pre-S4, same with
    // items-per-view="2"): two tiles overflow the track by ~9px and Tab to p4 leaves it ~48% visible.
    test(`tile: Tab walks all items in DOM order and scrolls each into view at container ${width}px`, async ({
      page,
    }) => {
      await page.mount(`
        <div style="width:${width}px">
          <ds-carousel variant="tile" controls="large" items-per-view="1 @md:2 @lg:3" label="Products">${TILES}</ds-carousel>
        </div>`)
      await page.locator('ds-carousel .carousel-track').focus()
      const track = page.locator('ds-carousel .carousel-track')
      for (let n = 1; n <= 6; n++) {
        await page.keyboard.press('Tab')
        const item = page.locator(`ds-carousel-item[name="p${n}"]`)
        await expect(item).toBeFocused()
        await expect
          .poll(async () => {
            const [t, i] = [await track.boundingBox(), await item.boundingBox()]
            const visible = Math.min(i!.x + i!.width, t!.x + t!.width) - Math.max(i!.x, t!.x)
            return visible > 0
          }, `p${n} not entirely hidden in the track`)
          .toBe(true)
      }
      await page.keyboard.press('Enter')
      await expect(page.locator('ds-carousel-item[name="p6"]')).toHaveAttribute('aria-pressed', 'true')
    })

    test(`slide: arrow keys reach every slide at container ${width}px`, async ({ page }) => {
      await page.mount(`<div style="width:${width}px"><ds-carousel label="Image gallery">${ITEMS}</ds-carousel></div>`)
      const carousel = page.locator('ds-carousel')
      await page.locator('ds-carousel .carousel-track').focus()
      for (const name of ['s2', 's3']) {
        await page.keyboard.press('ArrowRight')
        await expect(carousel).toHaveJSProperty('value', name)
      }
      await page.keyboard.press('Home')
      await expect(carousel).toHaveJSProperty('value', 's1')
    })
  }
})
