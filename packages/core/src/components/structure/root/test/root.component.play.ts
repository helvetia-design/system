import { type DsPage, DsRoot, expect, test } from '@helvetia-design/playwright'
import { i18nDsAppFooter } from '../../app-footer/app-footer.i18n'
import { i18nDsCarousel } from '../../carousel/carousel/carousel.i18n'

test.describe('props', () => {
  test('applies brand, region, language, allowedLanguages and fallbackLanguage to the global config', async ({
    page,
  }) => {
    await page.mount(`
      <ds-root
        data-testid="target-root"
        brand="baloise"
        region="DE"
        language="fr"
        allowed-languages="fr,en"
        fallback-language="en"
      ></ds-root>
    `)

    const state = await page.evaluate(() => {
      const config = (window as any).DesignSystem.config
      return {
        brand: config.brand,
        region: config.region,
        language: config.language,
        allowedLanguages: config.allowedLanguages,
        fallbackLanguage: config.fallbackLanguage,
      }
    })

    expect(state).toEqual({
      brand: 'baloise',
      region: 'DE',
      language: 'fr',
      allowedLanguages: ['fr', 'en'],
      fallbackLanguage: 'en',
    })
  })

  test('falls back to fallbackLanguage when language is not part of allowedLanguages', async ({ page }) => {
    await page.mount(`
      <ds-root data-testid="target-root" language="it" allowed-languages="de,fr" fallback-language="fr"></ds-root>
    `)

    const language = await page.evaluate(() => (window as any).DesignSystem.config.language)

    expect(language).toBe('fr')
  })

  test('applies icons, legalLinks, legalText, and socialLinks to the global config', async ({ page }) => {
    await page.mount(`<ds-root data-testid="target-root"></ds-root>`)

    const icons = { custom: '<svg />' }
    const legalLinks = { CH: { de: [{ href: 'https://example.com', label: 'Legal' }] } }
    const legalText = { CH: { de: 'Copyright' } }
    const socialLinks = { CH: [{ href: 'https://example.com', label: 'X', icon: 'x', ariaLabel: 'X' }] }

    await page.evaluate(
      ({ icons, legalLinks, legalText, socialLinks }) => {
        const target = document.querySelector('[data-testid="target-root"]') as any
        target.icons = icons
        target.legalLinks = legalLinks
        target.legalText = legalText
        target.socialLinks = socialLinks
      },
      { icons, legalLinks, legalText, socialLinks },
    )

    const state = await page.evaluate(() => {
      const config = (window as any).DesignSystem.config
      return {
        icons: config.icons,
        legalLinks: config.legalLinks,
        legalText: config.legalText,
        socialLinks: config.socialLinks,
      }
    })

    expect(state.icons).toEqual(expect.objectContaining(icons))
    expect(state.legalLinks).toEqual(legalLinks)
    expect(state.legalText).toEqual(legalText)
    expect(state.socialLinks).toEqual(socialLinks)
  })
})

test.describe('precedence', () => {
  test('a config value set before mount (meta tag / initializeDesignSystem) is preserved when a nested ds-root has no matching prop', async ({
    page,
  }) => {
    // The outer app-shell <ds-root animated="false"> from page.mount() already ran its fallback
    // init by the time this resolves, so the global config exists with its defaults.
    await page.mount(`<div data-testid="target-root"></div>`)

    // Simulate the result of an app calling `initializeDesignSystem({ region: 'DE' })` (or
    // configuring it via the meta tag) before any other <ds-root> mounts.
    await page.evaluate(() => {
      ;(window as any).DesignSystem.config.region = 'DE'
    })

    expect(await page.evaluate(() => (window as any).DesignSystem.config.region)).toBe('DE')

    // A second, nested <ds-root> with no `region` attribute must not reset it back to the default.
    await page.evaluate(() => {
      const root = document.createElement('ds-root')
      root.setAttribute('data-testid', 'inner-root')
      document.querySelector('[data-testid="target-root"]')!.appendChild(root)
    })

    expect(await page.evaluate(() => (window as any).DesignSystem.config.region)).toBe('DE')

    // An explicit `region` on the nested root still overrides, same as any other prop change.
    await page.evaluate(() => {
      const inner = document.querySelector('[data-testid="inner-root"]') as any
      inner.region = 'IT'
    })

    expect(await page.evaluate(() => (window as any).DesignSystem.config.region)).toBe('IT')
  })

  test('a legalLinks value set before mount is preserved and merged, not replaced, by a nested ds-root', async ({
    page,
  }) => {
    await page.mount(`<div data-testid="target-root"></div>`)

    await page.evaluate(() => {
      ;(window as any).DesignSystem.config.legalLinks = {
        CH: { de: [{ href: 'https://ch.example.com', label: 'CH' }] },
      }
    })

    await page.evaluate(() => {
      const root = document.createElement('ds-root')
      root.setAttribute('data-testid', 'inner-root')
      document.querySelector('[data-testid="target-root"]')!.appendChild(root)
    })

    // Not clobbered by the nested root mounting with no legalLinks prop.
    expect(await page.evaluate(() => (window as any).DesignSystem.config.legalLinks)).toEqual({
      CH: { de: [{ href: 'https://ch.example.com', label: 'CH' }] },
    })

    // Setting legalLinks for a different region merges in, rather than replacing CH's entry.
    await page.evaluate(() => {
      const inner = document.querySelector('[data-testid="inner-root"]') as any
      inner.legalLinks = { DE: { de: [{ href: 'https://de.example.com', label: 'DE' }] } }
    })

    expect(await page.evaluate(() => (window as any).DesignSystem.config.legalLinks)).toEqual({
      CH: { de: [{ href: 'https://ch.example.com', label: 'CH' }] },
      DE: { de: [{ href: 'https://de.example.com', label: 'DE' }] },
    })
  })
})

