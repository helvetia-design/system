// Measure what a live page is made of, to compare it with the brand DNA.
//
//   node profile.mjs <out-dir> <url>... [--width 1440]
//
// Per URL writes <out-dir>/<name>-<width>-<n>.png (the page top to bottom, 1600px per image, max 6)
// and <out-dir>/<name>-<width>.json, and prints the profile: colour by area, text colours, type,
// radii, shadows, borders, buttons, the colour bands down the page, images, headings and button
// labels (tone of voice), custom elements used, and the page's own links.
// Counts are weighted: colours by area in 100×100px units, type by characters of text.
import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const args = process.argv.slice(2)
const wAt = args.indexOf('--width')
const width = wAt >= 0 ? Number(args.splice(wAt, 2)[1]) : 1440
const [out, ...urls] = args
if (!out || urls.length === 0) throw new Error('usage: profile.mjs <out-dir> <url>... [--width 1440]')
mkdirSync(out, { recursive: true })

// Runs in the page. Kept as one function so it can also be pasted into browser_evaluate.
const measure = async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  const walk = (root, acc = []) => {
    for (const el of root.querySelectorAll('*')) {
      acc.push(el)
      if (el.shadowRoot) walk(el.shadowRoot, acc)
    }
    return acc
  }
  const H = () => document.documentElement.scrollHeight
  for (let y = 0; y < H(); y += 600) {
    window.scrollTo(0, y) // lazy images and reveal animations
    await sleep(120)
  }
  window.scrollTo(0, 0)
  await sleep(300)

  const vw = innerWidth
  const all = walk(document).filter(e => {
    const r = e.getBoundingClientRect()
    return r.width > 0 && r.height > 0
  })
  const tally = (m, k, w = 1) => (m[k] = (m[k] || 0) + w)
  const top = (m, n = 10) =>
    Object.entries(m)
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([k, v]) => `${k} ×${Math.round(v)}`)
  const uniq = (list, n = 12) => [...new Set(list)].slice(0, n)
  const clean = s => s.replace(/\s+/g, ' ').trim()

  const m = {
    bg: {},
    text: {},
    type: {},
    radius: {},
    shadow: {},
    border: {},
    tags: {},
    motion: {},
    bandPad: {},
    maxWidth: {},
    gap: {},
  }
  for (const e of all) {
    const s = getComputedStyle(e)
    const r = e.getBoundingClientRect()
    if (e.tagName.includes('-')) tally(m.tags, e.tagName.toLowerCase())
    if (s.backgroundColor !== 'rgba(0, 0, 0, 0)') tally(m.bg, s.backgroundColor, (r.width * r.height) / 1e4)
    if (s.borderTopLeftRadius !== '0px')
      tally(m.radius, `${s.borderTopLeftRadius} ${r.width > 300 ? 'large' : 'small'} element`)
    if (s.boxShadow !== 'none') tally(m.shadow, s.boxShadow)
    if (s.borderTopWidth !== '0px' && s.borderTopStyle !== 'none')
      tally(m.border, `${s.borderTopWidth} ${s.borderTopColor}`)
    if (s.transitionDuration !== '0s') tally(m.motion, `${s.transitionDuration} ${s.transitionTimingFunction}`)
    if (r.width > vw * 0.9 && parseFloat(s.paddingTop) >= 24)
      tally(m.bandPad, `${s.paddingTop} top / ${s.paddingBottom} bottom`)
    if (s.maxWidth !== 'none' && r.width > 600) tally(m.maxWidth, s.maxWidth)
    if (/flex|grid/.test(s.display) && s.gap !== 'normal' && s.gap !== '0px') tally(m.gap, s.gap)
    const own = clean(
      [...e.childNodes]
        .filter(n => n.nodeType === 3)
        .map(n => n.textContent)
        .join(' '),
    )
    if (own) {
      tally(m.text, s.color, own.length)
      tally(m.type, `${s.fontFamily.split(',')[0]} ${s.fontWeight} ${s.fontSize}/${s.lineHeight}`, own.length)
    }
  }

  const isButton = e => e.tagName === 'BUTTON' || (e.tagName === 'A' && /button|btn/i.test(e.className))
  const headings = all.filter(e => /^H[1-4]$/.test(e.tagName))

  // What is behind a point: an image, or the first non-transparent colour up the tree.
  const behind = (x, pageY) => {
    window.scrollTo(0, pageY - 300)
    let e = document.elementFromPoint(x, pageY - scrollY)
    while (e) {
      const s = getComputedStyle(e)
      if (s.backgroundImage !== 'none' || /^(IMG|VIDEO|PICTURE|SVG)$/i.test(e.tagName)) return 'image'
      if (s.backgroundColor !== 'rgba(0, 0, 0, 0)') return s.backgroundColor
      e = e.parentElement || e.getRootNode().host
    }
    return 'none'
  }
  const bands = []
  for (let y = 50, last; y < H(); y += 100) {
    const now = `edge ${behind(12, y)} · centre ${behind(vw / 2, y)}`
    if (now !== last) bands.push(`${y}px  ${now}`)
    last = now
  }
  window.scrollTo(0, 0)

  return {
    url: location.href,
    title: document.title,
    width: vw,
    height: H(),
    colourByArea: top(m.bg, 14),
    textColour: top(m.text, 8),
    type: top(m.type, 14),
    headings: uniq(
      headings.map(e => {
        const s = getComputedStyle(e)
        return `${e.tagName} ${s.fontFamily.split(',')[0]} ${s.fontWeight} ${s.fontSize}/${s.lineHeight} ${s.color} ${s.textAlign}`
      }),
    ),
    radius: top(m.radius),
    shadow: top(m.shadow, 5),
    border: top(m.border, 6),
    buttons: uniq(
      all.filter(isButton).map(e => {
        const s = getComputedStyle(e)
        return `bg ${s.backgroundColor} · text ${s.color} · radius ${s.borderRadius} · h${Math.round(e.getBoundingClientRect().height)} · ${s.fontWeight} ${s.fontSize} · border ${s.border}`
      }),
    ),
    bands,
    bandPadding: top(m.bandPad, 6),
    maxWidth: top(m.maxWidth, 5),
    gap: top(m.gap, 8),
    motion: top(m.motion, 5),
    images: all
      .filter(e => e.tagName === 'IMG' && e.getBoundingClientRect().width > 150)
      .map(e => {
        const r = e.getBoundingClientRect()
        return `${Math.round(r.width)}×${Math.round(r.height)} radius ${getComputedStyle(e).borderTopLeftRadius} ${(e.currentSrc || '').split('/').pop().split('?')[0].slice(0, 48)}`
      })
      .slice(0, 25),
    headingText: uniq(
      headings.map(e => `${e.tagName}: ${clean(e.textContent)}`).filter(t => t.length > 5),
      30,
    ),
    buttonText: uniq(
      all
        .filter(isButton)
        .map(e => clean(e.textContent))
        .filter(t => t && t.length < 50),
      30,
    ),
    customElements: top(m.tags, 30),
    links: uniq(
      [...document.querySelectorAll('a[href]')]
        .map(a => a.href.split('#')[0])
        .filter(h => h.startsWith(location.origin) && h !== location.href),
      60,
    ),
  }
}

