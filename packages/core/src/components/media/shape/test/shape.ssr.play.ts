import { expectScreenshot, setupSsrVisualTest, ssrMode, test, visualBaseline } from '@helvetia-design/playwright'
import { renderToString } from '@helvetia-design/core/hydrate'
import { TAG, VARIANTS } from './shape.variants'

const baseline = visualBaseline(TAG)
// Scoped SSR renders these differently from the shadow-DOM baseline.
const SCOPED_FIXME: readonly string[] = ['basic', 'colors', 'variation-1', 'variation-2', 'variation-3']
const PAGE_URL = `/components/media/${TAG}/test/${TAG}.visual.html`

test.describe('ssr', () => {
  VARIANTS.forEach(variant => {
    test(variant, async ({ page }) => {
      test.fixme(
        ssrMode() === 'scoped' && SCOPED_FIXME.includes(variant),
        'Scoped SSR differs from the baseline (#480)',
      )
      const ssr = await setupSsrVisualTest(page, PAGE_URL, renderToString)
      const el = page.getByTestId(variant)

      await expectScreenshot(el, baseline(variant))
      await ssr.hydrate()
      await expectScreenshot(el, baseline(variant))
    })
  })
})
