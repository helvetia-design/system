import {
  expect,
  expectDifferentComputedStyle,
  expectSameComputedStyle,
  mountAnimated,
  test,
} from '@helvetia-design/playwright'

test.describe('component', () => {
  const LOGO_SIZE_MD = 64
  const LOGO_SIZE_SM = 32

  const RESERVED_SIZE_CASES = [
    { name: 'while the animation is disabled', html: '<ds-spinner></ds-spinner>', animated: false, size: LOGO_SIZE_MD },
    { name: 'when deactivated', html: '<ds-spinner deactivated></ds-spinner>', animated: true, size: LOGO_SIZE_MD },
    { name: 'for size sm', html: '<ds-spinner size="sm"></ds-spinner>', animated: false, size: LOGO_SIZE_SM },
  ]

  RESERVED_SIZE_CASES.forEach(({ name, html, animated, size }) => {
    test(`should reserve the logo size ${name}`, async ({ page }) => {
      await page.mount(`<div id="host"></div>`)
      await page.waitForFunction(() => (window as any).dsAppReady)
      await page.evaluate(
        ({ html, animated }) => {
          ;(window as any).DesignSystem.config.animated = animated
          document.querySelector('#host')!.innerHTML = html
        },
        { html, animated },
      )

      await expect(page.locator('ds-spinner #inner')).toBeAttached()
      await expect(page.locator('ds-spinner #inner svg')).not.toBeAttached()
      const box = await page
        .locator('ds-spinner')
        .evaluate(el => el.shadowRoot!.firstElementChild!.getBoundingClientRect())
      expect(box.width).toBe(size)
      expect(box.height).toBeGreaterThanOrEqual(size)
      expect(box.height).toBeLessThan(size * 2)
    })
  })

  test('should not change its size when the animation svg is attached', async ({ page }) => {
    await page.mount(`<div id="host"></div>`)
    await page.waitForFunction(() => (window as any).dsAppReady)
    await page.evaluate(() => {
      document.querySelector('#host')!.innerHTML = '<ds-spinner></ds-spinner>'
    })
    const spinner = page.locator('ds-spinner')
    await expect(page.locator('ds-spinner #inner')).toBeAttached()
    const before = await spinner.boundingBox()

    await page.evaluate(() => {
      ;(window as any).DesignSystem.config.animated = true
      const el = document.querySelector('ds-spinner')!
      el.deactivated = true
      el.deactivated = false
    })
    await expect(page.locator('ds-spinner #inner svg')).toBeAttached()

    expect(await spinner.boundingBox()).toEqual(before)
  })

  test('should not raise an unhandled rejection when the animation chunk fails to load', async ({ page }) => {
    const pageErrors: string[] = []
    const consoleErrors: string[] = []
    page.on('pageerror', error => pageErrors.push(error.message))
    page.on('console', message => message.type() === 'error' && consoleErrors.push(message.text()))
    await page.addInitScript(() => {
      ;(window as any).unhandled = []
      window.addEventListener('unhandledrejection', event => (window as any).unhandled.push(String(event.reason)))
    })

    let blocked = 0
    await page.route('**/*.js', async route => {
      const response = await route.fetch()
      const body = await response.text()
      const isAnimationModule =
        route.request().url().includes('spinner.animation') || body.includes('loadAnimation({container')
      if (isAnimationModule) {
        blocked++
        return route.abort()
      }
      return route.fulfill({ response })
    })

    await page.mount(`<div id="host"></div>`)
    await page.waitForFunction(() => (window as any).dsAppReady)
    await page.evaluate(() => {
      ;(window as any).DesignSystem.config.animated = true
      document.querySelector('#host')!.innerHTML = '<ds-spinner></ds-spinner>'
    })
    await expect(page.locator('ds-spinner #inner')).toBeAttached()
    await expect.poll(() => blocked).toBeGreaterThan(0)
    await expect.poll(() => consoleErrors.some(text => text.includes('[ds-spinner] Failed to load'))).toBe(true)

    expect(await page.evaluate(() => (window as any).unhandled)).toEqual([])
    expect(pageErrors).toEqual([])
  })

  test('should pause the lottie animation while scrolled out of view', async ({ page }) => {
    await page.mount(`<div id="host"></div>`)
    await page.waitForFunction(() => (window as any).dsAppReady)
    await page.evaluate(() => {
      ;(window as any).DesignSystem.config.animated = true
      document.querySelector('#host')!.innerHTML = '<ds-spinner></ds-spinner><div style="height: 4000px"></div>'
    })
    const svg = page.locator('ds-spinner #inner svg')
    await expect(svg).toBeAttached()

    const frame = () => svg.evaluate(el => el.innerHTML)
    const changesWithin300ms = async () => {
      const before = await frame()
      // eslint-disable-next-line playwright/no-wait-for-timeout -- proving the animation is frozen needs elapsed time
      await page.waitForTimeout(300)
      return before !== (await frame())
    }

    await expect.poll(changesWithin300ms).toBe(true)

    await page.evaluate(() => window.scrollTo(0, 3000))
    await expect.poll(changesWithin300ms).toBe(false)

    await page.evaluate(() => window.scrollTo(0, 0))
    await expect.poll(changesWithin300ms).toBe(true)
  })

  test('should stop the lottie animation loop when removed', async ({ page }) => {
    await page.mount(`<div id="host"></div>`)

    // the test setup disables animations globally
    await page.waitForFunction(() => (window as any).dsAppReady)
    await page.evaluate(() => {
      ;(window as any).DesignSystem.config.animated = true
      document.querySelector('#host')!.innerHTML = '<ds-spinner></ds-spinner>'
    })
    await expect(page.locator('ds-spinner #inner svg')).toBeAttached()

    const rafCallsAfterRemoval = await page.evaluate(async () => {
      document.querySelector('ds-spinner')!.remove()
      // let a frame already queued before removal run out
      await new Promise(resolve => setTimeout(resolve, 100))

      let calls = 0
      const original = window.requestAnimationFrame
      window.requestAnimationFrame = callback => {
        calls++
        return original.call(window, callback)
      }
      await new Promise(resolve => setTimeout(resolve, 300))
      window.requestAnimationFrame = original
      return calls
    })

    expect(rafCallsAfterRemoval).toBe(0)
  })

  test('should redraw the logo animation in the new color when inverted changes', async ({ page }) => {
    await page.mount(`<div id="host"></div>`)
    await page.waitForFunction(() => (window as any).dsAppReady)
    await page.evaluate(() => {
      ;(window as any).DesignSystem.config.animated = true
      document.querySelector('#host')!.innerHTML = '<ds-spinner></ds-spinner>'
    })
    const fill = page.locator('ds-spinner #inner svg path[fill]').first()
    await expect(fill).toHaveAttribute('fill', 'rgb(0,13,109)')

    await page.locator('ds-spinner').evaluate((el: HTMLDsSpinnerElement) => (el.inverted = true))

    await expect(fill).toHaveAttribute('fill', 'rgb(255,255,255)')
  })

  test('should draw the logo in the inverted color inside a dark surface, unless --spinner-logo-color is set', async ({
    page,
  }) => {
    await page.mount(`<div id="host" style="--ds-surface: inverted"></div>`)
    await page.waitForFunction(() => (window as any).dsAppReady)
    await page.evaluate(() => {
      ;(window as any).DesignSystem.config.animated = true
      document.querySelector('#host')!.innerHTML =
        '<ds-spinner id="auto"></ds-spinner><ds-spinner id="own" style="--spinner-logo-color: #ff0000"></ds-spinner>'
    })

    await expect(page.locator('#auto #inner svg path[fill]').first()).toHaveAttribute('fill', 'rgb(255,255,255)')
    await expect(page.locator('#own #inner svg path[fill]').first()).toHaveAttribute('fill', 'rgb(255,0,0)')
  })

  test('should not draw a deactivated spinner when the global config turns animation back on', async ({ page }) => {
    await page.mount(`<div id="host"></div>`)
    await page.waitForFunction(() => (window as any).dsAppReady)
    await page.evaluate(() => {
      document.querySelector('#host')!.innerHTML = '<ds-spinner deactivated></ds-spinner>'
    })
    await expect(page.locator('ds-spinner')).toHaveClass(/\bhydrated\b/)

    await page.evaluate(() => ((window as any).DesignSystem.config.animated = true))
    await expect(page.locator('ds-spinner')).toHaveClass(/\bis-animated\b/)
    await page.waitForChanges()

    await expect(page.locator('ds-spinner #inner svg')).not.toBeAttached()
  })

  test('should restart the logo animation when the global config turns animation back on', async ({ page }) => {
    await page.mount(`<div id="host"></div>`)
    await page.waitForFunction(() => (window as any).dsAppReady)
    await page.evaluate(() => {
      ;(window as any).DesignSystem.config.animated = true
      document.querySelector('#host')!.innerHTML = '<ds-spinner></ds-spinner>'
    })
    const svg = page.locator('ds-spinner #inner svg')
    await expect(svg).toBeAttached()

    await page.evaluate(() => ((window as any).DesignSystem.config.animated = false))
    await expect(svg).not.toBeAttached()

    await page.evaluate(() => ((window as any).DesignSystem.config.animated = true))
    await expect(svg).toBeAttached()
  })

  test('should animate the logo through lottie only, without a CSS rotation', async ({ page }) => {
    await mountAnimated(page, '<div style="--ds-spinner-logo-enabled: 1"><ds-spinner></ds-spinner></div>')
    const inner = page.locator('ds-spinner #inner')
    await expect(page.locator('ds-spinner #inner svg')).toBeAttached()
    await expect(inner).toHaveCSS('animation-name', 'none')
    expect(await inner.evaluate(el => el.getAnimations().length)).toBe(0)
  })

  const CIRCLE_DURATION_CASES = [
    { reducedMotion: 'no-preference', duration: '1.6s' },
    { reducedMotion: 'reduce', duration: '6.4s' },
  ] as const

  CIRCLE_DURATION_CASES.forEach(({ reducedMotion, duration }) => {
    test(`should use a ${duration} circle animation with reducedMotion ${reducedMotion}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion })
      await page.mount(`<div id="host"></div>`)
      await page.waitForFunction(() => (window as any).dsAppReady)
      await page.evaluate(() => {
        ;(window as any).DesignSystem.config.animated = true
        document.querySelector('#host')!.innerHTML = '<ds-spinner variation="circle"></ds-spinner>'
      })

      const inner = page.locator('ds-spinner #inner')
      await expect(inner).toBeAttached()
      await expect(inner).toHaveCSS('animation-duration', duration)
    })
  })

  test('should honor --spinner-animation-duration and --spinner-animation-easing', async ({ page }) => {
    await page.mount(`<div id="host"></div>`)
    await page.waitForFunction(() => (window as any).dsAppReady)
    await page.evaluate(() => {
      ;(window as any).DesignSystem.config.animated = true
      document.querySelector('#host')!.innerHTML =
        '<ds-spinner variation="circle" style="--spinner-animation-duration: 3s; --spinner-animation-easing: ease-in"></ds-spinner>'
    })

    const inner = page.locator('ds-spinner #inner')
    await expect(inner).toHaveCSS('animation-duration', '3s')
    await expect(inner).toHaveCSS('animation-timing-function', 'ease-in')
  })

  const mountWithFlag = async (page: any, style: string, attr: string) => {
    await page.mount(`<div id="host"></div>`)
    await page.waitForFunction(() => (window as any).dsAppReady)
    await page.evaluate(
      ({ style, attr }: { style: string; attr: string }) => {
        ;(window as any).DesignSystem.config.animated = true
        document.querySelector('#host')!.innerHTML = `<div style="${style}"><ds-spinner ${attr}></ds-spinner></div>`
      },
      { style, attr },
    )
    await expect(page.locator('ds-spinner #inner')).toBeAttached()
  }

  const LOGO_CASES = [
    { name: 'flag 1', style: '--ds-spinner-logo-enabled: 1', attr: '' },
    { name: 'no flag', style: '', attr: '' },
    { name: 'an unresolvable flag value', style: '--ds-spinner-logo-enabled: abc', attr: '' },
  ]

  LOGO_CASES.forEach(({ name, style, attr }) => {
    test(`should render the logo animation with ${name}`, async ({ page }) => {
      await mountWithFlag(page, style, attr)

      await expect(page.locator('ds-spinner')).not.toHaveClass(/is-circle/)
      await expect(page.locator('ds-spinner #inner svg')).toHaveCount(1)
    })
  })

  const CIRCLE_CASES = [
    { name: 'flag 0', style: '--ds-spinner-logo-enabled: 0', attr: '' },
    { name: 'flag 0 and explicit variation logo', style: '--ds-spinner-logo-enabled: 0', attr: 'variation="logo"' },
    { name: 'flag 0 and variation circle', style: '--ds-spinner-logo-enabled: 0', attr: 'variation="circle"' },
    { name: 'flag 1 and variation circle', style: '--ds-spinner-logo-enabled: 1', attr: 'variation="circle"' },
  ]

  CIRCLE_CASES.forEach(({ name, style, attr }) => {
    test(`should render the circle with ${name}`, async ({ page }) => {
      await mountWithFlag(page, style, attr)

      await expect(page.locator('ds-spinner')).toHaveClass(/is-circle/)
      // positive circle signal: the css ring animation runs instead of lottie
      await expect(page.locator('ds-spinner #inner')).toHaveCSS('animation-duration', '1.6s')
      await expect(page.locator('ds-spinner #inner svg')).toHaveCount(1)
      await expect(page.locator('ds-spinner #inner svg .progress')).toHaveCSS('stroke-linecap', 'round')
    })
  })

  test('should fall back to the circle when the flag is set after mount (late brand CSS)', async ({ page }) => {
    await page.mount(`<div id="host"></div>`)
    await page.waitForFunction(() => (window as any).dsAppReady)
    await page.evaluate(() => {
      ;(window as any).DesignSystem.config.animated = true
      document.querySelector('#host')!.innerHTML = '<div id="brand"><ds-spinner></ds-spinner></div>'
    })
    await expect(page.locator('ds-spinner #inner svg')).toHaveCount(1)

    await page.evaluate(() => {
      document.querySelector<HTMLElement>('#brand')!.style.setProperty('--ds-spinner-logo-enabled', '0')
      const el = document.querySelector('ds-spinner')!
      el.deactivated = true
      el.deactivated = false
    })

    await expect(page.locator('ds-spinner')).toHaveClass(/is-circle/)
    await expect(page.locator('ds-spinner #inner svg .progress')).toHaveCount(1)
  })

  test('should render the circle as an aria-hidden ring with the exact circle size', async ({ page }) => {
    await mountWithFlag(page, '', 'variation="circle"')

    const svg = page.locator('ds-spinner #inner svg')
    await expect(svg).toHaveAttribute('aria-hidden', 'true')
    await expect(svg.locator('.track')).toHaveCount(1)
    // offset size: unaffected by the rotation animation
    const size = await page
      .locator('ds-spinner #inner')
      .evaluate((el: HTMLElement) => [el.offsetWidth, el.offsetHeight])
    expect(size).toEqual([24, 24])
  })

  test('should keep the circle visible in forced colors', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await mountWithFlag(page, '', 'variation="circle"')

    // system color values differ per engine/theme, so resolve them through a probe element
    const sys = await page.evaluate(() =>
      ['GrayText', 'CanvasText'].map(c => {
        const el = document.createElement('i')
        el.style.color = c
        document.body.append(el)
        const v = getComputedStyle(el).color
        el.remove()
        return v
      }),
    )
    await expect(page.locator('ds-spinner #inner .track')).toHaveCSS('stroke', sys[0])
    await expect(page.locator('ds-spinner #inner .progress')).toHaveCSS('stroke', sys[1])
  })

  ;[
    { name: 'default', attr: '' },
    { name: 'inverted', attr: 'inverted' },
  ].forEach(({ name, attr }) => {
    test(`should draw the logo in a system color in forced colors (${name})`, async ({ page }) => {
      await page.emulateMedia({ forcedColors: 'active' })
      await mountWithFlag(page, '', `variation="logo" ${attr}`)

      const canvasText = await page.evaluate(() => {
        const el = document.createElement('i')
        el.style.color = 'CanvasText'
        document.body.append(el)
        const v = getComputedStyle(el).color
        el.remove()
        return v
      })
      const path = page.locator('ds-spinner #inner svg path[fill]:not([fill="none"])').first()
      await expect(path).toBeAttached()
      await expect(path).toHaveCSS('fill', canvasText)
    })
  })

  const LABEL_ALIGN_CASES = [
    { position: 'right', textAlign: 'left' },
    { position: 'bottom', textAlign: 'center' },
  ]

  LABEL_ALIGN_CASES.forEach(({ position, textAlign }) => {
    test(`should align the label text ${textAlign} for label-position ${position}`, async ({ page }) => {
      await page.mount(
        `<ds-spinner label="A rather long label that wraps over several lines" label-position="${position}" style="width: 200px"></ds-spinner>`,
      )
      await expect(page.locator('ds-spinner .label')).toHaveCSS('text-align', textAlign)
    })
  })
})

test.describe('inverted surface', () => {
  const PROPS = [
    '--_spinner-circle-progress-color',
    '--_spinner-circle-background-color',
    '--_spinner-label-color-text',
    '--_spinner-logo-color',
  ]
  const CASES: [string, string, string][] = [
    [
      'circle',
      `<ds-spinner id="auto" variation="circle"></ds-spinner>`,
      `<ds-spinner id="ref" variation="circle" inverted></ds-spinner>`,
    ],
    ['logo', `<ds-spinner id="auto"></ds-spinner>`, `<ds-spinner id="ref" inverted></ds-spinner>`],
  ]

  for (const [name, auto, ref] of CASES) {
    test(`should look as inverted inside a dark surface: ${name}`, async ({ page }) => {
      await page.mount(
        `<div style="--ds-surface: inverted">${auto}</div>${ref}<div id="plain-box">${auto.replace('id="auto"', 'id="plain"')}</div>`,
      )

      await expectSameComputedStyle(page.locator('#auto'), page.locator('#ref'), PROPS)
      await expectDifferentComputedStyle(page.locator('#plain'), page.locator('#ref'), PROPS)
    })
  }
})

test('should keep an explicit --spinner-logo-color inside a dark surface', async ({ page }) => {
  await page.mount(
    `<div style="--ds-surface: inverted"><ds-spinner id="auto" style="--spinner-logo-color: rgb(255, 0, 0)"></ds-spinner></div>`,
  )

  await expect
    .poll(() =>
      page.locator('#auto').evaluate(n => getComputedStyle(n).getPropertyValue('--_spinner-logo-color').trim()),
    )
    .toBe('rgb(255, 0, 0)')
})
