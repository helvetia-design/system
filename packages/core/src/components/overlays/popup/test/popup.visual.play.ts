import { DsPopup, expect, expectScreenshot, screenshot, test } from '@helvetia-design/playwright'

const TAG = 'popup'

const VARIANTS: { testId: string; popupId: string }[] = [
  { testId: 'basic', popupId: 'popup-basic' },
  { testId: 'placement-top', popupId: 'popup-top' },
  { testId: 'placement-right', popupId: 'popup-right' },
  { testId: 'placement-left', popupId: 'popup-left' },
  { testId: 'backdrop-overlay', popupId: 'popup-overlay' },
  { testId: 'focus-trap', popupId: 'popup-focus' },
]

const image = screenshot(TAG)

test.describe('host', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.setupVisualTest(`/components/overlays/${TAG}/test/${TAG}.visual.html`)
  })

  VARIANTS.forEach(({ testId, popupId }) => {
    test(testId, async ({ page }) => {
      const section = page.getByTestId(testId)
      await section.getByRole('button').first().click()
      const popup = new DsPopup(page.locator(`ds-popup#${popupId}`))
      await popup.assertToBeOpen()
      await expectScreenshot(page.locator('body'), image(testId))
      await page.evaluate((id: string) => {
        const el = document.getElementById(id) as any
        return el?.dismiss()
      }, popupId)
      await popup.assertToBeClosed()
    })
  })
})

// Own page: the host suite screenshots the whole body, so new sections there would change every baseline.
test.describe('arrow', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.setupVisualTest(`/components/overlays/${TAG}/test/${TAG}-arrow.visual.html`)
  })

  for (const placement of ['bottom', 'top', 'right', 'left']) {
    test(`arrow-${placement}`, async ({ page }) => {
      const section = page.getByTestId(`arrow-${placement}`)
      await section.getByRole('button').first().click()
      const popup = new DsPopup(page.locator(`ds-popup#popup-arrow-${placement}`))
      await popup.assertToBeOpen()
      await expect(popup.panel).toHaveAttribute('data-placement', placement)
      await expectScreenshot(section, image(`arrow-${placement}`))
    })
  }
})
