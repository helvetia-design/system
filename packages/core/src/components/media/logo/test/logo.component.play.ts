import { DsLogo, type DsPage, expect, test } from '@helvetia-design/playwright'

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
  const mountLogo = async (page: DsPage, html: string, animated = true) => {
    await page.mount(`<div id="host"></div>`)
    await page.waitForFunction(() => (window as any).dsAppReady)
    await page.evaluate(
      ({ html, animated }) => {
        ;(window as any).DesignSystem.config.animated = animated
        document.querySelector('#host')!.innerHTML = html
      },
      { html, animated },
    )
  }

  test('removing the animated attribute clears #animated content', async ({ page }) => {
    await mountLogo(page, '<ds-logo animated></ds-logo>')
    await expect(page.locator('ds-logo #animated svg')).toBeAttached()

    await page.locator('ds-logo').evaluate(el => el.removeAttribute('animated'))

    await expect(page.locator('ds-logo #animated svg')).toHaveCount(0)
  })

  test('is-animated is absent when config animated=false', async ({ page }) => {
    await mountLogo(page, '<ds-logo animated></ds-logo>', false)
    await expect(page.locator('ds-logo')).toBeAttached()
    await page.waitForChanges()

    await expect(page.locator('ds-logo')).not.toHaveClass(/is-animated/)
  })

  test('removing the logo clears #animated content', async ({ page }) => {
    await mountLogo(page, '<ds-logo animated></ds-logo>')
    await expect(page.locator('ds-logo #animated svg')).toBeAttached()
    const animated = await page.locator('ds-logo #animated').elementHandle()

    await page.locator('ds-logo').evaluate(el => el.remove())

    expect(await animated!.evaluate(el => el.childElementCount)).toBe(0)
  })

  test('animates two logos of the same color', async ({ page }) => {
    await mountLogo(page, '<ds-logo animated></ds-logo><ds-logo animated></ds-logo>')

    await expect(page.locator('ds-logo').first().locator('#animated svg')).toBeAttached()
    await expect(page.locator('ds-logo').last().locator('#animated svg')).toBeAttached()
  })

  test('keeps the running animation on unrelated re-renders', async ({ page }) => {
    await mountLogo(page, '<ds-logo animated brand="baloise"></ds-logo>')
    const logo = page.locator('ds-logo')
    await expect(logo.locator('#animated svg')).toBeAttached()
    const svg = await logo.locator('#animated svg').elementHandle()

    await logo.evaluate((el: HTMLDsLogoElement) => (el.size = 'sm'))
    await expect(logo).toHaveClass(/is-sm/)
    await logo.evaluate((el: HTMLDsLogoElement) => (el.brand = 'helvetia'))
    await page.waitForChanges()
    await logo.evaluate((el: HTMLDsLogoElement) => (el.size = 'lg'))
    await expect(logo).toHaveClass(/is-lg/)
    await page.waitForChanges()

    expect(await svg!.evaluate(el => el.isConnected && el.parentElement?.id === 'animated')).toBe(true)
    await expect(logo.locator('#animated svg')).toHaveCount(1)
  })

  test('rebuilds the animation when inverted changes', async ({ page }) => {
    await mountLogo(page, '<ds-logo animated></ds-logo>')
    const logo = page.locator('ds-logo')
    await expect(logo.locator('#animated svg')).toBeAttached()
    const svg = await logo.locator('#animated svg').elementHandle()

    await logo.evaluate((el: HTMLDsLogoElement) => (el.inverted = true))

    await expect.poll(() => svg!.evaluate(el => el.isConnected)).toBe(false)
    await expect(logo.locator('#animated svg')).toHaveCount(1)
  })

  test('has is-animated when config animated=true', async ({ page }) => {
    await mountLogo(page, '<ds-logo animated></ds-logo>')

    await expect(page.locator('ds-logo')).toHaveClass(/is-animated/)
  })

  test('keeps the static logo when the animation chunk fails to load', async ({ page }) => {
    const errors: Error[] = []
    page.on('pageerror', error => errors.push(error))
    let markAborted!: () => void
    const chunkAborted = new Promise<void>(resolve => (markAborted = resolve))
    await page.route('**/*.js', async route => {
      const response = await route.fetch()
      const body = await response.text()
      if (body.includes('80 80 980 980')) {
        markAborted()
        return route.abort()
      }
      return route.fulfill({ response, body })
    })
    await mountLogo(page, '<ds-logo animated></ds-logo>')
    await chunkAborted
    await page.waitForChanges()

    await expect(page.locator('ds-logo #animated svg')).toHaveCount(0)
    await expect(page.locator('ds-logo svg').first()).toBeAttached()
    expect(errors).toEqual([])
  })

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
