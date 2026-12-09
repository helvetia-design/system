import { expect, test, type DsPage } from '@helvetia-design/playwright'

test.describe('component', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.mount(`<ds-alert-container type="toast"></ds-alert-container>`)
  })

  test('Should keep alerts added while removeAll is waiting', async ({ page }) => {
    const container = page.locator('ds-alert-container')

    const newId = await container.evaluate(async (el: HTMLDsAlertContainerElement) => {
      await el.addAlert({ heading: 'Old', message: 'old', duration: 'infinite' } as any)
      const removing = el.removeAll()
      const id = await el.addAlert({ heading: 'New', message: 'new', duration: 'infinite' } as any)
      await removing
      return id
    })

    expect(newId).not.toBe('')
    await expect(container.locator(`#${newId}`)).toHaveCount(1)
    await expect(container.locator('ds-toast')).toHaveCount(1)
  })
})

// removeAlert waits for the effective moderate token (a long override proves it is read);
// under reduced motion toasts fade without sliding.
test.describe('motion', () => {
  const MOTION_CASES = [
    {
      reducedMotion: 'no-preference',
      hostStyle: '--ds-alias-motion-duration-moderate: 600ms',
      min: 600,
      moderate: '600ms',
      startTransform: 'translateY(-120%)',
    },
    // under reduce the token resolves to the 100ms cap
    { reducedMotion: 'reduce', hostStyle: '', min: 100, moderate: '100ms', startTransform: 'translateY(0)' },
  ] as const

  MOTION_CASES.forEach(({ reducedMotion, hostStyle, min, moderate, startTransform }) => {
    test(`toast removal waits for the token with reducedMotion ${reducedMotion}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion })
      await page.mount(`<ds-alert-container type="toast" style="${hostStyle}"></ds-alert-container>`)
      const container = page.locator('ds-alert-container')

      const result = await container.evaluate(async (el: HTMLDsAlertContainerElement) => {
        const id = await el.addAlert({ heading: 'Saved', message: 'm', duration: 5000 } as any)
        let toast: HTMLElement | null = null
        while (!(toast = el.shadowRoot!.querySelector('ds-toast'))) await new Promise(requestAnimationFrame)
        await (toast as any).componentOnReady()
        // the slide-in start position (a container-set custom property); pinned in place under reduce
        const startTransform = getComputedStyle(toast).getPropertyValue('--toast-animation-start-transform').trim()
        const countdown = toast.style.getPropertyValue('--toast-progress-duration')
        const start = performance.now()
        await el.removeAlert(id)
        const moderate = getComputedStyle(el).getPropertyValue('--ds-alias-motion-duration-moderate').trim()
        return { ms: performance.now() - start, startTransform, countdown, moderate }
      })

      expect(result.ms).toBeGreaterThanOrEqual(min)
      expect(result.moderate).toBe(moderate)
      expect(result.startTransform).toBe(startTransform)
      expect(result.countdown).toBe('5000ms')
      await expect(container.locator('ds-toast')).toHaveCount(0)
    })
  })
})

test.describe('deprecation warnings', () => {
  const collectWarnings = (page: DsPage) => {
    const warnings: string[] = []
    page.on('console', message => {
      if (message.type() === 'warning') warnings.push(message.text())
    })
    return warnings
  }

  test('should warn once about animated, also for the initial attribute', async ({ page }) => {
    const warnings = collectWarnings(page)
    await page.mount(`<ds-alert-container type="toast" animated></ds-alert-container>`)
    await page.locator('ds-alert-container').evaluate((el: HTMLDsAlertContainerElement) => (el.animated = false))
    await page.waitForChanges()

    const animatedWarnings = warnings.filter(text => text.includes('[ds-alert-container] `animated` is deprecated'))
    expect(animatedWarnings).toHaveLength(1)
    expect(animatedWarnings[0]).toContain('Removed in 1.0.0.')
  })

  test('should warn once about container, also for the initial attribute', async ({ page }) => {
    const warnings = collectWarnings(page)
    await page.mount(`<ds-alert-container type="toast" container="fluid"></ds-alert-container>`)
    await page.locator('ds-alert-container').evaluate((el: HTMLDsAlertContainerElement) => (el.container = 'wide'))
    await page.waitForChanges()

    const containerWarnings = warnings.filter(text => text.includes('[ds-alert-container] `container` is deprecated'))
    expect(containerWarnings).toHaveLength(1)
    expect(containerWarnings[0]).toContain('Removed in 1.0.0.')
  })

  test('should not warn without deprecated props', async ({ page }) => {
    const warnings = collectWarnings(page)
    await page.mount(`<ds-alert-container type="toast"></ds-alert-container>`)

    expect(warnings.filter(text => text.includes('deprecated'))).toEqual([])
  })
})