// Installed Chrome in a visible window: baloise.be answers 406 to the headless shell, and
// helvetia.de does not render its components in any headless browser.
const browser = await chromium.launch({
  channel: 'chrome',
  headless: false,
  args: ['--disable-blink-features=AutomationControlled'],
})
const page = await browser.newPage({ viewport: { width, height: 900 } })
for (const url of urls) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 })
  // Usercentrics (shadow root, loads late) or the style guide's own notice; hiding by CSS leaves the backdrop.
  await page
    .getByRole('button', { name: /Alles afwijzen|Alle ablehnen|Hinweis schliessen/ })
    .click({ timeout: 10000 })
    .catch(() => console.log('no cookie dialog found'))
  await page
    .locator('h1')
    .first()
    .waitFor({ timeout: 15000 })
    .catch(() => console.log('no h1 after 15s'))
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {})
  const profile = await page.evaluate(measure)
  const name =
    new URL(profile.url).hostname.replace(/^www\./, '').split('.')[0] +
    '-' +
    (new URL(profile.url).pathname.split('/').filter(Boolean).pop() || 'home').replace(/\.html$/, '')
  const base = resolve(out, `${name}-${width}`)
  writeFileSync(`${base}.json`, JSON.stringify(profile, null, 2))
  for (let n = 0; n < 6 && n * 1600 < profile.height; n++) {
    await page.screenshot({
      path: `${base}-${n + 1}.png`,
      fullPage: true,
      clip: { x: 0, y: n * 1600, width, height: Math.min(1600, profile.height - n * 1600) },
    })
  }
  console.log(`\n=== ${profile.url}  →  ${base}-*.png`)
  for (const [key, value] of Object.entries(profile)) {
    if (key === 'url') continue
    console.log(Array.isArray(value) ? `${key}:\n  ${value.join('\n  ')}` : `${key}: ${value}`)
  }
}
await browser.close()
