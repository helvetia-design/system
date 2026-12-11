import { DsToast, expect, test } from '@helvetia-design/playwright'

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

test.describe('queue', () => {
  test('should ignore an alert with the same color, heading and message', async ({ page }) => {
    await page.mount(`<ds-alert-container type="toast"></ds-alert-container>`)
    const container = page.locator('ds-alert-container')

    const ids = await container.evaluate(async (el: HTMLDsAlertContainerElement) => [
      await el.addAlert({ color: 'info', heading: 'Saved', message: 'm', duration: 'infinite' } as any),
      await el.addAlert({ color: 'info', heading: 'Saved', message: 'm', duration: 'infinite' } as any),
    ])

    expect(ids[0]).not.toBe('')
    expect(ids[1]).toBe('')
    await expect(container.locator('ds-toast')).toHaveCount(1)
  })

  test('should add an alert that differs only in its message', async ({ page }) => {
    await page.mount(`<ds-alert-container type="toast"></ds-alert-container>`)
    const container = page.locator('ds-alert-container')

    const ids = await container.evaluate(async (el: HTMLDsAlertContainerElement) => [
      await el.addAlert({ color: 'info', heading: 'Saved', message: 'first', duration: 'infinite' } as any),
      await el.addAlert({ color: 'info', heading: 'Saved', message: 'second', duration: 'infinite' } as any),
    ])

    expect(ids[1]).not.toBe('')
    await expect(container.locator('ds-toast')).toHaveCount(2)
  })

  test('should show at most five alerts and move the next one up when one is removed', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.mount(`<ds-alert-container type="toast"></ds-alert-container>`)
    const container = page.locator('ds-alert-container')

    const firstId = await container.evaluate(async (el: HTMLDsAlertContainerElement) => {
      const ids: string[] = []
      for (let i = 1; i <= 6; i++) {
        ids.push(await el.addAlert({ heading: `Alert ${i}`, message: `m${i}`, duration: 'infinite' } as any))
      }
      return ids[0]
    })

    await expect(container.locator('ds-toast')).toHaveCount(5)
    await expect(container.getByRole('heading', { name: 'Alert 6' })).toHaveCount(0)

    await container.evaluate((el: HTMLDsAlertContainerElement, id) => el.removeAlert(id), firstId)

    await expect(container.locator('ds-toast')).toHaveCount(5)
    await expect(container.getByRole('heading', { name: 'Alert 6' })).toBeVisible()
    await expect(container.getByRole('heading', { name: 'Alert 1' })).toHaveCount(0)
  })
})

test.describe('pause', () => {
  test('should hold the dismiss timer while the toast is paused and resume it afterwards', async ({ page }) => {
    await page.clock.install()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.mount(`
      <ds-alert-container type="toast"></ds-alert-container>
      <button id="outside">Outside</button>
    `)
    const container = page.locator('ds-alert-container')
    await container.evaluate((el: HTMLDsAlertContainerElement) =>
      el.addAlert({ heading: 'Saved', message: 'm', duration: 60000 } as any),
    )
    const toast = new DsToast(page.locator('ds-alert-container ds-toast'))
    await expect(toast.el).toHaveClass(/is-visible/)

    await toast.el.hover()
    await expect(toast.el).toHaveClass(/is-paused/)
    await page.clock.runFor(61000)
    await expect(toast.el).toHaveCount(1)

    await page.locator('#outside').hover()
    await expect(toast.el).not.toHaveClass(/is-paused/)
    await page.clock.runFor(61000)
    await expect(toast.el).toHaveCount(0)
  })
})
