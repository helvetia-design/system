import { expect, resolvedToken, test, type DsPage, type E2ELocator } from '@helvetia-design/playwright'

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

const addAlert = (container: E2ELocator, extra: Record<string, unknown> = {}) =>
  container.evaluate(
    (el: HTMLDsAlertContainerElement, alert) =>
      el.addAlert({ heading: 'H', message: 'M', closable: false, ...alert } as any),
    extra,
  )

const mountSnackbar = async (page: DsPage, alert: Record<string, unknown>) => {
  await page.mount(`<ds-alert-container type="snackbar"></ds-alert-container>`)
  const container = page.locator('ds-alert-container')
  const snackbar = container.locator('ds-snackbar')
  await page.clock.install()
  await page.clock.pauseAt(new Date(Date.now() + 1000))
  await addAlert(container, alert)
  await page.clock.runFor(100)
  await expect(snackbar).toHaveCount(1)
  return { snackbar }
}

test.describe('default duration', () => {
  type Case = { alert: Record<string, unknown>; expected: number | 'infinite' }
  const TOAST_CASES: Case[] = [
    { alert: {}, expected: 4000 },
    { alert: { color: 'info' }, expected: 4000 },
    { alert: { color: 'warning' }, expected: 5000 },
    { alert: { color: 'danger' }, expected: 7000 },
    { alert: { duration: 1234, color: 'danger' }, expected: 1234 },
    { alert: { duration: 'infinite' }, expected: 'infinite' },
    { alert: { duration: 0 }, expected: 'infinite' },
  ]

  for (const { alert, expected } of TOAST_CASES) {
    test(`toast ${JSON.stringify(alert)} resolves to ${expected}`, async ({ page }) => {
      await page.mount(`<ds-alert-container type="toast"></ds-alert-container>`)
      const container = page.locator('ds-alert-container')

      await addAlert(container, alert)

      const duration = await container.locator('ds-toast').evaluate((el: HTMLDsToastElement) => el.duration)
      expect(duration).toBe(expected)
    })
  }

  const SNACKBAR_INFINITE: Record<string, unknown>[] = [{}, { color: 'danger' }, { duration: 0 }]

  for (const alert of SNACKBAR_INFINITE) {
    test(`snackbar ${JSON.stringify(alert)} stays`, async ({ page }) => {
      const { snackbar } = await mountSnackbar(page, alert)

      await page.clock.runFor(60_000)
      await expect(snackbar).toHaveCount(1)
    })
  }

  test('snackbar {"duration":2500} closes after 2500ms', async ({ page }) => {
    const { snackbar } = await mountSnackbar(page, { duration: 2500 })
    // the duration timer starts when the snackbar has loaded, which takes real time, so wait for it before counting fake time
    await expect(async () => {
      await page.clock.runFor(16)
      await expect(snackbar).toHaveClass(/is-visible/, { timeout: 50 })
    }).toPass()

    await page.clock.runFor(2700)
    await expect(snackbar).toHaveCount(1)

    await page.clock.runFor(500)
    await expect(snackbar).toHaveCount(0)
  })
})

test.describe('animated', () => {
  test.beforeEach(async ({ page }) => {
    await page.mount(`<ds-alert-container type="toast"></ds-alert-container>`)
    await page.evaluate(() => {
      ;(window as any).DesignSystem.config.animated = true
    })
  })

  test('should show the progress bar for a numeric duration', async ({ page }) => {
    const container = page.locator('ds-alert-container')

    await addAlert(container, { duration: 5000 })

    await expect(container.locator('ds-toast')).toHaveClass(/has-progress-bar/)
  })

  test('should not show the progress bar for an infinite duration', async ({ page }) => {
    const container = page.locator('ds-alert-container')

    await addAlert(container, { duration: 'infinite' })

    await expect(container.locator('ds-toast')).toHaveClass(/is-visible/)
    await expect(container.locator('ds-toast')).not.toHaveClass(/has-progress-bar/)
  })

  test('should keep the alert in the DOM until the exit animation ended', async ({ page }) => {
    const container = page.locator('ds-alert-container')
    const id = await addAlert(container, { duration: 'infinite' })
    const toast = container.locator(`#${id}`)
    await expect(toast).toHaveClass(/is-visible/)

    const duration = parseFloat(await resolvedToken(container, '--ds-alias-motion-duration-moderate'))
    expect(duration).toBeGreaterThan(50)

    await page.clock.install()
    await page.clock.pauseAt(new Date(Date.now() + 1000))
    await container.evaluate((el: HTMLDsAlertContainerElement, alertId) => void el.removeAlert(alertId), id)

    await page.clock.runFor(50)
    await expect(toast).not.toHaveClass(/is-visible/)
    await page.clock.runFor(duration - 100)
    await expect(toast).toHaveCount(1)
    await page.clock.runFor(100)
    await expect(toast).toHaveCount(0)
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
