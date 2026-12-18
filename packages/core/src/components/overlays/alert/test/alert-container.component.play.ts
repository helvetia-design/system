import { DsToast, expect, resolvedToken, test, type DsPage, type E2ELocator } from '@helvetia-design/playwright'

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
    { alert: { color: 'danger' }, expected: 'infinite' },
    { alert: { duration: 1234, color: 'danger' }, expected: 'infinite' },
    { alert: { duration: 1234, color: 'info' }, expected: 1234 },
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

test.describe('persistence', () => {
  const add = (page: any, alert: Record<string, unknown>) =>
    page.locator('ds-alert-container').evaluate((el: HTMLDsAlertContainerElement, a: any) => el.addAlert(a), alert)

  test('should keep danger and actionable toasts past the duration and dismiss plain ones', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.mount(`<ds-alert-container type="toast"></ds-alert-container>`)
    const container = page.locator('ds-alert-container')

    const danger = await add(page, { heading: 'D', message: 'danger', color: 'danger', duration: 300 })
    const action = await add(page, { heading: 'A', message: 'action', color: 'info', action: 'Undo', duration: 300 })
    const plain = await add(page, { heading: 'P', message: 'plain', color: 'info', duration: 300 })

    await page.waitForTimeout(1000) // well past duration + removal
    await expect(container.locator(`#${plain}`)).toHaveCount(0)
    await expect(container.locator(`#${danger}`)).toHaveCount(1)
    await expect(container.locator(`#${action}`)).toHaveCount(1)
    await expect(container.locator(`#${danger}`)).not.toHaveClass(/has-progress-bar/)
    await expect(container.locator(`#${action}`)).not.toHaveClass(/has-progress-bar/)
  })
})

// toasts never span the page: the wrapper max-width follows the layout container size
test.describe('container', () => {
  // max-width of the wrapper vs the token it should resolve to (probe resolves the token in the same host)
  const widths = (el: HTMLElement, token: string) => {
    const probe = document.createElement('div')
    probe.style.maxWidth = token.startsWith('--') ? `var(${token})` : token
    el.shadowRoot!.appendChild(probe)
    const expected = getComputedStyle(probe).maxWidth
    probe.remove()
    return { expected, actual: getComputedStyle(el.shadowRoot!.querySelector('#wrapper')!).maxWidth }
  }

  const PAGE_WIDTH = 'calc(var(--ds-container-width-page) + 2 * var(--ds-container-gutter-page))'
  const FULL_WIDTH = 'calc(var(--ds-container-width-full) + 2 * var(--ds-container-gutter-full))'
  const CASES = [
    // page and full wrappers are the content width plus both gutters
    { attr: '', token: PAGE_WIDTH },
    { attr: 'container="default"', token: PAGE_WIDTH },
    { attr: 'container="fluid"', token: FULL_WIDTH },
    { attr: 'container="compact"', token: '--ds-alias-container-width-compact' },
  ]

  CASES.forEach(({ attr, token }) => {
    test(`toast wrapper max-width follows ${token} for "${attr}"`, async ({ page }) => {
      await page.setViewportSize({ width: 2000, height: 900 })
      await page.mount(`<ds-alert-container type="toast" ${attr}></ds-alert-container>`)
      const { expected, actual } = await page.locator('ds-alert-container').evaluate(widths, token)
      expect(expected).not.toBe('none')
      expect(actual).toBe(expected)
    })
  })

  const create = (page: any, opts: object) =>
    page.evaluate(
      (o: object) =>
        (window as any).DesignSystem.toastController.create({
          heading: 'H',
          message: 'm',
          closable: true,
          duration: 'infinite',
          ...o,
        }),
      opts,
    )

  // polls until the wrapper max-width matches `token` and differs from `other`
  const pollWidth = (page: any, token: string, other = '--ds-alias-container-width-default') =>
    expect
      .poll(async () => {
        const locator = page.locator('ds-alert-container')
        const a = await locator.evaluate(widths, token)
        const b = await locator.evaluate(widths, other)
        return a.actual === a.expected && b.actual !== b.expected
      })
      .toBe(true)

  test('dsToastController.create sets the container size on the shared container', async ({ page }) => {
    await page.setViewportSize({ width: 2000, height: 900 })
    await page.mount(`<ds-alert-container id="ds-toast-container" type="toast"></ds-alert-container>`)
    await create(page, { container: 'compact' })
    await pollWidth(page, '--ds-alias-container-width-compact')
  })

  test('dsToastController.create sets the container size when it creates the container', async ({ page }) => {
    await page.setViewportSize({ width: 2000, height: 900 })
    await page.mount(`<div></div>`)
    await expect(page.locator('ds-alert-container')).toHaveCount(0)
    await create(page, { container: 'compact' })
    await expect(page.locator('ds-alert-container')).toHaveCount(1)
    await pollWidth(page, '--ds-alias-container-width-compact')
  })

  test('dsToastController.create without container keeps the existing size', async ({ page }) => {
    await page.setViewportSize({ width: 2000, height: 900 })
    await page.mount(
      `<ds-alert-container id="ds-toast-container" type="toast" container="compact"></ds-alert-container>`,
    )
    await create(page, {})
    await expect(page.locator('ds-alert-container ds-toast')).toHaveCount(1)
    await pollWidth(page, '--ds-alias-container-width-compact')
  })

  test('snackbar ignores container: no ds-container class on the wrapper', async ({ page }) => {
    await page.mount(`<ds-alert-container type="snackbar" container="fluid"></ds-alert-container>`)
    const wrapper = page.locator('ds-alert-container #wrapper')
    await expect(wrapper).toBeAttached()
    await expect(wrapper).not.toHaveClass(/ds-container/)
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

  test('should not warn without deprecated props', async ({ page }) => {
    const warnings = collectWarnings(page)
    await page.mount(`<ds-alert-container type="toast"></ds-alert-container>`)

    expect(warnings.filter(text => text.includes('deprecated'))).toEqual([])
  })
})
