import { DsPopup, expect, mountAnimated, resolvedToken, test, type DsPage } from '@helvetia-design/playwright'

test('closed popup', async ({ page, a11y }) => {
  await page.mount(`
    <ds-button id="trigger">Open</ds-button>
    <ds-popup id="popup" label="Popup">
      <p>Popup content.</p>
    </ds-popup>
    <script>
      window.addEventListener('DOMContentLoaded', () => {
        const popup = document.getElementById('popup')
        const trigger = document.getElementById('trigger')
        popup.trigger = trigger
      })
    </script>
  `)
  await a11y('ds-popup')
})

test('open popup', async ({ page, a11y }) => {
  await page.mount(`
    <ds-button id="trigger">Open</ds-button>
    <ds-popup id="popup" label="Popup">
      <p>Popup content.</p>
    </ds-popup>
  `)
  await page.evaluate(() => (document.getElementById('popup') as any).present())
  await a11y('ds-popup')
})

test('open popup closable', async ({ page, a11y }) => {
  await page.mount(`
    <ds-button id="trigger">Open</ds-button>
    <ds-popup id="popup" label="Popup" closable>
      <p>Popup content.</p>
    </ds-popup>
  `)
  await page.evaluate(() => (document.getElementById('popup') as any).present())
  await a11y('ds-popup')
})

test('open popup with backdrop', async ({ page, a11y }) => {
  await page.mount(`
    <ds-button id="trigger">Open</ds-button>
    <ds-popup id="popup" label="Popup" backdrop backdrop-dismiss>
      <p>Popup content.</p>
    </ds-popup>
  `)
  await page.evaluate(() => (document.getElementById('popup') as any).present())
  await a11y('ds-popup')
})

/**
 * MOTION — keyboard open/close under reduced motion (2.3.3, 2.4.3, 4.1.2)
 * ─────────────────────────────────────────────────────
 * Focus timing against the token is covered by popup.component.play.ts › motion; this adds the
 * keyboard path, aria-expanded ordering and the open-state scan.
 */

test.describe('motion', () => {
  // Time the aria-expanded flip and dsDidPresent on the page clock: the state must not wait for the fade.
  const openWithKeyboard = async (page: DsPage, hostStyle = '') => {
    await mountAnimated(
      page,
      `<button id="trigger" data-popup="popup">Open</button>
      <ds-popup id="popup" label="Popup" closable style="${hostStyle}"><button id="inner">Inner</button></ds-popup>`,
    )
    const popup = new DsPopup(page.locator('ds-popup'))
    const trigger = page.locator('#trigger')
    await trigger.focus()
    // Await the observer's registration before pressing: an unawaited evaluate can reach the page after the keypress.
    await page.evaluate(() => {
      const t = { expanded: 0, present: 0 }
      const trig = document.querySelector('#trigger')!
      new MutationObserver(() => {
        if (!t.expanded && trig.getAttribute('aria-expanded') === 'true') t.expanded = performance.now()
      }).observe(trig, { attributes: true })
      ;(window as any).__popupOrder = new Promise<{ expanded: number; present: number }>(resolve => {
        document
          .querySelector('ds-popup')!
          .addEventListener('dsDidPresent', () => resolve({ ...t, present: performance.now() }), { once: true })
      })
    })
    await page.keyboard.press('Enter')
    const order = page.evaluate(() => (window as any).__popupOrder as Promise<{ expanded: number; present: number }>)
    return { popup, trigger, ...(await order), base: await resolvedToken(popup.el, '--ds-alias-motion-duration-base') }
  }

  test('no-preference: aria-expanded flips at transition start, not after the 600ms fade', async ({ page, a11y }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const r = await openWithKeyboard(page, '--ds-alias-motion-duration-base: 600ms')
    expect(r.base).toBe('600ms')
    expect(r.expanded).toBeGreaterThan(0)
    expect(r.expanded).toBeLessThan(r.present - 400)
    expect(await r.popup.hasFocusWithin()).toBe(true)
    await a11y('ds-popup')
  })

  test('reduce: aria-expanded flips before focus moves in, Escape returns focus', async ({ page, a11y }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const r = await openWithKeyboard(page)
    expect(r.base).toBe('100ms')
    expect(r.expanded).toBeGreaterThan(0)
    expect(r.expanded).toBeLessThanOrEqual(r.present)
    expect(await r.popup.hasFocusWithin()).toBe(true)
    await a11y('ds-popup')

    await page.keyboard.press('Escape')
    await expect(r.trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(r.trigger).toBeFocused()
  })
})
