import { expect, test } from '@helvetia-design/playwright'

// [class, max-width@360, padding@360, max-width@1440, padding@1440]; full max-width is `calc(100% + 2 * gutter)`
const CASES: [string, string, string, string, string][] = [
  ['ds-container', '1432px', '16px', '1528px', '64px'],
  ['ds-container is-page', '1432px', '16px', '1528px', '64px'],
  ['ds-container is-narrow', '832px', '16px', '896px', '48px'],
  ['ds-container is-compact', '832px', '16px', '896px', '48px'],
  ['ds-container is-full', 'calc(100% + 32px)', '16px', 'calc(100% + 64px)', '32px'],
  ['ds-container is-fluid', 'calc(100% + 32px)', '16px', 'calc(100% + 64px)', '32px'],
]

for (const [cls, max360, px360, max1440, px1440] of CASES) {
  for (const [width, max, px] of [
    [360, max360, px360],
    [1440, max1440, px1440],
  ] as const) {
    test.describe(`container "${cls}" @${width}`, () => {
      test.use({ viewport: { width, height: 800 } })

      test('should compute max-width and gutter', async ({ page }) => {
        await page.mount(`<div class="${cls}" id="c">Content</div>`)
        const c = page.locator('#c')
        await expect(c).toHaveCSS('max-width', max)
        await expect(c).toHaveCSS('padding-left', px)
        await expect(c).toHaveCSS('padding-right', px)
      })
    })
  }
}

// Content cap (max-width minus both gutters) holds across the gutter steps: [class, width, max-width, padding]
for (const [cls, width, max, px] of [
  ['ds-container is-narrow', 768, '856px', '28px'],
  ['ds-container is-narrow', 1023, '872px', '36px'],
  ['ds-container', 1024, '1488px', '44px'],
] as const) {
  test.describe(`container "${cls}" @${width}`, () => {
    test.use({ viewport: { width, height: 800 } })

    test('should cap the content width at the gutter step', async ({ page }) => {
      await page.mount(`<div class="${cls}" id="c">Content</div>`)
      await expect(page.locator('#c')).toHaveCSS('max-width', max)
      await expect(page.locator('#c')).toHaveCSS('padding-left', px)
    })
  })
}

test.describe('deprecated --container-max-width', () => {
  test.use({ viewport: { width: 1440, height: 800 } })

  test('should still be the whole box width, gutter included', async ({ page }) => {
    await page.mount(`<div class="ds-container" id="c" style="--container-max-width: 700px">Content</div>`)
    await expect(page.locator('#c')).toHaveCSS('max-width', '700px')
  })
})
