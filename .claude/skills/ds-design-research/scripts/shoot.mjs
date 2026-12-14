// Screenshot the preview pages built by preview.py and print what its checks found.
//
//   node shoot.mjs <out-dir>
//
// Writes <out-dir>/page-N.png next to each page-N.html (four slides per image) and prints one
// line per slide: "ok" or the findings (OVER = content outside the slide, EMPTY = lower half
// unused, "<class>:<size>" = text under 24px, "clip:" = clipped text). Read the PNGs afterwards:
// the checks do not see a cut-off logo or a bad position.
import { chromium } from '@playwright/test'
import { readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const dir = resolve(process.argv[2] ?? '.')
const pages = readdirSync(dir)
  .filter(f => /^page-\d+\.html$/.test(f))
  .sort((a, b) => parseInt(a.slice(5)) - parseInt(b.slice(5)))
if (pages.length === 0) throw new Error(`no page-N.html in ${dir}; run preview.py first`)

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1960, height: 1120 } })
let findings = 0
for (const file of pages) {
  await page.goto(pathToFileURL(resolve(dir, file)).href, { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  const png = file.replace('.html', '.png')
  await page.screenshot({ path: resolve(dir, png) })
  for (const line of JSON.parse(await page.title())) {
    const [id, , ...rest] = line.split(' ')
    if (rest.length) findings++
    console.log(`${png}  ${id.padEnd(16)} ${rest.length ? rest.join(' ') : 'ok'}`)
  }
}
await browser.close()
console.log(findings ? `${findings} slide(s) with findings` : 'no automatic findings; now look at the PNGs')
