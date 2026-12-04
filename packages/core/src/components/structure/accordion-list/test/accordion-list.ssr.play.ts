import {
  DsAccordionList,
  expectScreenshot,
  mountSsr,
  setupSsrVisualTest,
  test,
  visualBaseline,
} from '@helvetia-design/playwright'
import { renderToString } from '@helvetia-design/core/hydrate'
import { TAG, VARIANTS } from './accordion-list.variants'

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
    await mountSsr(
      page,
      `
        <ds-list>
          <li>
            <ds-accordion-list>
              <span slot="summary">Title</span>
              <span slot="content">Content</span>
            </ds-accordion-list>
          </li>
        </ds-list>
      `,
      renderToString,
      testInfo,
    )

    await new DsAccordionList(page.locator('ds-accordion-list')).assertToBeVisible()
  })
})
