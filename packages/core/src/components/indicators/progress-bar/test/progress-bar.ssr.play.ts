import { expectScreenshot, setupSsrVisualTest, ssrMode, test, visualBaseline } from '@helvetia-design/playwright'
import { renderToString } from '@helvetia-design/core/hydrate'
import { TAG, VARIANTS } from './progress-bar.variants'

const baseline = visualBaseline(TAG)
const ssrBaseline = visualBaseline(TAG, `${TAG}.ssr.play.ts`)
// Scoped SSR renders these differently from the shadow-DOM baseline.
const SCOPED_FIXME: readonly string[] = ['basic']
const PAGE_URL = `/components/indicators/${TAG}/test/${TAG}.visual.html`

// The bar width is measured and set in the browser, so the server markup shows an empty track.
const SSR_STATIC: readonly string[] = ['value', 'dark-variants', 'light-variants']

test.describe('ssr', () => {
  VARIANTS.forEach(variant => {
    test(variant, async ({ page }) => {
      test.fixme(
        ssrMode() === 'scoped' && SCOPED_FIXME.includes(variant),
        'Scoped SSR differs from the baseline (#498)',
      )
      const ssr = await setupSsrVisualTest(page, PAGE_URL, renderToString)
      const el = page.getByTestId(variant)

      await expectScreenshot(
        el,
        SSR_STATIC.includes(variant) ? ssrBaseline(`${variant}-ssr-static`) : baseline(variant),
      )
      await ssr.hydrate()
      await expectScreenshot(el, baseline(variant))
    })
  })
})