test.describe('runtime prop changes', () => {
  test('propagates a language change made after mount to the global config and emits dsLanguageChange', async ({
    page,
  }) => {
    await page.mount(`
      <ds-root data-testid="target-root" language="de" allowed-languages="de,fr"></ds-root>
    `)

    const root = new DsRoot(page.locator('[data-testid="target-root"]'))
    const languageSpy = await root.el.spyOnEvent('dsLanguageChange')

    await page.evaluate(() => {
      const target = document.querySelector('[data-testid="target-root"]') as any
      target.language = 'fr'
    })

    const language = await page.evaluate(() => (window as any).DesignSystem.config.language)

    expect(language).toBe('fr')
    await expect(languageSpy).toHaveReceivedEventTimes(1)
    await expect(languageSpy).toHaveReceivedEventDetail('fr')
  })

  test('propagates a brand change made after mount to the global config', async ({ page }) => {
    await page.mount(`<ds-root data-testid="target-root" brand="helvetia"></ds-root>`)

    await page.evaluate(() => {
      const target = document.querySelector('[data-testid="target-root"]') as any
      target.brand = 'baloise'
    })

    const brand = await page.evaluate(() => (window as any).DesignSystem.config.brand)

    expect(brand).toBe('baloise')
  })
})

test.describe('configChanged', () => {
  test('emits a change event only for fields that actually changed', async ({ page }) => {
    await page.mount(`<ds-root data-testid="target-root"></ds-root>`)

    const root = new DsRoot(page.locator('[data-testid="target-root"]'))

    const animatedSpy = await root.el.spyOnEvent('dsAnimatedChange')
    const brandSpy = await root.el.spyOnEvent('dsBrandChange')
    const regionSpy = await root.el.spyOnEvent('dsRegionChange')
    const languageSpy = await root.el.spyOnEvent('dsLanguageChange')
    const allowedLanguagesSpy = await root.el.spyOnEvent('dsAllowedLanguagesChange')
    const fallbackLanguageSpy = await root.el.spyOnEvent('dsFallbackLanguageChange')

    await page.evaluate(async () => {
      const target = document.querySelector('[data-testid="target-root"]') as any
      await target.configChanged({
        animated: true,
        brand: 'baloise',
        region: 'DE',
        language: 'fr',
        allowedLanguages: ['fr'],
        fallbackLanguage: 'en',
      })
    })

    await expect(animatedSpy).toHaveReceivedEventTimes(1)
    await expect(brandSpy).toHaveReceivedEventTimes(1)
    await expect(regionSpy).toHaveReceivedEventTimes(1)
    await expect(languageSpy).toHaveReceivedEventTimes(1)
    await expect(allowedLanguagesSpy).toHaveReceivedEventTimes(1)
    await expect(fallbackLanguageSpy).toHaveReceivedEventTimes(1)

    await expect(brandSpy).toHaveReceivedEventDetail('baloise')
    await expect(regionSpy).toHaveReceivedEventDetail('DE')
    await expect(languageSpy).toHaveReceivedEventDetail('fr')
    await expect(allowedLanguagesSpy).toHaveReceivedEventDetail(['fr'])
    await expect(fallbackLanguageSpy).toHaveReceivedEventDetail('en')

    // Same values again: nothing changed, so no new events.
    await page.evaluate(async () => {
      const target = document.querySelector('[data-testid="target-root"]') as any
      await target.configChanged({
        animated: true,
        brand: 'baloise',
        region: 'DE',
        language: 'fr',
        allowedLanguages: ['fr'],
        fallbackLanguage: 'en',
      })
    })

    await expect(animatedSpy).toHaveReceivedEventTimes(1)
    await expect(brandSpy).toHaveReceivedEventTimes(1)
    await expect(regionSpy).toHaveReceivedEventTimes(1)
    await expect(languageSpy).toHaveReceivedEventTimes(1)
    await expect(allowedLanguagesSpy).toHaveReceivedEventTimes(1)
    await expect(fallbackLanguageSpy).toHaveReceivedEventTimes(1)

    // Only the brand changes: only dsBrandChange should fire again.
    await page.evaluate(async () => {
      const target = document.querySelector('[data-testid="target-root"]') as any
      await target.configChanged({
        animated: true,
        brand: 'helvetia',
        region: 'DE',
        language: 'fr',
        allowedLanguages: ['fr'],
        fallbackLanguage: 'en',
      })
    })

    await expect(brandSpy).toHaveReceivedEventTimes(2)
    await expect(brandSpy).toHaveReceivedEventDetail('helvetia')
    await expect(animatedSpy).toHaveReceivedEventTimes(1)
    await expect(regionSpy).toHaveReceivedEventTimes(1)
    await expect(languageSpy).toHaveReceivedEventTimes(1)
    await expect(allowedLanguagesSpy).toHaveReceivedEventTimes(1)
    await expect(fallbackLanguageSpy).toHaveReceivedEventTimes(1)
  })

  test('emits dsLegalLinksChange only when legalLinks actually changed (deep comparison)', async ({ page }) => {
    await page.mount(`<ds-root data-testid="target-root"></ds-root>`)

    const root = new DsRoot(page.locator('[data-testid="target-root"]'))
    const legalLinksSpy = await root.el.spyOnEvent('dsLegalLinksChange')

    const legalLinks = { CH: { de: [{ href: 'https://example.com', label: 'Legal' }] } }

    await page.evaluate(async legalLinks => {
      const target = document.querySelector('[data-testid="target-root"]') as any
      await target.configChanged({ legalLinks })
    }, legalLinks)

    await expect(legalLinksSpy).toHaveReceivedEventTimes(1)
    await expect(legalLinksSpy).toHaveReceivedEventDetail(legalLinks)

    // A new object with the same content: no re-render, deep-equal, so no new event.
    await page.evaluate(
      async legalLinks => {
        const target = document.querySelector('[data-testid="target-root"]') as any
        await target.configChanged({ legalLinks })
      },
      JSON.parse(JSON.stringify(legalLinks)),
    )

    await expect(legalLinksSpy).toHaveReceivedEventTimes(1)
  })
})

