import {
  DsText,
  expect,
  expectScreenshot,
  holdHydration,
  mountSsr,
  setupSsrVisualTest,
  template,
  test,
  waitForServerMarkup,
  visualBaseline,
} from '@helvetia-design/playwright'
import { renderToString } from '@helvetia-design/core/hydrate'
import { TAG, VARIANTS } from './text.variants'

const baseline = visualBaseline(TAG)
const PAGE_URL = `/components/structure/${TAG}/test/${TAG}.visual.html`

test.describe('ssr', () => {
  VARIANTS.forEach(variant => {
    test(variant, async ({ page }) => {
      const ssr = await setupSsrVisualTest(page, PAGE_URL, renderToString)
      const el = page.getByTestId(variant)

      await expectScreenshot(el, baseline(variant))
      await ssr.hydrate()
      await expectScreenshot(el, baseline(variant))
    })
  })
})

test.describe('mountSsr', () => {
  test('renders and hydrates', async ({ page }, testInfo) => {
    await mountSsr(page, `<ds-text>Hello World</ds-text>`, renderToString, testInfo)

    const dsText = new DsText(page.locator('ds-text'))
    await dsText.assertToBeVisible()
    await dsText.assertToContainText('Hello World')
  })
})

test.describe('csp nonce', () => {
  const NONCE = 'dGVzdC1ub25jZQ=='

  // The nonce comes from `<meta name="csp-nonce">`, the same tag the component styles already read.
  ;(['declarative-shadow-dom', 'scoped'] as const).forEach(mode => {
    test(`applies the reset under a nonce style-src (${mode})`, async ({ page }, testInfo) => {
      const baseUrl = testInfo.project.use.baseURL
      const url = `${baseUrl}/csp-nonce-test`
      const source = template('<ds-text>Hello World</ds-text>')
        .replace('<meta charset="utf-8" />', `<meta charset="utf-8" /><meta name="csp-nonce" content="${NONCE}" />`)
        .replace(/<link rel="stylesheet"/g, `<link nonce="${NONCE}" rel="stylesheet"`)
      const rendered = await renderToString(source, { fullDocument: true, url, serializeShadowRoot: mode })
      expect('html' in rendered && rendered.html).toBeTruthy()

      await page.route(url, route =>
        route.fulfill({
          status: 200,
          contentType: 'text/html',
          headers: { 'content-security-policy': `style-src 'nonce-${NONCE}'` },
          body: rendered.html as string,
        }),
      )
      const ssr = await holdHydration(page)
      await page.mainFrame().goto(url, { waitUntil: 'commit' })
      await waitForServerMarkup(page)

      // The UA default of `p` is 1em; the global reset sets it to 0.
      await expect(page.locator('ds-text p')).toHaveCSS('margin-top', '0px')
      // Throws on any console error since the navigation, a CSP violation among them.
      await ssr.hydrate()
      await expect(page.locator('ds-text p')).toHaveCSS('margin-top', '0px')
    })
  })
})

test.describe('declarative shadow root styles', () => {
  test('carries one style element and resets before and after hydration', async ({ page }, testInfo) => {
    const url = `${testInfo.project.use.baseURL}/dsd-style-test`
    const rendered = await renderToString(template('<ds-text>Hello World</ds-text>'), {
      fullDocument: true,
      url,
      serializeShadowRoot: 'declarative-shadow-dom',
    })
    await page.route(url, route =>
      route.fulfill({ status: 200, contentType: 'text/html', body: rendered.html as string }),
    )
    const ssr = await holdHydration(page)
    await page.mainFrame().goto(url, { waitUntil: 'commit' })
    await waitForServerMarkup(page)

    // The reset lives in the component style, not in a second global `<style>` (ADR 0044).
    const styles = await page
      .locator('ds-text')
      .evaluate(el => Array.from(el.shadowRoot!.querySelectorAll('style'), s => s.hasAttribute('sty-id')))
    expect(styles).toEqual([true])
    // The UA default of `p` is 1em; the reset sets it to 0.
    await expect(page.locator('ds-text p')).toHaveCSS('margin-top', '0px')
    await ssr.hydrate()
    await expect(page.locator('ds-text p')).toHaveCSS('margin-top', '0px')
  })
})
