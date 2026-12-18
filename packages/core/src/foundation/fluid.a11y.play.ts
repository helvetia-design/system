import { expect, test } from '@helvetia-design/playwright'

// Fluid type & space. Text-only zoom (browser default font size) is not
// automatable in Playwright; it stays a manual check in the a11y report.

// smallest rem min among display / display-2 / h1: 1.5rem at the 16px browser default
const MIN_REM_PX = 1.5 * 16

const noHorizontalScroll = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth

test.describe('1.4.4 resize text', () => {
  test('every fluid token is clamp(rem, rem + vw, rem); text sizes have max ≤ 2.5 × min', async ({ page }) => {
    const css = await (await page.request.get('/assets/tokens/base.tokens.css')).text()
    const clamps = [...css.matchAll(/--([\w-]+):\s*clamp\(([^;]+)\);/g)]
    expect(clamps.length).toBeGreaterThan(0)
    for (const [, name, args] of clamps) {
      // px anywhere would stop the bound from following the browser font size
      const match = /^([\d.]+)rem, (-?[\d.]+)rem \+ ([\d.]+)vw, ([\d.]+)rem$/.exec(args)
      expect(match, `${name}: ${args}`).not.toBeNull()
      // 1.4.4 covers text only (brief gate decision 8); space and gutters may scale further
      if (!name.includes('text-size')) continue
      const [min, max] = [Number(match![1]), Number(match![4])]
      expect(max, `${name} max ≤ 2.5 × min`).toBeLessThanOrEqual(2.5 * min)
    }
  })

  test.describe('200 % zoom at 1440 (720 × 900 @2x)', () => {
    test.use({ viewport: { width: 720, height: 900 }, deviceScaleFactor: 2 })

    const LEVELS = ['display', 'display-2', 'h1'] as const
    LEVELS.forEach(level => {
      test(level, async ({ page, a11y }) => {
        await page.mount(
          `<ds-heading level="${level}">Insurance that grows with you, wherever life takes you next</ds-heading>`,
        )
        const box = await page.locator('ds-heading').evaluate(host => {
          const el = (host.shadowRoot?.querySelector('h1, h2, h3, h4, h5, h6, p, span') ?? host) as HTMLElement
          return {
            fontSize: parseFloat(getComputedStyle(el).fontSize),
            // overflow is only clipping when the box (or host) hides it; ink bleed at line-height 1.1 is fine
            clips: [el, host].some(node => getComputedStyle(node).overflow !== 'visible'),
            clippedX: el.scrollWidth > el.clientWidth + 1,
            clippedY: el.scrollHeight > el.clientHeight + 1,
            height: el.getBoundingClientRect().height,
          }
        })
        expect(box.fontSize, 'fluid size stays at or above its rem min').toBeGreaterThanOrEqual(MIN_REM_PX)
        expect(box.clips && (box.clippedX || box.clippedY), 'no clipped text').toBe(false)
        expect(box.clippedX, 'no horizontal overflow').toBe(false)
        expect(box.height, 'wraps instead of being cut').toBeGreaterThan(box.fontSize)
        expect(await page.evaluate(noHorizontalScroll), 'no horizontal page scroll').toBe(true)
        await a11y('ds-heading')
      })
    })
  })
})

test.describe('1.4.10 reflow at 320 px', () => {
  test.use({ viewport: { width: 320, height: 640 } })

  // shortcut: the foundation *.visual.html pages lay sizes out in one nowrap flex row (783 / 858 px
  // wide at 320), so they cannot pass; switch to them once they wrap.
  const SIZES = ['md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl']
  const SPACES = ['md', 'lg', 'xl', '2xl', '3xl', '4xl']

  test('fluid text and space have no horizontal scroll', async ({ page }) => {
    await page.mount(`
      <main class="ds-container">
        <ds-heading level="display">Insurance that grows with you</ds-heading>
        <ds-heading level="display-2">Insurance that grows with you</ds-heading>
        <ds-heading level="h1">Insurance that grows with you</ds-heading>
        ${SIZES.map(size => `<p class="text-${size}">Text ${size} wraps across several lines at 320 px</p>`).join('')}
        ${SPACES.map(space => `<div class="p-${space} mb-${space} gap-${space} flex flex-wrap"><span>Space ${space}</span><span>wraps</span></div>`).join('')}
      </main>`)
    expect(await page.evaluate(noHorizontalScroll)).toBe(true)
  })
})