test.describe('unknown and mis-cased languages', () => {
  const COMPONENTS = `
    <ds-carousel controls="large"><ds-carousel-item name="a">A</ds-carousel-item><ds-carousel-item name="b">B</ds-carousel-item></ds-carousel>
    <ds-app-footer></ds-app-footer>
  `

  const collectErrors = (page: DsPage) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(`${error.name}: ${error.message}`))
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text())
    })
    return errors
  }

  test('renders carousel and app-footer when an unknown language is allowed and selected', async ({ page }) => {
    const errors = collectErrors(page)

    await page.mount(`<ds-root allowed-languages="de,fr,rm" language="rm"></ds-root>${COMPONENTS}`)

    await expect(page.locator('ds-carousel .carousel-track')).toBeVisible()
    await expect(page.locator('ds-app-footer footer')).toBeVisible()
    expect(errors.filter(error => error.includes('TypeError'))).toEqual([])
  })

  test('drops unknown languages from allowedLanguages and falls back to a known language', async ({ page }) => {
    await page.mount(`<ds-root allowed-languages="de,fr,rm" language="rm" fallback-language="de"></ds-root>`)

    const state = await page.evaluate(() => {
      const config = (window as any).DesignSystem.config
      return { language: config.language, allowedLanguages: config.allowedLanguages }
    })

    expect(state).toEqual({ language: 'de', allowedLanguages: ['de', 'fr'] })
  })

  for (const [input, expected] of [
    ['IT', 'it'],
    ['FR', 'fr'],
  ]) {
    test(`lowercases the mis-cased language ${input}`, async ({ page }) => {
      const errors = collectErrors(page)

      await page.mount(`<ds-root language="${input}"></ds-root>${COMPONENTS}`)

      const language = await page.evaluate(() => (window as any).DesignSystem.config.language)
      expect(language).toBe(expected)
      await expect(page.locator('ds-app-footer footer')).toBeVisible()
      expect(errors.filter(error => error.includes('TypeError'))).toEqual([])
    })
  }

  test('warns about an unknown language', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', message => {
      if (message.type() === 'warning') warnings.push(message.text())
    })

    await page.mount(`<ds-root language="xx"></ds-root>`)

    await expect.poll(() => warnings.some(text => text.includes('[ds-root]') && text.includes('"xx"'))).toBe(true)
  })

  test('falls back to English labels when a component receives an unknown language', async ({ page }) => {
    const errors = collectErrors(page)
    await page.mount(COMPONENTS)

    await page.evaluate(async () => {
      const state = { ...(window as any).DesignSystem.config._config, language: 'rm' }
      await document.querySelector<HTMLDsAppFooterElement>('ds-app-footer')!.configChanged(state)
      await document.querySelector<HTMLDsCarouselElement>('ds-carousel')!.configChanged(state)
    })

    await expect(page.locator('ds-app-footer .language-picker')).toHaveAttribute(
      'aria-label',
      i18nDsAppFooter.en.languageSelector,
    )
    await expect(page.locator('ds-carousel .scroll-btn--next')).toHaveAttribute(
      'aria-label',
      i18nDsCarousel.en.scrollRight,
    )
    expect(errors.filter(error => error.includes('TypeError'))).toEqual([])
  })

  test('keeps the default allowed languages when none of them is known', async ({ page }) => {
    await page.mount(`<ds-root allowed-languages="xx,yy"></ds-root>`)

    const allowed = await page.evaluate(() => (window as any).DesignSystem.config.allowedLanguages)

    expect(allowed).toEqual(['de', 'fr', 'it', 'en'])
  })

  test('keeps the default fallback language when the given one is unknown', async ({ page }) => {
    await page.mount(`<ds-root fallback-language="xx"></ds-root>`)

    const fallback = await page.evaluate(() => (window as any).DesignSystem.config.fallbackLanguage)

    expect(fallback).toBe('de')
  })

  test('trims and lowercases the entries of allowedLanguages', async ({ page }) => {
    await page.mount(`<ds-root allowed-languages="de, FR"></ds-root>`)

    const allowed = await page.evaluate(() => (window as any).DesignSystem.config.allowedLanguages)

    expect(allowed).toEqual(['de', 'fr'])
  })
})

