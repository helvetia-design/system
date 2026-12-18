import { fluidViewportTests, screenshot, test } from '@helvetia-design/playwright'

const TAG = 'fluid'
const VARIANTS = ['display-1', 'display-2', 'h1', 'h2', 'h3', 'gap']

const image = screenshot(TAG)

test.beforeEach('Setup', async ({ page }) => {
  await page.setupVisualTest(`/foundation/${TAG}.visual.html`)
})

fluidViewportTests(VARIANTS, image)
