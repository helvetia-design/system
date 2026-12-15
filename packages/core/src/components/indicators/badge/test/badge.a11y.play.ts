import { DsBadge, expect, test } from '@helvetia-design/playwright'

const COLORS = [
  'danger',
  'info',
  'success',
  'warning',
  'primary',
  'purple',
  'red',
  'yellow',
  'green',
  'light-blue',
  'disabled',
  'invalid',
  'done',
] as const
const SIZES = ['xs', 'sm', 'base', 'lg'] as const

test.describe('axe', () => {
  test('dot', async ({ page, a11y }) => {
    await page.mount(`<ds-badge></ds-badge>`)
    await a11y('ds-badge')
  })

  SIZES.forEach(size => {
    test.describe(`size ${size}`, () => {
      COLORS.forEach(color => {
        test(color, async ({ page, a11y }) => {
          await page.mount(`<ds-badge size="${size}" color="${color}" value="42" label="42 new"></ds-badge>`)
          await a11y('ds-badge')
        })
      })

      test('icon', async ({ page, a11y }) => {
        await page.mount(`<ds-badge size="${size}" icon="bell" label="Alert"></ds-badge>`)
        await a11y('ds-badge')
      })
    })
  })

  // Without a label the visible number is the content, so axe measures its contrast directly.
  test.describe('number without label', () => {
    COLORS.forEach(color => {
      test(color, async ({ page, a11y }) => {
        await page.mount(`<ds-badge size="xs" color="${color}" value="3"></ds-badge>`)
        await a11y('ds-badge')
      })
    })
  })

  test('max 99+', async ({ page, a11y }) => {
    await page.mount(`<ds-badge value="150" label="150 unread messages"></ds-badge>`)
    await a11y('ds-badge')
  })

  test('forced colors', async ({ page, a11y }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.mount(`<ds-badge value="3" label="3 new"></ds-badge>`)
    await a11y('ds-badge')
  })
})

test.describe('semantics', () => {
  test('label set: only the label is read, the number is hidden', async ({ page }) => {
    await page.mount(`<ds-badge value="3" label="3 unread messages"></ds-badge>`)
    const badge = new DsBadge(page.locator('ds-badge'))

    await badge.assertScreenReaderText('3 unread messages')
    await badge.assertVisibleTextHiddenFromAt()
    await expect(page.locator('ds-badge')).toMatchAriaSnapshot('- text: 3 unread messages')
  })

  test('max: 150 shows "99+", AT reads the label', async ({ page }) => {
    await page.mount(`<ds-badge value="150" label="150 unread messages"></ds-badge>`)
    const badge = new DsBadge(page.locator('ds-badge'))

    await badge.assertToContainText('99+')
    await expect(page.locator('ds-badge')).toMatchAriaSnapshot('- text: 150 unread messages')
  })

  test('no label: the visible number is the content', async ({ page }) => {
    await page.mount(`<ds-badge value="150"></ds-badge>`)

    await expect(page.locator('ds-badge')).toMatchAriaSnapshot('- text: 99+')
  })

  test('dot and icon without label are hidden from AT', async ({ page }) => {
    await page.mount(`<p>x<ds-badge id="dot"></ds-badge><ds-badge id="icon" icon="bell"></ds-badge></p>`)

    await expect(page.locator('#dot [part="badge"]')).toHaveAttribute('aria-hidden', 'true')
    await expect(page.locator('#icon [part="badge"]')).toHaveAttribute('aria-hidden', 'true')
    await expect(page.locator('p')).toMatchAriaSnapshot('- paragraph: x')
  })

  test('no role, no live region, not focusable', async ({ page }) => {
    await page.mount(`<button>before</button><ds-badge value="3" label="3 new"></ds-badge><button>after</button>`)
    const host = page.locator('ds-badge')

    await expect(host).not.toHaveAttribute('role', /.*/)
    await expect(host).not.toHaveAttribute('aria-live', /.*/)
    await expect(host.locator('[aria-live], [role="status"]')).toHaveCount(0)
    await page.getByRole('button', { name: 'before' }).focus()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'after' })).toBeFocused()
  })

  test('done step without value shows a hidden check, label carries the state', async ({ page }) => {
    await page.mount(`<ds-badge color="done" label="Step 1, completed"></ds-badge>`)

    await expect(page.locator('ds-badge [part="icon"]')).toHaveAttribute('aria-hidden', 'true')
    await expect(page.locator('ds-badge')).toMatchAriaSnapshot('- text: Step 1, completed')
  })
})

test.describe('motion', () => {
  test('pulse is finite, ≤ 5 s total (2.2.2)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.mount(`<ds-badge pulse></ds-badge>`)
    const style = await page.locator('ds-badge').evaluate(el => {
      // The pulse is a ring on the host's ::after.
      const s = getComputedStyle(el, '::after')
      return { name: s.animationName, duration: s.animationDuration, count: s.animationIterationCount }
    })

    expect(style.name).not.toBe('none')
    expect(style.count).not.toBe('infinite')
    expect(parseFloat(style.duration) * Number(style.count)).toBeLessThanOrEqual(5)
  })

  test('no pulse under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.mount(`<ds-badge pulse></ds-badge>`)

    const name = await page.locator('ds-badge').evaluate(el => getComputedStyle(el, '::after').animationName)
    expect(name).toBe('none')
  })
})

test.describe('forced colors', () => {
  test.beforeEach(async ({ page }) => page.emulateMedia({ forcedColors: 'active' }))

  test('dot stays visible with a system-color fill', async ({ page }) => {
    await page.mount(`<ds-badge size="xs"></ds-badge>`)
    const host = page.locator('ds-badge')
    const box = await host.boundingBox()

    expect(box!.width).toBeGreaterThan(0)
    expect(box!.height).toBeGreaterThan(0)
    await expect(host).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  })

  test('number badge: text and fill differ', async ({ page }) => {
    await page.mount(`<ds-badge value="3" label="3 new"></ds-badge>`)
    const { bg, fg } = await page
      .locator('ds-badge')
      .evaluate(el => ({ bg: getComputedStyle(el).backgroundColor, fg: getComputedStyle(el).color }))

    expect(bg).not.toBe('rgba(0, 0, 0, 0)')
    expect(fg).not.toBe(bg)
  })
})

// Pulse iterations and `none` under reduce (2.2.2) are covered by badge.component.play.ts › motion.
test('pulse under reduced motion', async ({ page, a11y }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.mount(`<ds-badge pulse>1</ds-badge>`)
  await a11y('ds-badge')
})