test.describe('grid overlay', () => {
  const OVERLAY_CLASS = /\bds-root--grid-overlay\b/
  const appRoot = (page: DsPage) => page.locator('body > ds-root')

  test('renders with defaults — no overlay class', async ({ page }) => {
    await page.mount(`<div>content</div>`)

    await expect(appRoot(page)).toHaveAttribute('ready')
    await expect(appRoot(page)).not.toHaveClass(OVERLAY_CLASS)
    const before = await page.evaluate(
      () => getComputedStyle(document.querySelector('body > ds-root')!, '::before').content,
    )
    expect(before).toBe('none')
  })

  test('?ds-grid in the URL turns the overlay on and persists it to sessionStorage', async ({ page }) => {
    await page.mount(`<div>content</div>`)
    await page.goto(page.url().replace('#', '?ds-grid#'))

    await expect(appRoot(page)).toHaveAttribute('ready')
    await expect(appRoot(page)).toHaveClass(OVERLAY_CLASS)
    expect(await page.evaluate(() => sessionStorage.getItem('ds-grid-overlay'))).toBe('true')
  })

  test('Ctrl+Alt+G toggles the overlay on and off, and a held (repeated) chord does not flicker it', async ({
    page,
  }) => {
    await page.mount(`<div>content</div>`)
    await expect(appRoot(page)).toHaveAttribute('ready')

    await page.keyboard.press('Control+Alt+G')
    await expect(appRoot(page)).toHaveClass(OVERLAY_CLASS)

    // a repeated keydown (held chord) must be ignored
    await page.evaluate(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { ctrlKey: true, altKey: true, code: 'KeyG', repeat: true }))
    })
    await expect(appRoot(page)).toHaveClass(OVERLAY_CLASS)

    await page.keyboard.press('Control+Alt+G')
    await expect(appRoot(page)).not.toHaveClass(OVERLAY_CLASS)
  })

  test('Meta+Alt+G (mac chord) also toggles', async ({ page }) => {
    await page.mount(`<div>content</div>`)
    await expect(appRoot(page)).toHaveAttribute('ready')

    await page.keyboard.press('Meta+Alt+G')

    await expect(appRoot(page)).toHaveClass(OVERLAY_CLASS)
  })

  test('Alt+G without Ctrl/Meta does nothing', async ({ page }) => {
    await page.mount(`<div>content</div>`)
    await expect(appRoot(page)).toHaveAttribute('ready')

    await page.keyboard.press('Alt+G')

    await expect(appRoot(page)).not.toHaveClass(OVERLAY_CLASS)
  })

  test('reload with sessionStorage set keeps the overlay on', async ({ page }) => {
    await page.mount(`<div>content</div>`)
    await expect(appRoot(page)).toHaveAttribute('ready')

    await page.evaluate(() => sessionStorage.setItem('ds-grid-overlay', 'true'))
    await page.reload({ waitUntil: 'domcontentloaded' })

    await expect(appRoot(page)).toHaveAttribute('ready')
    await expect(appRoot(page)).toHaveClass(OVERLAY_CLASS)
  })

  for (const field of [
    { name: 'input', markup: `<input id="field" type="text" />`, editable: false },
    { name: 'textarea', markup: `<textarea id="field"></textarea>`, editable: false },
    { name: 'contenteditable', markup: `<div id="field" contenteditable="true"></div>`, editable: true },
  ]) {
    test(`the chord inside a focused ${field.name} never toggles the overlay and typing still works`, async ({
      page,
    }) => {
      await page.mount(field.markup)
      await expect(appRoot(page)).toHaveAttribute('ready')

      await page.locator('#field').focus()
      await page.keyboard.press('Control+Alt+G')
      await expect(appRoot(page)).not.toHaveClass(OVERLAY_CLASS)

      await page.keyboard.type('a')
      // value for input/textarea, textContent for contenteditable — read uniformly
      await expect
        .poll(() =>
          page
            .locator('#field')
            .evaluate(el => ('value' in el ? (el as HTMLInputElement).value : el.textContent) ?? ''),
        )
        .toContain('a')
    })
  }

  test('the chord inside a focused shadow-DOM field (ds-input) never toggles the overlay', async ({ page }) => {
    await page.mount(`<ds-input label="Label"></ds-input>`)
    await expect(appRoot(page)).toHaveAttribute('ready')

    await page.locator('ds-input input').focus()
    await page.keyboard.press('Control+Alt+G')
    await expect(appRoot(page)).not.toHaveClass(OVERLAY_CLASS)

    await page.keyboard.type('a')
    await expect(page.locator('ds-input input')).toHaveValue(/a/)
  })

  test('AltGr+G (AltGraph modifier) never toggles the overlay', async ({ page }) => {
    await page.mount(`<div>content</div>`)
    await expect(appRoot(page)).toHaveAttribute('ready')

    await page.evaluate(() => {
      window.dispatchEvent(
        new KeyboardEvent('keydown', { ctrlKey: true, altKey: true, code: 'KeyG', modifierAltGraph: true }),
      )
    })

    await expect(appRoot(page)).not.toHaveClass(OVERLAY_CLASS)
  })

  test('the chord writes sessionStorage so the state survives a reload, on and off', async ({ page }) => {
    await page.mount(`<div>content</div>`)
    await expect(appRoot(page)).toHaveAttribute('ready')

    await page.keyboard.press('Control+Alt+G')
    await expect(appRoot(page)).toHaveClass(OVERLAY_CLASS)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(appRoot(page)).toHaveAttribute('ready')
    await expect(appRoot(page)).toHaveClass(OVERLAY_CLASS)

    await page.keyboard.press('Control+Alt+G')
    await expect(appRoot(page)).not.toHaveClass(OVERLAY_CLASS)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(appRoot(page)).toHaveAttribute('ready')
    await expect(appRoot(page)).not.toHaveClass(OVERLAY_CLASS)
  })

  test('a nested ds-root never draws the overlay or reacts to the chord', async ({ page }) => {
    await page.mount(`<ds-root id="inner"><div>content</div></ds-root>`)
    await expect(appRoot(page)).toHaveAttribute('ready')

    await page.keyboard.press('Control+Alt+G')

    await expect(appRoot(page)).toHaveClass(OVERLAY_CLASS)
    await expect(page.locator('#inner')).not.toHaveClass(OVERLAY_CLASS)
  })

  test('removing the root detaches the chord listener', async ({ page }) => {
    await page.mount(`<div>content</div>`)
    await expect(appRoot(page)).toHaveAttribute('ready')

    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    await page.evaluate(() => document.querySelector('body > ds-root')!.remove())
    await page.keyboard.press('Control+Alt+G')

    expect(await page.evaluate(() => sessionStorage.getItem('ds-grid-overlay'))).toBeNull()
    expect(errors).toEqual([])
  })

  test('the active overlay never intercepts clicks', async ({ page }) => {
    // the button sits inside the default container's first column, under the tinted stripes
    await page.mount(
      `<div class="ds-container"><div class="ds-grid"><div class="ds-col is-12"><button id="target">Click me</button></div></div></div>`,
    )
    await expect(appRoot(page)).toHaveAttribute('ready')

    await page.keyboard.press('Control+Alt+G')
    await expect(appRoot(page)).toHaveClass(OVERLAY_CLASS)

    // precondition: the hit test at the button's center resolves to the button, not the overlay
    const hit = await page.evaluate(() => {
      const rect = document.querySelector('#target')!.getBoundingClientRect()
      return document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)?.id
    })
    expect(hit).toBe('target')

    await page.evaluate(() => {
      document
        .querySelector('#target')!
        .addEventListener('click', () => ((window as any).__clicks = ((window as any).__clicks ?? 0) + 1))
    })
    await page.locator('#target').click()
    expect(await page.evaluate(() => (window as any).__clicks)).toBe(1)
  })

  test('a tap passes through the active overlay', { tag: '@touch' }, async ({ page }) => {
    await page.mount(
      `<div class="ds-container"><div class="ds-grid"><div class="ds-col is-12"><button id="target">Tap me</button></div></div></div>`,
    )
    // no keyboard on touch — enable via the URL parameter
    await page.goto(page.url().replace('#', '?ds-grid#'))
    await expect(appRoot(page)).toHaveAttribute('ready')
    await expect(appRoot(page)).toHaveClass(OVERLAY_CLASS)

    await page.evaluate(() => {
      document
        .querySelector('#target')!
        .addEventListener('click', () => ((window as any).__clicks = ((window as any).__clicks ?? 0) + 1))
    })
    await page.locator('#target').tap()
    expect(await page.evaluate(() => (window as any).__clicks)).toBe(1)
  })

  for (const viewport of [
    { name: 'md+', width: 1280 },
    { name: 'sm', width: 500 },
  ]) {
    test(`overlay column edges align with the real grid columns on a scrollable page @ ${viewport.name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: viewport.width, height: 720 })
      const cols = Array.from({ length: 12 }, (_, i) => `<div class="ds-col is-1" id="col-${i + 1}"></div>`).join('')
      await page.mount(`
        <div class="ds-container"><div class="ds-grid" id="grid">${cols}</div></div>
        <div style="height: 3000px"></div>
      `)
      await expect(appRoot(page)).toHaveAttribute('ready')
      await page.keyboard.press('Control+Alt+G')
      await expect(appRoot(page)).toHaveClass(OVERLAY_CLASS)

      const m = await page.evaluate(() => {
        const root = document.querySelector('body > ds-root')!
        const gap = 16 // mirrors --_grid-overlay-gap: 1rem and the ds-col 1rem padding
        const overlayWidth = parseFloat(getComputedStyle(root, '::before').width)
        // the fixed overlay is centered in its containing block, which excludes the scrollbar
        const center = document.documentElement.clientWidth / 2
        const col1 = document.querySelector('#col-1')!.getBoundingClientRect()
        const col12 = document.querySelector('#col-12')!.getBoundingClientRect()
        return {
          overlayLeft: center - overlayWidth / 2,
          overlayRight: center + overlayWidth / 2,
          // content edges of the first and last column (ds-col has 1rem padding each side)
          col1ContentLeft: col1.left + gap,
          col12ContentRight: col12.right - gap,
          gap,
        }
      })

      // shortcut: headless Chromium runs with --hide-scrollbars, so clientWidth === innerWidth
      // here and a `100vw` regression is indistinguishable from `100%`; upgrade if the
      // Playwright config ever shows classic scrollbars. CI screenshots are the backstop.
      // the first tinted stripe starts at column 1's content edge, the last ends at column 12's
      expect(Math.abs(m.overlayLeft + m.gap - m.col1ContentLeft)).toBeLessThan(1)
      expect(Math.abs(m.overlayRight - m.gap - m.col12ContentRight)).toBeLessThan(1)
    })
  }

  test('badge shows the breakpoint name and viewport width and updates on resize', async ({ page }) => {
    await page.mount(`<div>content</div>`)
    await expect(appRoot(page)).toHaveAttribute('ready')
    await page.keyboard.press('Control+Alt+G')
    await expect(appRoot(page)).toHaveClass(OVERLAY_CLASS)

    const badge = () =>
      page.evaluate(() => {
        const style = getComputedStyle(document.querySelector('body > ds-root')!, '::after')
        return { content: style.content, counterReset: style.counterReset, width: window.innerWidth }
      })

    // includes the 1599/1600 xl boundary and an sm width; the counter assertion matches
    // only the value, not the internal counter name
    for (const [width, bp] of [
      [500, 'sm'],
      [800, 'md'],
      [1200, 'lg'],
      [1599, 'lg'],
      [1600, 'xl'],
    ] as const) {
      await page.setViewportSize({ width, height: 720 })
      const state = await badge()
      expect(state.content).toContain(`"${bp}`)
      expect(state.counterReset).toMatch(new RegExp(`\\b${state.width}$`))
    }
  })

  test('a throwing sessionStorage leaves the root working with the overlay off', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'sessionStorage', {
        get() {
          throw new Error('storage blocked')
        },
      })
    })
    await page.mount(`<div>content</div>`)

    await expect(appRoot(page)).toHaveAttribute('ready')
    await expect(appRoot(page)).not.toHaveClass(OVERLAY_CLASS)

    // the write path must not throw either: the chord still toggles, just unpersisted
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    await page.keyboard.press('Control+Alt+G')
    await expect(appRoot(page)).toHaveClass(OVERLAY_CLASS)
    expect(errors).toEqual([])
  })
})

