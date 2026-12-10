import {
  DsCard,
  DsCardActions,
  DsCardContent,
  DsCardHeader,
  DsCardSubtitle,
  DsCardTitle,
  expect,
  test,
} from '@helvetia-design/playwright'

test.describe('component', () => {
  test('should render ds-card with default slot', async ({ page }) => {
    await page.mount(`
      <ds-card>Card content</ds-card>
    `)

    const dsCard = new DsCard(page.locator('ds-card'))

    await dsCard.assertToBeVisible()
    await dsCard.assertToContainText('Card content')
  })

  test('should render ds-card-title', async ({ page }) => {
    await page.mount(`
      <ds-card>
        <ds-card-title>My Title</ds-card-title>
      </ds-card>
    `)

    const dsCardTitle = new DsCardTitle(page.locator('ds-card-title'))

    await dsCardTitle.assertToBeVisible()
    await dsCardTitle.assertToContainText('My Title')
  })

  test('should render ds-card-subtitle', async ({ page }) => {
    await page.mount(`
      <ds-card>
        <ds-card-subtitle>My Subtitle</ds-card-subtitle>
      </ds-card>
    `)

    const dsCardSubtitle = new DsCardSubtitle(page.locator('ds-card-subtitle'))

    await dsCardSubtitle.assertToBeVisible()
    await dsCardSubtitle.assertToContainText('My Subtitle')
  })

  test('should render ds-card-content', async ({ page }) => {
    await page.mount(`
      <ds-card>
        <ds-card-content>My Content</ds-card-content>
      </ds-card>
    `)

    const dsCardContent = new DsCardContent(page.locator('ds-card-content'))

    await dsCardContent.assertToBeVisible()
    await dsCardContent.assertToContainText('My Content')
  })

  test('should render ds-card-actions', async ({ page }) => {
    await page.mount(`
      <ds-card>
        <ds-card-actions>
          <ds-button>OK</ds-button>
        </ds-card-actions>
      </ds-card>
    `)

    const dsCardActions = new DsCardActions(page.locator('ds-card-actions'))

    await dsCardActions.assertToBeVisible()
    await expect(page.locator('ds-card-actions')).not.toHaveAttribute('role', /.+/)
  })

  test('should render ds-card-header', async ({ page }) => {
    await page.mount(`
      <ds-card>
        <ds-card-header>My Header</ds-card-header>
      </ds-card>
    `)

    const dsCardHeader = new DsCardHeader(page.locator('ds-card-header'))

    await dsCardHeader.assertToBeVisible()
    await dsCardHeader.assertToContainText('My Header')
    await expect(page.locator('ds-card-header')).not.toHaveAttribute('role', /.+/)
  })

  test('should apply the wide teaser class for image-teaser wide-left', async ({ page }) => {
    await page.mount(`<ds-card image-teaser="wide-left">Card content</ds-card>`)

    await expect(page.locator('ds-card')).toHaveClass(/is-image-teaser-wide-left/)
  })

  test('should apply the color class for a valid color', async ({ page }) => {
    await page.mount(`<ds-card color="yellow">Card content</ds-card>`)

    await expect(page.locator('ds-card')).toHaveClass(/(^|\s)is-yellow(\s|$)/)
  })

  test('should apply the primary class when inverted', async ({ page }) => {
    await page.mount(`<ds-card color="yellow" inverted>Card content</ds-card>`)

    await expect(page.locator('ds-card')).toHaveClass(/(^|\s)is-primary(\s|$)/)
  })

  test('should apply the primary class when inverted without a color', async ({ page }) => {
    await page.mount(`<ds-card inverted>Card content</ds-card>`)

    await expect(page.locator('ds-card')).toHaveClass(/(^|\s)is-primary(\s|$)/)
  })

  test('should not render landmark roles in header and actions', async ({ page }) => {
    await page.mount(`
      <ds-card>
        <ds-card-header>Header</ds-card-header>
        <ds-card-actions><ds-button>OK</ds-button></ds-card-actions>
      </ds-card>
    `)

    await expect(page.locator('ds-card-header')).not.toHaveAttribute('role', /.+/)
    await expect(page.locator('ds-card-actions')).not.toHaveAttribute('role', /.+/)
    await expect(page.getByRole('banner')).toHaveCount(0)
    await expect(page.getByRole('contentinfo')).toHaveCount(0)
  })

  test('should expose title and subtitle parts', async ({ page }) => {
    await page.mount(`
      <ds-card>
        <ds-card-title>T</ds-card-title>
        <ds-card-subtitle>S</ds-card-subtitle>
      </ds-card>
    `)

    await expect(page.locator('ds-card-title [part="card-title"]')).toHaveCount(1)
    await expect(page.locator('ds-card-subtitle [part="card-subtitle"]')).toHaveCount(1)
  })

  test('should style the bold and inverted subtitle', async ({ page }) => {
    await page.mount(`
      <ds-card>
        <ds-card-subtitle>Plain</ds-card-subtitle>
        <ds-card-subtitle bold inverted>Strong</ds-card-subtitle>
      </ds-card>
    `)

    const part = (n: number) => page.locator('ds-card-subtitle').nth(n).locator('[part="card-subtitle"]')
    const read = (n: number) => part(n).evaluate(el => getComputedStyle(el))
    const plain = await read(0)
    const strong = await read(1)
    expect(strong.fontWeight).not.toBe(plain.fontWeight)
    expect(strong.color).not.toBe(plain.color)
  })

  test('should drop unknown colors', async ({ page }) => {
    await page.mount(`<ds-card color="purple-3">Card content</ds-card>`)

    await expect(page.locator('ds-card')).not.toHaveClass(/is-purple/)
  })

  test.describe('link', () => {
    test('should not render a link without href', async ({ page }) => {
      await page.mount(`<ds-card clickable>Card content</ds-card>`)

      await expect(page.locator('ds-card #link')).toHaveCount(0)
    })

    test('should render a link named after the card title', async ({ page }) => {
      await page.mount(`
        <ds-card href="/target" target="_blank" rel="noopener">
          <ds-card-header>
            <ds-card-title>My Title</ds-card-title>
          </ds-card-header>
        </ds-card>
      `)

      const link = page.getByRole('link', { name: 'My Title' })
      await expect(link).toHaveAttribute('href', '/target')
      await expect(link).toHaveAttribute('target', '_blank')
      await expect(link).toHaveAttribute('rel', 'noopener')
      await expect(page.locator('ds-card')).toHaveClass(/is-clickable/)
    })

    test('should prefer a11yLabel over the card title', async ({ page }) => {
      await page.mount(`
        <ds-card href="/target" a-1-1y-label="Open offer">
          <ds-card-title>My Title</ds-card-title>
        </ds-card>
      `)

      await expect(page.getByRole('link', { name: 'Open offer' })).toBeVisible()
    })

    test('should be reachable with the Tab key', async ({ page }) => {
      await page.mount(`
        <ds-card href="/target">
          <ds-card-title>My Title</ds-card-title>
        </ds-card>
      `)

      await page.keyboard.press('Tab')

      await expect(page.getByRole('link', { name: 'My Title' })).toBeFocused()
    })

    test('should keep action and header controls above the link', async ({ page }) => {
      await page.mount(`
        <ds-card href="/target">
          <ds-card-header>
            <ds-card-title>My Title</ds-card-title>
            <ds-close></ds-close>
          </ds-card-header>
          <ds-card-actions>
            <ds-button>OK</ds-button>
          </ds-card-actions>
        </ds-card>
      `)

      for (const selector of ['ds-button', 'ds-close']) {
        const box = await page.locator(selector).boundingBox()
        const hit = await page.evaluate(
          ([x, y]) => document.elementFromPoint(x, y)?.closest('ds-button, ds-close')?.tagName ?? null,
          [box!.x + box!.width / 2, box!.y + box!.height / 2],
        )
        expect(hit).toBe(selector.toUpperCase())
      }
    })
  })
})

