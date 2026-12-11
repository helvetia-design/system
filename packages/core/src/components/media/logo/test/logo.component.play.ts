import { DsLogo, expect, test } from '@helvetia-design/playwright'

test.describe('component', () => {
  test('should be visible', async ({ page }) => {
    await page.mount(`
      <ds-logo></ds-logo>
    `)

    const dsLogo = new DsLogo(page.locator('ds-logo'))

    await dsLogo.assertToBeVisible()
  })
})

test.describe('accessible name', () => {
  test('should name the logo after the brand', async ({ page }) => {
    await page.mount(`<ds-logo brand="baloise"></ds-logo><ds-logo id="h" brand="helvetia"></ds-logo>`)

    await expect(page.locator('ds-logo').first()).toHaveRole('img')
    await expect(page.locator('ds-logo').first()).toHaveAccessibleName('Baloise')
    await expect(page.locator('#h')).toHaveAccessibleName('Helvetia')
  })

  test('should prefer a11yLabel', async ({ page }) => {
    await page.mount(`<ds-logo a-1-1y-label="Company logo"></ds-logo>`)

    await expect(page.locator('ds-logo')).toHaveAccessibleName('Company logo')
  })

  test('should keep an aria-label set on the host', async ({ page }) => {
    await page.mount(`<ds-logo brand="baloise" aria-label="Back to home"></ds-logo>`)
    await page.locator('ds-logo').evaluate((el: HTMLDsLogoElement) => (el.brand = 'helvetia'))

    await expect(page.locator('ds-logo')).toHaveAccessibleName('Back to home')
  })

  test('should prefer a11yLabel over the host aria-label', async ({ page }) => {
    await page.mount(`<ds-logo aria-label="Back to home" a-1-1y-label="Company logo"></ds-logo>`)

    await expect(page.locator('ds-logo')).toHaveAccessibleName('Company logo')
  })
})

// S13 — mobile logo size flips at lg (1024px)
test.describe('breakpoint', () => {
  const widthAt = async (page: any, width: number) => {
    await page.setViewportSize({ width, height: 800 })
    await page.mount(`<ds-logo></ds-logo>`)
    return page.locator('ds-logo').evaluate((el: Element) => el.getBoundingClientRect().width)
  }

  test('should switch between the mobile and desktop size at 1024px', async ({ page }) => {
    const touch = await widthAt(page, 1023)
    const desktop = await widthAt(page, 1024)
    expect(touch).not.toBeCloseTo(desktop, 0)
  })
})

test.describe('animation', () => {
  test('should render the full static logo when the global config disables animation', async ({ page }) => {
    await page.mount(`<ds-logo animated brand="helvetia"></ds-logo>`)
    await page.waitForFunction(() => (window as any).dsAppReady)

    await expect(page.locator('ds-logo svg[viewBox$="1084 204"]')).toHaveAttribute('viewBox', '0 0 1084 204')
    await expect(page.locator('ds-logo #animated')).toBeHidden()
  })

  test('should render the text-only logo next to the animation when the global config allows it', async ({ page }) => {
    await page.mount(`<div id="host"></div>`)
    await page.waitForFunction(() => (window as any).dsAppReady)
    await page.evaluate(() => {
      ;(window as any).DesignSystem.config.animated = true
      document.querySelector('#host')!.innerHTML = '<ds-logo animated brand="helvetia"></ds-logo>'
    })

    await expect(page.locator('ds-logo svg[viewBox$="1084 204"]')).toHaveAttribute('viewBox', '230 0 1084 204')
    await expect(page.locator('ds-logo #animated')).toBeVisible()
  })

  test('should remove the animation when the global config disables it at runtime', async ({ page }) => {
    await page.mount(`<div id="host"></div>`)
    await page.waitForFunction(() => (window as any).dsAppReady)
    await page.evaluate(() => {
      ;(window as any).DesignSystem.config.animated = true
      document.querySelector('#host')!.innerHTML = '<ds-logo animated brand="helvetia"></ds-logo>'
    })
    const animation = page.locator('ds-logo #animated svg')
    await expect(animation).toBeAttached()

    await page.evaluate(() => ((window as any).DesignSystem.config.animated = false))

    await expect(page.locator('ds-logo svg[viewBox$="1084 204"]')).toHaveAttribute('viewBox', '0 0 1084 204')
    await expect(animation).not.toBeAttached()
  })
})