test.describe('focus handling', () => {
  test('setFocus marks the given elements as focused', async ({ page }) => {
    await page.mount(`<ds-root data-testid="target-root"><button id="target">Target</button></ds-root>`)
    await expect(page.locator('[data-testid="target-root"]')).toHaveAttribute('ready')

    await page.evaluate(async () => {
      const root = document.querySelector('[data-testid="target-root"]') as HTMLDsRootElement
      await root.setFocus([document.querySelector('#target') as HTMLElement])
    })

    await expect(page.locator('#target')).toHaveClass(/\bds-focused\b/)
  })

  test('removes ds-focused from the current element when the root is removed', async ({ page }) => {
    await page.mount(`<button id="target">Target</button>`)
    await expect(page.locator('body > ds-root')).toHaveAttribute('ready')

    await page.evaluate(async () => {
      const root = document.querySelector('body > ds-root') as HTMLDsRootElement
      const target = document.querySelector('#target') as HTMLElement
      document.body.prepend(target)
      await root.setFocus([target])
      root.remove()
    })

    await expect(page.locator('#target')).not.toHaveClass(/\bds-focused\b/)
  })

  test('stops focus handling when removed and resumes it when re-attached', async ({ page }) => {
    await page.mount(`<button id="target" class="ds-focusable">Target</button>`)
    const appRoot = page.locator('body > ds-root')
    await expect(appRoot).toHaveAttribute('ready')

    await page.evaluate(() => {
      const root = document.querySelector('body > ds-root')!
      document.body.prepend(document.querySelector('#target')!)
      ;(window as any).detachedRoot = root
      root.remove()
    })
    await page.keyboard.press('Tab')

    await expect(page.locator('#target')).toBeFocused()
    await expect(page.locator('#target')).not.toHaveClass(/\bds-focused\b/)

    await page.evaluate(() => document.body.append((window as any).detachedRoot))
    await page.evaluate(async () => {
      const root = (window as any).detachedRoot as HTMLDsRootElement
      await root.setFocus([document.querySelector('#target') as HTMLElement])
    })

    await expect(page.locator('#target')).toHaveClass(/\bds-focused\b/)
  })

  test('setFocus works before the idle callback has run', async ({ page }) => {
    await page.mount(`<button id="target">Target</button>`)
    await expect(page.locator('body > ds-root')).toHaveAttribute('ready')

    await page.evaluate(async () => {
      document.body.prepend(document.querySelector('#target')!)
      document.querySelector('body > ds-root')!.remove()
      ;(window as any).requestIdleCallback = () => 0
      const root = document.createElement('ds-root') as HTMLDsRootElement
      document.body.append(root)
      await root.componentOnReady()
      await root.setFocus([document.querySelector('#target') as HTMLElement])
    })

    await expect(page.locator('#target')).toHaveClass(/\bds-focused\b/)
  })

  test('does not start focus handling when removed before the idle callback runs', async ({ page }) => {
    await page.mount(`<button id="target" class="ds-focusable">Target</button>`)
    await expect(page.locator('body > ds-root')).toHaveAttribute('ready')

    await page.evaluate(async () => {
      document.body.prepend(document.querySelector('#target')!)
      document.querySelector('body > ds-root')!.remove()
      const pending: (() => void)[] = []
      ;(window as any).requestIdleCallback = (callback: () => void) => pending.push(callback)
      const root = document.createElement('ds-root') as HTMLDsRootElement
      document.body.append(root)
      await root.componentOnReady()
      root.remove()
      pending.forEach(callback => callback())
    })
    await page.keyboard.press('Tab')

    await expect(page.locator('#target')).toBeFocused()
    await expect(page.locator('#target')).not.toHaveClass(/\bds-focused\b/)
  })
})

