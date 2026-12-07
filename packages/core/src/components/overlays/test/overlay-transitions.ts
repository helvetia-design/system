import { expect, resolvedToken, test, type DsPage, type E2ELocator } from '@helvetia-design/playwright'

interface OverlayPageObject {
  assertToBeOpen(): Promise<void>
  assertToBeClosed(): Promise<void>
}

type OverlayPageObjectConstructor = new (el: E2ELocator) => OverlayPageObject

interface TransitionFailureOptions {
  tag: 'modal' | 'drawer' | 'popup'
  markup: string
  cause: string
  breakOpen: (page: DsPage) => Promise<void>
  afterFailure?: (page: DsPage) => Promise<void>
}

interface AnimatedDismissOptions {
  tag: 'modal' | 'drawer' | 'popup'
  markup: string
  PageObject: OverlayPageObjectConstructor
  nativeDialog: boolean
  /** Alias duration token the component waits for: modal and drawer use `moderate`, popup `base`. */
  step: 'moderate' | 'base'
}

export const describeTransitionFailure = ({
  tag,
  markup,
  cause,
  breakOpen,
  afterFailure,
}: TransitionFailureOptions) => {
  test.describe('transition failure', () => {
    test(`should reset open and log when ${cause}`, async ({ page }) => {
      const logs: string[] = []
      page.on('console', msg => logs.push(msg.text()))
      await page.mount(markup)
      await page.waitForFunction(() => (window as any).dsAppReady)
      await page.evaluate(component => {
        ;(window as any).DesignSystem.config.logger = {
          components: [component],
          custom: true,
          event: false,
          lifecycle: false,
          render: false,
        }
      }, tag)
      await breakOpen(page)

      await page.evaluate(selector => (document.querySelector(selector) as any).present(), `ds-${tag}`)

      await expect(page.locator(`ds-${tag}`)).not.toHaveAttribute('open')
      await expect.poll(() => logs.some(line => line.includes(`[${tag}] - transition failed`))).toBe(true)
      await afterFailure?.(page)
    })
  })
}

export const describeAnimatedDismiss = ({ tag, markup, PageObject, nativeDialog, step }: AnimatedDismissOptions) => {
  test.describe('animated', () => {
    test('should emit dsDidDismiss only after the close transition', async ({ page }) => {
      const selector = `ds-${tag}`
      const nativeOpen = () =>
        page.evaluate(
          sel => (document.querySelector(sel) as any).shadowRoot.querySelector('dialog').open as boolean,
          selector,
        )
      const events = () => page.evaluate(() => (window as any).__events as string[])

      await page.clock.install()
      await page.mount(markup)
      const ds = new PageObject(page.locator(selector))
      await page.waitForFunction(() => (window as any).dsAppReady)
      await page.evaluate(sel => {
        ;(window as any).DesignSystem.config.animated = true
        const el = document.querySelector(sel) as HTMLElement
        const log: string[] = []
        ;(window as any).__events = log
        el.addEventListener('dsWillDismiss', () => log.push('will'))
        el.addEventListener('dsDidDismiss', () => log.push('did'))
      }, selector)
      await page.clock.runFor(500)
      await ds.assertToBeOpen()
      const duration = parseFloat(await resolvedToken(page.locator(selector), `--ds-alias-motion-duration-${step}`))
      expect(duration).toBeGreaterThan(50)
      await page.clock.pauseAt(new Date(Date.now() + 2000))

      await page.evaluate(sel => void (document.querySelector(sel) as any).dismiss(), selector)
      await page.clock.runFor(duration - 50)
      expect(await events()).toEqual(['will'])
      if (nativeDialog) expect(await nativeOpen()).toBe(true)

      await page.clock.runFor(100)
      expect(await events()).toEqual(['will', 'did'])
      if (nativeDialog) expect(await nativeOpen()).toBe(false)
      await ds.assertToBeClosed()
    })
  })
}
