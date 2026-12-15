import {
  DsCard,
  DsCardActions,
  DsCardContent,
  DsCardHeader,
  DsCardSubtitle,
  DsCardTitle,
  expect,
  expectSameComputedStyle,
  surfaceFlag,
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

    test('should rename the link when the card title text changes', async ({ page }) => {
      await page.mount(`
        <ds-card href="/target">
          <ds-card-title>Old title</ds-card-title>
        </ds-card>
      `)
      await expect(page.getByRole('link', { name: 'Old title' })).toBeVisible()

      await page.locator('ds-card-title').evaluate(el => (el.textContent = 'New title'))

      await expect(page.getByRole('link', { name: 'New title' })).toBeVisible()
    })

    test('should warn once when the link has no name source', async ({ page }) => {
      const warnings: string[] = []
      page.on('console', msg => {
        if (msg.type() === 'warning' && msg.text().includes('[ds-card]')) warnings.push(msg.text())
      })

      await page.mount(`<ds-card href="/target"><ds-card-content>Content</ds-card-content></ds-card>`)

      await expect.poll(() => warnings.length).toBe(1)
      expect(warnings[0]).toContain('a11yLabel')
    })

    test('should not warn when the card title names the link', async ({ page }) => {
      const warnings: string[] = []
      page.on('console', msg => {
        if (msg.type() === 'warning' && msg.text().includes('[ds-card]')) warnings.push(msg.text())
      })

      await page.mount(`<ds-card href="/target"><ds-card-title>My Title</ds-card-title></ds-card>`)
      await expect(page.getByRole('link', { name: 'My Title' })).toBeVisible()
      await page.waitForChanges()

      expect(warnings).toHaveLength(0)
    })

    test('should not warn when a11yLabel names the link', async ({ page }) => {
      const warnings: string[] = []
      page.on('console', msg => {
        if (msg.type() === 'warning' && msg.text().includes('[ds-card]')) warnings.push(msg.text())
      })

      await page.mount(
        `<ds-card href="/target" a-1-1y-label="Open offer"><ds-card-content>Content</ds-card-content></ds-card>`,
      )
      await expect(page.getByRole('link', { name: 'Open offer' })).toBeVisible()
      await page.waitForChanges()

      expect(warnings).toHaveLength(0)
    })

    test('should not warn without href', async ({ page }) => {
      const warnings: string[] = []
      page.on('console', msg => {
        if (msg.type() === 'warning' && msg.text().includes('[ds-card]')) warnings.push(msg.text())
      })

      await page.mount(`<ds-card><ds-card-content>Content</ds-card-content></ds-card>`)
      await page.waitForChanges()

      expect(warnings).toHaveLength(0)
    })

    test('should warn when the card title is blank', async ({ page }) => {
      const warnings: string[] = []
      page.on('console', msg => {
        if (msg.type() === 'warning' && msg.text().includes('[ds-card]')) warnings.push(msg.text())
      })

      await page.mount(`<ds-card href="/target"><ds-card-title>   </ds-card-title></ds-card>`)

      await expect.poll(() => warnings.length).toBe(1)
    })

    test('should rename the link when a nested title text node changes', async ({ page }) => {
      await page.mount(`
        <ds-card href="/target">
          <ds-card-title><span>Old title</span></ds-card-title>
        </ds-card>
      `)
      await expect(page.getByRole('link', { name: 'Old title' })).toBeVisible()

      await page.locator('ds-card-title span').evaluate(el => ((el.firstChild as Text).data = 'New title'))

      await expect(page.getByRole('link', { name: 'New title' })).toBeVisible()
    })

    test('should name the link when the title is added after mount', async ({ page }) => {
      await page.mount(`<ds-card href="/target"><ds-card-content>Content</ds-card-content></ds-card>`)

      await page.locator('ds-card').evaluate(el => {
        const title = document.createElement('ds-card-title')
        title.textContent = 'Late title'
        el.prepend(title)
      })

      await expect(page.getByRole('link', { name: 'Late title' })).toBeVisible()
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

const BUTTON = ['--_button-color-text', '--_button-color-background', '--_button-color-border']

test.describe('inverted surface', () => {
  test('should give slotted DS components their inverted look on the primary card', async ({ page }) => {
    await page.mount(`
      <ds-card color="primary"><ds-button id="auto" color="secondary">A</ds-button></ds-card>
      <ds-card inverted><span id="inverted">A</span></ds-card>
      <ds-button id="ref" color="secondary" inverted>A</ds-button>
    `)

    await expect.poll(() => surfaceFlag(page.locator('#auto'))).toBe('inverted')
    await expect.poll(() => surfaceFlag(page.locator('#inverted'))).toBe('inverted')
    await expectSameComputedStyle(page.locator('#auto'), page.locator('#ref'), BUTTON)
  })

  test('should reset the white cards inside a dark surface', async ({ page }) => {
    await page.mount(`
      <ds-notification>
        <ds-card><span id="default">A</span></ds-card>
        <ds-card color="dashed"><span id="dashed">A</span></ds-card>
      </ds-notification>
    `)

    await expect.poll(() => surfaceFlag(page.locator('#default'))).toBe('default')
    await expect.poll(() => surfaceFlag(page.locator('#dashed'))).toBe('default')
  })

  test('should give a light card nested in a primary card its own colors', async ({ page }) => {
    await page.mount(`
      <ds-card color="primary"><ds-card id="nested"><span id="c">A</span></ds-card></ds-card>
      <ds-card id="ref"></ds-card>
    `)

    await expect.poll(() => surfaceFlag(page.locator('#c'))).toBe('default')
    // the card paints on its inner #card element, not the host
    await expectSameComputedStyle(page.locator('#nested #card'), page.locator('#ref #card'), [
      'background-color',
      'color',
      'border-top-color',
    ])
  })

  test('should set the flag on the .ds-card class too', async ({ page }) => {
    await page.mount(`
      <div class="ds-card is-primary"><span id="dark">A</span></div>
      <div class="ds-card"><span id="light">A</span></div>
    `)

    await expect.poll(() => surfaceFlag(page.locator('#dark'))).toBe('inverted')
    await expect.poll(() => surfaceFlag(page.locator('#light'))).toBe('default')
  })
})

const COLORED = ['grey', 'red', 'red-dark', 'green', 'green-dark', 'purple', 'purple-dark', 'yellow', 'yellow-dark']

test.describe('colored surface', () => {
  for (const color of COLORED) {
    test(`should make the ${color} card a colored surface`, async ({ page }) => {
      await page.mount(`<ds-card color="${color}"><span id="c">A</span></ds-card>`)

      await expect.poll(() => surfaceFlag(page.locator('#c'))).toBe('colored')
    })
  }

  test('should set the colored surface on the .ds-card class too', async ({ page }) => {
    await page.mount(`<div class="ds-card is-red"><span id="c">A</span></div>`)

    await expect.poll(() => surfaceFlag(page.locator('#c'))).toBe('colored')
  })

  test('should turn the separators primary on a colored card', async ({ page }) => {
    await page.mount(`
      <ds-card color="red">
        <ds-divider id="divider"></ds-divider>
        <ds-divider id="divider-secondary" color="secondary"></ds-divider>
        <ds-list><ds-item id="colored-item">A</ds-item></ds-list>
        <ul class="ds-list"><li class="ds-item" id="css-item">A</li></ul>
        <ds-accordion-list id="row"><div slot="summary">A</div><div slot="content">B</div></ds-accordion-list>
      </ds-card>
      <ds-divider id="ref-primary" color="primary"></ds-divider>
      <ds-divider id="ref-secondary" color="secondary"></ds-divider>
      <ds-list><ds-item id="plain-item">A</ds-item></ds-list>
    `)
    const primary = await page
      .locator('#ref-primary')
      .evaluate(el => getComputedStyle(el).getPropertyValue('--_divider-color').trim())
    const read = (id: string, prop: string) =>
      page.locator(id).evaluate((el, p) => getComputedStyle(el).getPropertyValue(p).trim(), prop)

    await expect.poll(() => read('#divider', '--_divider-color')).toBe(primary)
    await expect.poll(() => read('#colored-item', '--_list-item-border-color')).toBe(primary)
    await expect.poll(() => read('#css-item', '--_list-item-border-color')).toBe(primary)
    await expect.poll(() => read('#row', '--_accordion-list-color-border-base')).toBe(primary)
    // explicit colors and the plain page keep their own
    await expectSameComputedStyle(page.locator('#divider-secondary'), page.locator('#ref-secondary'), [
      '--_divider-color',
    ])
    await expect.poll(() => read('#plain-item', '--_list-item-border-color')).not.toBe(primary)
  })

  test('should keep the default look in a white card inside a colored card', async ({ page }) => {
    await page.mount(`<ds-card color="green"><ds-card><span id="c">A</span></ds-card></ds-card>`)

    await expect.poll(() => surfaceFlag(page.locator('#c'))).toBe('default')
  })

  test('should give the inverted look to a primary card inside a colored card', async ({ page }) => {
    await page.mount(`<ds-card color="green"><ds-card color="primary"><span id="c">A</span></ds-card></ds-card>`)

    await expect.poll(() => surfaceFlag(page.locator('#c'))).toBe('inverted')
  })
})