test.describe('badge and label slots', () => {
  // seam 16
  test('slot="badge" is pinned to the top-right corner', async ({ page }) => {
    await page.mount(
      `<ds-card><ds-badge slot="badge" size="sm" value="3" label="3 new"></ds-badge><ds-card-content>Text</ds-card-content></ds-card>`,
    )

    await new DsCard(page.locator('ds-card')).assertBadgePinnedTopRight(page.locator('ds-badge'))
  })

  test('a first-child badge in the default slot is no longer positioned', async ({ page }) => {
    await page.mount(
      `<ds-card><ds-badge size="sm" value="3" label="3 new"></ds-badge><ds-card-content>Text</ds-card-content></ds-card>`,
    )

    await new DsCard(page.locator('ds-card')).assertBadgeNotPinned(page.locator('ds-badge'))
  })

  for (const position of ['left', 'center', 'right'] as const) {
    test(`slot="label" sits on the top edge at ${position}`, async ({ page }) => {
      await page.mount(
        `<div style="width: 400px"><ds-card label-position="${position}"><ds-status-label slot="label" color="success">Bestseller</ds-status-label><ds-card-content>Text</ds-card-content></ds-card></div>`,
      )

      await new DsCard(page.locator('ds-card')).assertLabelOnTopEdge(page.locator('ds-status-label'), position)
    })
  }

  test('slot="label" is left by default', async ({ page }) => {
    await page.mount(
      `<div style="width: 400px"><ds-card><ds-tag slot="label">Gut zu wissen</ds-tag><ds-card-content>Text</ds-card-content></ds-card></div>`,
    )

    await new DsCard(page.locator('ds-card')).assertLabelOnTopEdge(page.locator('ds-tag'), 'left')
  })
})