test.describe('runtime animated and logger changes', () => {
  test('propagates an animated change made after mount to the global config', async ({ page }) => {
    await page.mount(`<div></div>`)
    await page.waitForFunction(() => (window as any).dsAppReady)
    const setAnimated = (animated: boolean) =>
      page.evaluate(animated => {
        ;(document.querySelector('body > ds-root') as HTMLDsRootElement).animated = animated
      }, animated)

    await setAnimated(true)
    expect(await page.evaluate(() => (window as any).DesignSystem.config.animated)).toBe(true)

    await setAnimated(false)
    expect(await page.evaluate(() => (window as any).DesignSystem.config.animated)).toBe(false)
  })

  test('propagates a logger change made after mount to the global config', async ({ page }) => {
    await page.mount(`<div></div>`)
    await page.waitForFunction(() => (window as any).dsAppReady)
    await page.evaluate(() => {
      ;(document.querySelector('body > ds-root') as HTMLDsRootElement).logger = 'button, input'
    })

    expect(await page.evaluate(() => (window as any).DesignSystem.config.logger.components)).toEqual([
      'button',
      'input',
    ])
  })

  test('turns logging off when the logger is cleared after mount', async ({ page }) => {
    await page.mount(`<div></div>`)
    await page.waitForFunction(() => (window as any).dsAppReady)
    await page.evaluate(() => {
      ;(document.querySelector('body > ds-root') as HTMLDsRootElement).logger = 'button'
    })
    expect(await page.evaluate(() => (window as any).DesignSystem.config.logger)).toEqual({
      components: ['button'],
      event: true,
      lifecycle: true,
      render: true,
      custom: true,
    })
    await page.evaluate(() => {
      ;(document.querySelector('body > ds-root') as HTMLDsRootElement).logger = ''
    })

    expect(await page.evaluate(() => (window as any).DesignSystem.config.logger)).toEqual({
      components: [],
      event: false,
      lifecycle: false,
      render: false,
      custom: false,
    })
  })
})

