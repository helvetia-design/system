import { expect, mountAnimated, test } from '@helvetia-design/playwright'
import type { DsPage } from '@helvetia-design/playwright'

test('basic', async ({ page, a11y }) => {
  await page.mount(`<ds-spinner></ds-spinner>`)
  await a11y('ds-spinner')
})

/**
 * NAME AND ROLE — every rendering is a named progressbar, its graphic hidden from AT (1.1.1, 1.3.1, 4.1.2)
 * ─────────────────────────────────────────────────────
 * The fixture language is de, so the default name is "Laden".
 * Inverted cases mount on a dark surface so axe's color-contrast check (1.4.3) sees the real pairing of the label.
 */

test.describe('variants', () => {
  const DARK = 'background: var(--ds-alias-background-color-primary-strong, rgb(0, 13, 109)); padding: 8px'

  const VARIANT_CASES = [
    { name: 'logo', html: `<ds-spinner></ds-spinner>`, label: 'Laden' },
    { name: 'logo sm', html: `<ds-spinner size="sm"></ds-spinner>`, label: 'Laden' },
    { name: 'circle', html: `<ds-spinner variation="circle"></ds-spinner>`, label: 'Laden' },
    { name: 'circle sm', html: `<ds-spinner variation="circle" size="sm"></ds-spinner>`, label: 'Laden' },
    {
      name: 'logo with label right',
      html: `<ds-spinner label="Saving your offer"></ds-spinner>`,
      label: 'Saving your offer',
    },
    {
      name: 'circle with label bottom',
      html: `<ds-spinner variation="circle" label="Saving your offer" label-position="bottom"></ds-spinner>`,
      label: 'Saving your offer',
    },
    {
      name: 'logo inverted with label',
      html: `<div style="${DARK}"><ds-spinner inverted label="Saving your offer"></ds-spinner></div>`,
      label: 'Saving your offer',
    },
    {
      name: 'circle inverted with label',
      html: `<div style="${DARK}"><ds-spinner variation="circle" inverted label="Saving your offer"></ds-spinner></div>`,
      label: 'Saving your offer',
    },
  ]

  VARIANT_CASES.forEach(({ name, html, label }) => {
    test(`${name}: is a named, non-focusable progressbar`, async ({ page, a11y }) => {
      await mountAnimated(page, html)
      await expect(page.getByRole('progressbar', { name: label, exact: true })).toHaveCount(1)
      await expect(page.locator('ds-spinner #inner svg').first()).toBeAttached()
      await expect(page.locator('ds-spinner')).not.toHaveAttribute('tabindex')
      await a11y('ds-spinner')
    })

    test(`${name}: its graphic is hidden from assistive technology`, async ({ page }) => {
      await mountAnimated(page, html)
      await expect(page.locator('ds-spinner #inner svg').first()).toBeAttached()
      // the graphic is decorative: the progressbar's name carries the meaning
      await expect(page.getByRole('img')).toHaveCount(0)
    })
  })
})

/**
 * MOTION — reduced motion slows the loop, never stops it, so loading still reads (2.3.3, 2.2.2 n/a: essential)
 * ─────────────────────────────────────────────────────
 */

test.describe('motion', () => {
  const MOTION_CASES = [
    { reducedMotion: 'reduce', duration: '6.4s' },
    { reducedMotion: 'no-preference', duration: '1.6s' },
  ] as const

  MOTION_CASES.forEach(({ reducedMotion, duration }) => {
    test(`${reducedMotion}: circle loop runs at ${duration}`, async ({ page, a11y }) => {
      await page.emulateMedia({ reducedMotion })
      await mountAnimated(page, `<ds-spinner variation="circle"></ds-spinner>`)
      const inner = page.locator('ds-spinner #inner')
      await expect(inner).toHaveCSS('animation-duration', duration)
      await expect(inner).toHaveCSS('animation-play-state', 'running')
      expect(await inner.evaluate(el => el.getAnimations().map(a => a.playState))).toEqual(['running'])
      await a11y('ds-spinner')
    })
  })

  // The Lottie item is internal: expose the lottie module from the animation chunk to read the item's playSpeed.
  const exposeLottie = (page: DsPage) =>
    page.route('**/*.js', async route => {
      const response = await route.fetch()
      const body = await response.text()
      if (!body.includes('.loadAnimation({')) return route.fulfill({ response })
      const patched = body.replace(/([\w$]+)\.loadAnimation\(\{/g, '(window.__dsLottie=$1).loadAnimation({')
      return route.fulfill({ response, body: patched })
    })

  const LOGO_SPEED_CASES = [
    { reducedMotion: 'reduce', speed: 0.25 },
    { reducedMotion: 'no-preference', speed: 1 },
  ] as const

  LOGO_SPEED_CASES.forEach(({ reducedMotion, speed }) => {
    test(`${reducedMotion}: logo animation plays at speed ${speed}`, async ({ page, a11y }) => {
      await exposeLottie(page)
      await page.emulateMedia({ reducedMotion })
      await mountAnimated(page, `<ds-spinner></ds-spinner>`)
      await expect(page.locator('ds-spinner #inner svg')).toBeAttached()
      const state = await page.evaluate(() =>
        (window as any).__dsLottie
          .getRegisteredAnimations()
          .map((a: any) => ({ speed: a.playSpeed, paused: a.isPaused })),
      )
      expect(state).toEqual([{ speed, paused: false }])
      await a11y('ds-spinner')
    })
  })
})

/**
 * FORCED COLORS — the graphic stays visible in a high-contrast theme (1.4.11)
 * ─────────────────────────────────────────────────────
 * System color values differ per engine and theme, so they are resolved through a probe element.
 */

test.describe('forced colors', () => {
  const systemColor = (page: DsPage, color: string) =>
    page.evaluate(c => {
      const el = document.createElement('i')
      el.style.color = c
      document.body.append(el)
      const value = getComputedStyle(el).color
      el.remove()
      return value
    }, color)

  ;[
    { name: 'default', attr: '' },
    { name: 'inverted', attr: 'inverted' },
  ].forEach(({ name, attr }) => {
    test(`logo ${name}: every filled path draws in CanvasText`, async ({ page, a11y }) => {
      await page.emulateMedia({ forcedColors: 'active' })
      await mountAnimated(page, `<ds-spinner ${attr}></ds-spinner>`)
      const paths = page.locator('ds-spinner #inner svg path[fill]:not([fill="none"])')
      await expect(paths.first()).toBeAttached()
      const canvasText = await systemColor(page, 'CanvasText')
      const fills = await paths.evaluateAll(els => [...new Set(els.map(el => getComputedStyle(el).fill))])
      expect(fills).toEqual([canvasText])
      await a11y('ds-spinner')
    })

    test(`circle ${name}: arc in CanvasText, track in GrayText`, async ({ page, a11y }) => {
      await page.emulateMedia({ forcedColors: 'active' })
      await mountAnimated(page, `<ds-spinner variation="circle" ${attr}></ds-spinner>`)
      await expect(page.locator('ds-spinner #inner .progress')).toHaveCSS(
        'stroke',
        await systemColor(page, 'CanvasText'),
      )
      await expect(page.locator('ds-spinner #inner .track')).toHaveCSS('stroke', await systemColor(page, 'GrayText'))
      await a11y('ds-spinner')
    })
  })
})
