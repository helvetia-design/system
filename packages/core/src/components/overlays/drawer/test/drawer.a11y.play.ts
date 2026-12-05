import { DsDrawer, expect, mountAnimated, recordMotion, test, timeEvent } from '@helvetia-design/playwright'

test('closed drawer', async ({ page, a11y }) => {
  await page.mount(`
    <ds-drawer id="drawer" label="Drawer">
      <p>Drawer content.</p>
    </ds-drawer>
  `)
  await a11y('ds-drawer')
})

test('open drawer', async ({ page, a11y }) => {
  await page.mount(`
    <ds-drawer id="drawer" label="Drawer">
      <p>Drawer content.</p>
    </ds-drawer>
  `)
  await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())
  await a11y('ds-drawer')
})

test('open drawer not closable', async ({ page, a11y }) => {
  await page.mount(`
    <ds-drawer id="drawer" label="Drawer" closable="false" backdrop-dismiss="false">
      <p>Drawer content.</p>
    </ds-drawer>
  `)
  await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())
  await a11y('ds-drawer')
})

test('open drawer with container fluid', async ({ page, a11y }) => {
  await page.mount(`
    <ds-drawer id="drawer" label="Drawer" container="fluid">
      <p>Fluid container drawer.</p>
    </ds-drawer>
  `)
  await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())
  await a11y('ds-drawer')
})

/**
 * MOTION — focus and dialog state hold under reduced motion; the dialog fades in place (2.3.3, 2.4.3)
 * ─────────────────────────────────────────────────────
 * Did* timing against the token is covered by drawer.component.play.ts › motion.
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
        `<button id="trigger" onclick="document.querySelector('ds-drawer').present()">Open</button>
        <ds-drawer label="Drawer"><button>Inside</button></ds-drawer>`,
      )
      const drawer = new DsDrawer(page.locator('ds-drawer'))
      const trigger = page.locator('#trigger')
      await trigger.focus()

      const motion = recordMotion(page)
      await timeEvent(drawer.el, 'dsDidPresent', () => page.keyboard.press('Enter'))
      expect(await drawer.hasFocusWithin()).toBe(true)
      expect((await motion).includes('transform')).toBe(slides)
      await a11y('ds-drawer')

      await timeEvent(drawer.el, 'dsDidDismiss', () => page.keyboard.press('Escape'))
      await expect(trigger).toBeFocused()
      expect(await drawer.dialogOpen()).toBe(false)
    })
  })
})
