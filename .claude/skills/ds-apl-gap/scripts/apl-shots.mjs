#!/usr/bin/env node
// Mobile screenshots for the ticket header: one APL demo example and the DS component's Basic story, side by side.
// Usage: node apl-shots.mjs <apl demo page url> "<apl trigger text>" <storybook story id> "<ds trigger text>" <out dir>
//   e.g. …/theme-demo/bottom-sheet "Open Bottom Sheet" components-overlays-drawer-variants--drawer "Open Drawer" /tmp/shots
// A trigger text of "-" takes the screenshot without clicking (components that render open).
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const [aplUrl, aplTrigger, storyId, dsTrigger, out] = process.argv.slice(2)
if (!out) {
  console.error('usage: node apl-shots.mjs <apl url> "<apl trigger>" <story id> "<ds trigger>" <out dir>')
  process.exit(2)
}
// @playwright/test is a dependency of packages/core, not of the repo root
const core = fileURLToPath(new URL('../../../../packages/core/package.json', import.meta.url))
const { chromium } = createRequire(core)('@playwright/test')

const browser = await chromium.launch()
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage()

async function shot(url, trigger, file) {
  await page.goto(url, { waitUntil: 'networkidle' })
  if (trigger !== '-') await page.getByText(trigger, { exact: true }).first().click()
  await page.waitForTimeout(1200) // open animation
  await page.screenshot({ path: `${out}/${file}` })
  console.log(`${out}/${file}`)
}

await shot(aplUrl, aplTrigger, 'apl.png')
await shot(`https://helvetia-design.vercel.app/iframe.html?id=${storyId}&viewMode=story`, dsTrigger, 'ds.png')
await browser.close()
