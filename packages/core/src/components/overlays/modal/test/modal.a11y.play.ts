import { expect, mountAnimated, recordMotion, test } from '@helvetia-design/playwright'

test('closed modal', async ({ page, a11y }) => {
  await page.mount(`
    <ds-modal id="modal">
      <ds-modal-header>Modal Title</ds-modal-header>
      <ds-modal-body><p>Modal body content.</p></ds-modal-body>
    </ds-modal>
  `)
  await a11y('ds-modal')
})

test('open modal', async ({ page, a11y }) => {
  await page.mount(`
    <ds-modal id="modal" open>
      <ds-modal-header>Modal Title</ds-modal-header>
      <ds-modal-body><p>Modal body content.</p></ds-modal-body>
    </ds-modal>
  `)
  await a11y('ds-modal')
})

test('open modal not closable', async ({ page, a11y }) => {
  await page.mount(`
    <ds-modal id="modal" open closable="false">
      <ds-modal-header>Modal Title</ds-modal-header>
      <ds-modal-body><p>Modal body content.</p></ds-modal-body>
    </ds-modal>
  `)
  await a11y('ds-modal')
})

test('open modal with direct slots', async ({ page, a11y }) => {
  await page.mount(`
    <ds-modal id="modal" open>
      <span slot="header">Modal Title</span>
      <div slot="body"><p>Modal body content.</p></div>
    </ds-modal>
  `)
  await a11y('ds-modal')
})

test('open fullscreen modal', async ({ page, a11y }) => {
  await page.mount(`
    <ds-modal id="modal" open fullscreen>
      <ds-modal-header>Fullscreen Modal</ds-modal-header>
      <ds-modal-body><p>This modal covers the entire viewport.</p></ds-modal-body>
    </ds-modal>
  `)
  await a11y('ds-modal')
})

test('open fullscreen modal not closable', async ({ page, a11y }) => {
  await page.mount(`
    <ds-modal id="modal" open fullscreen closable="false">
      <ds-modal-header>Fullscreen — Must Confirm</ds-modal-header>
      <ds-modal-body><p>Escape and backdrop click are disabled.</p></ds-modal-body>
      <ds-button color="primary" slot="actions">Got it</ds-button>
    </ds-modal>
  `)
  await a11y('ds-modal')
})

/**
 * MOTION — focus and dialog state hold under reduced motion; the dialog fades in place (2.3.3, 2.4.3)
 * ─────────────────────────────────────────────────────
 * Did* timing against the token is covered by modal.component.play.ts › motion.
 */

test.describe('motion', () => {
  const MOTION_CASES = [
    { reducedMotion: 'reduce', slides: false },
    { reducedMotion: 'no-preference', slides: true },
  ] as const

  MOTION_CASES.forEach(({ reducedMotion, slides }) => {
    test(`${reducedMotion}: focus moves in on open and returns to the trigger on Escape`, async ({ page, a11y }) => {
      await page.emulateMedia({ reducedMotion })
      await mountAnimated(
        page,
        `<button id="trigger" onclick="document.querySelector('ds-modal').present()">Open</button>
        <ds-modal><ds-modal-header>Title</ds-modal-header><ds-modal-body><button>Inside</button></ds-modal-body></ds-modal>`,
      )
      const once = (name: string) =>
        page.evaluate(
          n => new Promise(r => document.querySelector('ds-modal')!.addEventListener(n, r, { once: true })),
          name,
        )
      const trigger = page.locator('#trigger')
      await trigger.focus()

      const presented = once('dsDidPresent')
      const motion = recordMotion(page)
      await page.keyboard.press('Enter')
      await presented
      expect(await page.evaluate(() => document.querySelector('ds-modal')!.contains(document.activeElement))).toBe(true)
      expect((await motion).includes('transform')).toBe(slides)
      await a11y('ds-modal')

      const dismissed = once('dsDidDismiss')
      await page.keyboard.press('Escape')
      await dismissed
      await expect(trigger).toBeFocused()
      expect(await page.locator('ds-modal').evaluate(el => el.shadowRoot!.querySelector('dialog')!.open)).toBe(false)
    })
  })
})
