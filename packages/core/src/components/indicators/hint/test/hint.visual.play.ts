import { DsHint, E2ELocator, expect, expectScreenshot, screenshot, test } from '@helvetia-design/playwright'

const TAG = 'hint'

const VARIANTS: { testId: string; description: string }[] = [
  // New structure with label prop
  { testId: 'basic-label', description: 'Basic with label prop' },
  { testId: 'trigger-label', description: 'Custom trigger label' },
  { testId: 'placement-top', description: 'Placement: top' },
  { testId: 'placement-bottom', description: 'Placement: bottom' },
  { testId: 'placement-left', description: 'Placement: left' },
  { testId: 'close-label', description: 'Custom close label' },
  { testId: 'no-title', description: 'Without title' },
  { testId: 'inline', description: 'Inline' },
  { testId: 'form-label', description: 'Form control label' },
  { testId: 'inverted-surface', description: 'Inverted surface' },

  // Raw slots structure for custom styling
  { testId: 'custom-styling', description: 'Custom styling with slots' },

  // Legacy/migration structures
  { testId: 'migration-subcomponents', description: 'Legacy sub-components' },
]

const image = screenshot(TAG)

test.describe('host', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.setupVisualTest(`/components/indicators/${TAG}/test/${TAG}.visual.html`)
  })

  VARIANTS.forEach(({ testId, description }) => {
    test(description, async ({ page }) => {
      const section = page.getByTestId(testId)
      const dsHint = new DsHint(section.locator('ds-hint').first() as E2ELocator)

      await dsHint.clickTrigger()
      await dsHint.assertToBeOpen()
      await expectScreenshot(page.locator('body'), image(testId))

      await page.evaluate(() => {
        document.querySelectorAll('ds-hint').forEach((el: any) => el.dismiss())
      })
      await dsHint.assertToBeClosed()
    })
  })
})

// reference mode: tooltip on desktop, drawer at the touch breakpoint
;['notch-modes-bottom', 'notch-modes-right'].forEach(testId => {
  test(`reference ${testId}`, async ({ page }) => {
    await page.setupVisualTest(`/components/indicators/${TAG}/test/${TAG}.visual.html`)
    const section = page.getByTestId(testId)
    await expect(section.locator('ds-button [part="icon-hint"]')).toBeVisible()

    await section.locator('ds-button').click()
    await expect(section.locator('ds-hint .hint-content').first()).toBeVisible()
    await expectScreenshot(page.locator('body'), image(`reference-${testId}`))
  })
})

test('tooltip', async ({ page }) => {
  await page.setupVisualTest(`/components/indicators/${TAG}/test/${TAG}.visual.html`)
  await page.getByTestId('basic-label').locator('ds-hint [part="trigger"]').hover()
  await expectScreenshot(page.locator('body'), image('tooltip'))
})
