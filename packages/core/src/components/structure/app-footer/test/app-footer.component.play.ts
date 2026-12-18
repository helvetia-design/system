import { DsAppFooter, type DsPage, expect, test } from '@helvetia-design/playwright'
import type { DsConfigState } from '../../../../global/config/config.types'

const applyConfig = (page: DsPage, overrides: Partial<DsConfigState>) =>
  page.evaluate(async overrides => {
    const defaults = (window as unknown as { DesignSystem: { config: DsConfigState } }).DesignSystem.config
    const state: DsConfigState = {
      brand: defaults.brand,
      region: defaults.region,
      language: defaults.language,
      allowedLanguages: defaults.allowedLanguages,
      icons: {},
      fallbackLanguage: defaults.fallbackLanguage,
      logger: defaults.logger,
      animated: defaults.animated,
      legalLinks: defaults.legalLinks,
      legalText: defaults.legalText,
      socialLinks: defaults.socialLinks,
      _generateHydrateForCustomElementsOutput: false,
      ...overrides,
    }
    await document.querySelector<HTMLDsAppFooterElement>('ds-app-footer')!.configChanged(state)
  }, overrides)

test.describe('component', () => {
  test('renders content and legal text', async ({ page }) => {
    await page.mount(`
      <ds-app-footer legal-text="Test Legal Text">
        <p>Footer Content</p>
      </ds-app-footer>
    `)

    const footer = new DsAppFooter(page.locator('ds-app-footer'))

    await expect(footer.el).toContainText('Footer Content')
    await footer.assertLegalTextContains('Test Legal Text')
  })
})

test.describe('dsLanguageChange', () => {
  test('emits dsLanguageChange with correct detail', async ({ page }) => {
    await page.mount(`<ds-app-footer></ds-app-footer>`)

    const footer = new DsAppFooter(page.locator('ds-app-footer'))
    const languageChangeSpy = await footer.el.spyOnEvent('dsLanguageChange')

    await footer.selectLanguage('fr')

    await expect(languageChangeSpy).toHaveReceivedEventTimes(1)
    await expect(languageChangeSpy).toHaveReceivedEventDetail({ language: 'fr' })
  })
})

test.describe('language selection', () => {
  test('switches legal text and links together when another language is selected', async ({ page }) => {
    await page.mount(`<ds-app-footer></ds-app-footer>`)

    await applyConfig(page, {
      language: 'de',
      region: 'CH',
      allowedLanguages: ['de', 'fr'],
      legalText: { CH: { de: 'Rechtstext DE', fr: 'Texte legal FR' } },
      legalLinks: {
        CH: {
          de: [{ label: 'Impressum DE', href: '/de' }],
          fr: [{ label: 'Mentions FR', href: '/fr' }],
        },
      },
    })

    const footer = new DsAppFooter(page.locator('ds-app-footer'))
    await expect(page.locator('ds-app-footer .legal')).toHaveText('Rechtstext DE')
    await expect(page.locator('ds-app-footer a[href="/de"]')).toBeVisible()

    await footer.selectLanguage('fr')

    await expect(page.locator('ds-app-footer .legal')).toHaveText('Texte legal FR')
    await expect(page.locator('ds-app-footer a[href="/fr"]')).toBeVisible()
  })
})

test.describe('landmark labels', () => {
  const cases = [
    {
      language: 'de',
      social: 'Social-Media-Links',
      socialNav: 'Social-Media-Navigation',
      links: 'Links in der Fusszeile',
      selector: 'Sprache wählen',
    },
    {
      language: 'en',
      social: 'Social links',
      socialNav: 'Social navigation',
      links: 'Footer links',
      selector: 'Select language',
    },
  ] as const

  for (const c of cases) {
    test(`localises landmark labels for ${c.language}`, async ({ page }) => {
      await page.mount(`<ds-app-footer></ds-app-footer>`)
      await applyConfig(page, {
        language: c.language,
        region: 'CH',
        allowedLanguages: ['de', 'en'],
        legalLinks: { CH: { [c.language]: [{ label: 'Legal', href: '/legal' }] } },
        socialLinks: { CH: [{ icon: 'linkedin', href: 'https://www.linkedin.com', label: 'LinkedIn' }] },
      })

      const footer = page.locator('ds-app-footer')
      await expect(footer.locator('nav.social')).toHaveAttribute('aria-label', c.socialNav)
      await expect(footer.locator('ul.social-list')).toHaveAttribute('aria-label', c.social)
      await expect(footer.locator('nav.links')).toHaveAttribute('aria-label', c.links)
      await expect(footer.locator('label.language-picker')).toHaveAttribute('aria-label', c.selector)
    })
  }
})