test.describe('focus-visible', () => {
  test('marks a focusable element as ds-focused when it is focused by the keyboard', async ({ page }) => {
    await page.mount(`<button id="target" class="ds-focusable">Target</button>`)
    await expect(page.locator('body > ds-root')).toHaveAttribute('ready')

    await page.keyboard.press('Tab')

    await expect(page.locator('#target')).toBeFocused()
    await expect(page.locator('#target')).toHaveClass(/\bds-focused\b/)
  })

  test('does not mark an element as ds-focused when it is focused by a mouse click', async ({ page }) => {
    await page.mount(`<button id="target" class="ds-focusable">Target</button>`)
    await expect(page.locator('body > ds-root')).toHaveAttribute('ready')

    await page.locator('#target').click()

    await expect(page.locator('#target')).toBeFocused()
    await expect(page.locator('#target')).not.toHaveClass(/\bds-focused\b/)
  })

  test('removes ds-focused when a key outside the focus keys is pressed', async ({ page }) => {
    await page.mount(`<button id="target" class="ds-focusable">Target</button>`)
    await expect(page.locator('body > ds-root')).toHaveAttribute('ready')
    await page.keyboard.press('Tab')
    await expect(page.locator('#target')).toHaveClass(/\bds-focused\b/)

    await page.keyboard.press('a')

    await expect(page.locator('#target')).not.toHaveClass(/\bds-focused\b/)
  })
})

