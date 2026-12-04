import { expect, mountAnimated, test } from '@helvetia-design/playwright'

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
  test('reduce: aria-expanded flips before focus moves in, Escape returns focus', async ({ page, a11y }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await mountAnimated(
      page,
      `<button id="trigger" data-popup="popup">Open</button>
      <ds-popup id="popup" label="Popup" closable><button id="inner">Inner</button></ds-popup>`,
    )
    const trigger = page.locator('#trigger')
    await trigger.focus()

    // time the aria-expanded flip against dsDidPresent: the state must not wait for the fade
    const order = page.evaluate(
      () =>
        new Promise<{ expanded: number; present: number }>(resolve => {
          const t = { expanded: 0, present: 0 }
          const trig = document.querySelector('#trigger')!
          new MutationObserver(() => {
            if (!t.expanded && trig.getAttribute('aria-expanded') === 'true') t.expanded = performance.now()
          }).observe(trig, { attributes: true })
          document
            .querySelector('ds-popup')!
            .addEventListener('dsDidPresent', () => resolve({ ...t, present: performance.now() }), { once: true })
        }),
    )
    await page.keyboard.press('Enter')
    const { expanded, present } = await order
    expect(expanded).toBeGreaterThan(0)
    expect(expanded).toBeLessThanOrEqual(present)
    expect(await page.evaluate(() => document.querySelector('ds-popup')!.contains(document.activeElement))).toBe(true)
    await a11y('ds-popup')

    await page.keyboard.press('Escape')
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(trigger).toBeFocused()
  })
})