test.describe('props', () => {
  test('renders language select by default', async ({ page }) => {
    await page.mount(`<ds-app-footer></ds-app-footer>`)

    const footer = new DsAppFooter(page.locator('ds-app-footer'))

    await footer.assertLanguageSelectVisible()
  })

  test('hides language select when hide-language-selection is set', async ({ page }) => {
    await page.mount(`<ds-app-footer hide-language-selection></ds-app-footer>`)

    const footer = new DsAppFooter(page.locator('ds-app-footer'))

    await footer.assertLanguageSelectHidden()
  })

  test('hides links when disableDefaultLinks is set', async ({ page }) => {
    await page.mount(`
      <ds-app-footer disable-default-links>
        <a slot="links" href="/impressum">Impressum</a>
      </ds-app-footer>
    `)

    const footer = new DsAppFooter(page.locator('ds-app-footer'))

    await footer.assertLinksCount(1)
  })

  test('renders social links when disable-default-social-links is set', async ({ page }) => {
    await page.mount(`
      <ds-app-footer disable-default-social-links>
        <a slot="social-links" href="https://www.linkedin.com" aria-label="LinkedIn">
          <ds-icon name="linkedin"></ds-icon>
        </a>
      </ds-app-footer>
    `)

    const footer = new DsAppFooter(page.locator('ds-app-footer'))

    await footer.assertSocialLinksCount(1)
  })
})

test.describe('methods', () => {
  test('configChanged updates allowed language options', async ({ page }) => {
    await page.mount(`<ds-app-footer></ds-app-footer>`)

    await applyConfig(page, { language: 'de', region: 'CH', allowedLanguages: ['de', 'fr'] })

    const footer = new DsAppFooter(page.locator('ds-app-footer'))

    await expect(footer.languageSelect.locator('option')).toHaveCount(2)
    await expect(footer.languageSelect).toHaveValue('de')
  })
})

test.describe('deprecated container value', () => {
  test.use({ viewport: { width: 1440, height: 800 } })

  test('should warn once and render the narrow gutter for container="compact"', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => {
      if (msg.type() === 'warning' && msg.text().includes('ds-app-footer')) warnings.push(msg.text())
    })
    await page.mount(`<ds-app-footer container="compact"><p>Content</p></ds-app-footer>`)
    const container = page.locator('ds-app-footer footer')
    await expect(container).toHaveClass(/is-narrow/)
    await expect(container).toHaveCSS('padding-left', '48px')
    expect(warnings).toHaveLength(1)
  })
})

test.describe('deprecated --app-footer-px', () => {
  test.use({ viewport: { width: 1440, height: 800 } })

  test('should still override the container gutter', async ({ page }) => {
    await page.mount(`<ds-app-footer style="--app-footer-px: 7px"><p>Content</p></ds-app-footer>`)
    await expect(page.locator('ds-app-footer footer')).toHaveCSS('padding-left', '7px')
  })
})

test.describe('deprecated --app-footer-max-width', () => {
  test.use({ viewport: { width: 1440, height: 800 } })

  test('should still be the whole max-width, gutter included', async ({ page }) => {
    await page.mount(`<ds-app-footer style="--app-footer-max-width: 700px"><p>Content</p></ds-app-footer>`)
    await expect(page.locator('ds-app-footer footer')).toHaveCSS('max-width', '700px')
  })
})

test.describe('container values', () => {
  test.use({ viewport: { width: 1440, height: 800 } })

  for (const [value, cls] of [
    ['default', 'is-page'],
    ['fluid', 'is-full'],
  ] as const) {
    test(`should map deprecated container="${value}" to ${cls} and warn once`, async ({ page }) => {
      const warnings: string[] = []
      page.on('console', msg => {
        if (msg.type() === 'warning' && msg.text().includes('ds-app-footer')) warnings.push(msg.text())
      })
      await page.mount(`<ds-app-footer container="${value}"><p>Content</p></ds-app-footer>`)
      await expect(page.locator('ds-app-footer footer')).toHaveClass(new RegExp(cls))
      expect(warnings).toHaveLength(1)
    })
  }

  for (const [value, px] of [
    ['page', '96px'],
    ['narrow', '48px'],
    ['full', '32px'],
  ] as const) {
    test(`should render container="${value}" class and gutter`, async ({ page }) => {
      await page.mount(`<ds-app-footer container="${value}"><p>Content</p></ds-app-footer>`)
      const footer = page.locator('ds-app-footer footer')
      await expect(footer).toHaveClass(new RegExp(`is-${value}`))
      await expect(footer).toHaveCSS('padding-left', px)
    })
  }

  test('should warn and re-map when container changes at runtime', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => {
      if (msg.type() === 'warning' && msg.text().includes('ds-app-footer')) warnings.push(msg.text())
    })
    await page.mount(`<ds-app-footer container="page"><p>Content</p></ds-app-footer>`)
    await page.locator('ds-app-footer').evaluate(el => ((el as any).container = 'fluid'))
    await expect(page.locator('ds-app-footer footer')).toHaveClass(/is-full/)
    expect(warnings).toHaveLength(1)
  })

  test('should apply the container gutter when --app-footer-px is unset', async ({ page }) => {
    await page.mount(`<ds-app-footer><p>Content</p></ds-app-footer>`)
    await expect(page.locator('ds-app-footer footer')).toHaveCSS('padding-left', '96px')
  })
})