test.describe('app lifecycle', () => {
  const RESIZE_DELTA_PX = 37

  const rootStyleProperty = (page: DsPage, name: string) =>
    page.evaluate(prop => document.documentElement.style.getPropertyValue(prop), name)

  const resizeViewport = async (page: DsPage) => {
    const height = (await page.evaluate(() => window.innerHeight)) + RESIZE_DELTA_PX
    await page.setViewportSize({ width: 800, height })
    return height
  }

  test('emits dsAppReady once and sets lcp-ready on the document', async ({ page }) => {
    await page.addInitScript(() => {
      ;(window as any).dsAppReadyCount = 0
      window.addEventListener('dsAppReady', () => (window as any).dsAppReadyCount++)
    })
    await page.mount(`<div></div>`)
    await page.waitForFunction(() => (window as any).dsAppReady)

    await expect(page.locator('html')).toHaveClass(/\blcp-ready\b/)
    await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 300)))
    expect(await page.evaluate(() => (window as any).dsAppReadyCount)).toBe(1)
  })

  test('updates the root and app height properties on viewport resize', async ({ page }) => {
    await page.mount(`<div></div>`)
    await page.waitForFunction(() => (window as any).dsAppReady)

    const height = await resizeViewport(page)

    await expect.poll(() => rootStyleProperty(page, '--ds-root-height')).toBe(`${height}px`)
    await expect.poll(() => rootStyleProperty(page, '--ds-app-height')).toBe(`${height}px`)
  })

  test('stops updating the height properties after the root is removed', async ({ page }) => {
    await page.mount(`<div></div>`)
    await page.waitForFunction(() => (window as any).dsAppReady)
    await expect.poll(() => rootStyleProperty(page, '--ds-root-height')).not.toBe('')
    await page.evaluate(() => {
      document.querySelector('body > ds-root')!.remove()
      document.documentElement.style.setProperty('--ds-root-height', 'sentinel')
    })

    const height = await resizeViewport(page)
    // The resize handler is debounced by 100ms; wait well past it before asserting nothing ran.
    await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 300)))

    expect(await page.evaluate(() => window.innerHeight)).toBe(height)
    expect(await rootStyleProperty(page, '--ds-root-height')).toBe('sentinel')
  })
})