test.describe('late slotted content', () => {
  const mountBare = (page: DsPage) =>
    page.mount(`<ds-app-footer disable-default-links disable-default-social-links></ds-app-footer>`)

  test('shows links slotted after the first render', async ({ page }) => {
    await mountBare(page)
    const footer = new DsAppFooter(page.locator('ds-app-footer'))
    await expect(footer.el.locator('nav.links')).toHaveCount(0)

    await page.evaluate(() => {
      const link = document.createElement('a')
      link.slot = 'links'
      link.href = '/late'
      link.textContent = 'Late link'
      document.querySelector('ds-app-footer')!.appendChild(link)
    })

    await expect(footer.el.locator('nav.links')).toBeVisible()
    await expect(footer.el.locator('a[slot="links"]')).toBeVisible()
  })

  test('shows social links slotted after the first render', async ({ page }) => {
    await mountBare(page)
    const footer = new DsAppFooter(page.locator('ds-app-footer'))

    await page.evaluate(() => {
      const link = document.createElement('a')
      link.slot = 'social-links'
      link.href = '/late'
      link.textContent = 'Late social'
      document.querySelector('ds-app-footer')!.appendChild(link)
    })

    await expect(footer.el.locator('nav.social')).toBeVisible()
    await expect(footer.el.locator('a[slot="social-links"]')).toBeVisible()
  })

  test('replaces the default logo with a logo slotted after the first render', async ({ page }) => {
    await mountBare(page)
    const footer = new DsAppFooter(page.locator('ds-app-footer'))
    await expect(footer.el.locator('ds-logo')).toHaveCount(1)

    await page.evaluate(() => {
      const logo = document.createElement('span')
      logo.slot = 'logo'
      logo.textContent = 'Custom logo'
      document.querySelector('ds-app-footer')!.appendChild(logo)
    })

    await expect(footer.el.locator('ds-logo')).toHaveCount(0)
    await expect(footer.el.locator('[slot="logo"]')).toBeVisible()
  })

  test('shows links when the slot attribute is set on an existing child', async ({ page }) => {
    await mountBare(page)
    const footer = new DsAppFooter(page.locator('ds-app-footer'))

    await page.evaluate(() => {
      const link = document.createElement('a')
      link.href = '/late'
      link.textContent = 'Late link'
      document.querySelector('ds-app-footer')!.appendChild(link)
    })
    await expect(footer.el.locator('nav.links')).toHaveCount(0)

    await page.evaluate(() => document.querySelector('ds-app-footer > a')!.setAttribute('slot', 'links'))

    await expect(footer.el.locator('nav.links')).toBeVisible()
  })

  test('brings back the default logo when the slotted logo is removed', async ({ page }) => {
    await page.mount(`
      <ds-app-footer disable-default-links disable-default-social-links>
        <span slot="logo">Custom logo</span>
      </ds-app-footer>
    `)
    const footer = new DsAppFooter(page.locator('ds-app-footer'))
    await expect(footer.el.locator('ds-logo')).toHaveCount(0)

    await page.evaluate(() => document.querySelector('ds-app-footer > [slot="logo"]')!.remove())

    await expect(footer.el.locator('ds-logo')).toHaveCount(1)
  })

  test('ignores nested descendants with a slot attribute', async ({ page }) => {
    await page.mount(`
      <ds-app-footer disable-default-links disable-default-social-links>
        <div><span slot="links">nested</span></div>
      </ds-app-footer>
    `)
    const footer = new DsAppFooter(page.locator('ds-app-footer'))

    await expect(footer.el.locator('nav.links')).toHaveCount(0)
  })
})
