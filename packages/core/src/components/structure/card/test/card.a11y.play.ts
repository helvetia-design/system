import { expect, test } from '@helvetia-design/playwright'

test('basic', async ({ page, a11y }) => {
  await page.mount(`
    <ds-card>
      <ds-card-header>
        <ds-card-title>Heading</ds-card-title>
        <ds-close></ds-close>
      </ds-card-header>
      <ds-card-content>
        Lorem ipsum dolor sit amet consectetur adipisicing elit. Recusandae vero architecto rerum sed non eum qui
        odio sint! Sunt ad numquam ducimus aut minus nihil, officiis quidem eum inventore eos?
      </ds-card-content>
      <ds-card-actions>
        <ds-button color="secondary">Button</ds-button>
        <ds-button>Button</ds-button>
      </ds-card-actions>
    </ds-card>`)
  await a11y('ds-card')
})

test('link', async ({ page, a11y }) => {
  await page.mount(`
    <ds-card href="/target">
      <ds-card-header>
        <ds-card-title>Heading</ds-card-title>
      </ds-card-header>
      <ds-card-content>Lorem ipsum dolor sit amet.</ds-card-content>
      <ds-card-actions>
        <ds-button>Button</ds-button>
      </ds-card-actions>
    </ds-card>`)
  await a11y('ds-card')
})

test('css-basic', async ({ page, a11y }) => {
  await page.mount(`
    <article class="card">
      <header class="card-header">
        <h3 class="title">Header</h3>
        <ds-close></ds-close>
      </header>
      <div class="card-content">
        Lorem ipsum dolor sit amet consectetur adipisicing elit. Recusandae vero architecto rerum sed non eum qui
        odio sint! Sunt ad numquam ducimus aut minus nihil, officiis quidem eum inventore eos?
      </div>
      <footer class="card-actions">
        <button class="button is-secondary">Button</button>
        <button class="button">Button</button>
      </footer>
    </article>`)
  await a11y('article')
})

test.describe('colors', () => {
  const COLORS = [
    '',
    'primary',
    'grey',
    'dashed',
    'red',
    'yellow',
    'purple',
    'green',
    'red-dark',
    'yellow-dark',
    'purple-dark',
    'green-dark',
  ] as const
  COLORS.forEach(color => {
    test(color, async ({ page, a11y }) => {
      await page.mount(`<ds-card color="${color}">
        <ds-card-header>
          <ds-card-title>${color}</ds-card-title>
        </ds-card-header>
      </ds-card>`)
      await a11y(`ds-card`)
    })
  })
})

// S4: wide image teasers step 75% / 50% on the card's own width (@container), not the viewport
const noHorizontalScroll = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth

const TEASER = (variant: string) => `
  <ds-card image-teaser="${variant}">
    <img slot="picture" src="/assets/images/placeholder.png" alt="Family on a hike" />
    <ds-card-header><ds-card-title>Image teaser ${variant}</ds-card-title></ds-card-header>
    <ds-card-content>Lorem ipsum dolor sit amet consectetur, adipisicing elit. Atque ipsum laudantium earum.</ds-card-content>
    <ds-card-actions><ds-button>Learn more</ds-button></ds-card-actions>
  </ds-card>`

test.describe('1.4.10 reflow at 320 px', () => {
  test.use({ viewport: { width: 320, height: 640 } })

  // axe scoped to the teasers: the page's demo <ds-toggle dense> (lines 51, 174) has no label
  test('card page reflows and the CSS image teasers are axe-clean', async ({ page, a11y }) => {
    await page.goto('/components/structure/card/test/card.style.html')
    expect(await page.evaluate(noHorizontalScroll)).toBe(true)
    await a11y('[data-testid="image-teaser"]')
  })

  for (const variant of ['wide-left', 'wide-center', 'wide-right']) {
    test(`image teaser ${variant} reflows and is axe-clean`, async ({ page, a11y }) => {
      await page.mount(`<main class="ds-container">${TEASER(variant)}</main>`)
      expect(await page.evaluate(noHorizontalScroll)).toBe(true)
      await a11y('ds-card')
    })
  }
})

test.describe('image teaser when the container layout switches', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  for (const width of [320, 600, 900, 1100]) {
    test(`content stays visible, unclipped and in DOM order at container ${width}px`, async ({ page, a11y }) => {
      await page.mount(`<div style="width:${width}px">${TEASER('wide-left')}</div>`)
      const [img, title, button] = await Promise.all(
        ['img', 'ds-card-title', 'ds-button'].map(sel => page.locator(`ds-card ${sel}`).boundingBox()),
      )
      for (const [name, box] of Object.entries({ img, title, button })) {
        expect(box, `${name} rendered`).not.toBeNull()
        expect(box!.width * box!.height, `${name} not collapsed`).toBeGreaterThan(0)
        expect(box!.x + box!.width, `${name} inside the ${width}px container`).toBeLessThanOrEqual(width + 1)
      }
      expect(title!.y, 'title below the picture').toBeGreaterThanOrEqual(img!.y)
      expect(button!.y, 'action below the title').toBeGreaterThan(title!.y)
      await a11y('ds-card')
    })
  }
})

test.describe('badge + label slots', () => {
  const CARD = (attrs = '') => `
    <ds-card ${attrs}>
      <ds-badge slot="badge" size="sm" value="3" label="3 new"></ds-badge>
      <ds-status-label slot="label" color="success" icon="check">Bestseller</ds-status-label>
      <ds-card-header><ds-card-title>Heading</ds-card-title></ds-card-header>
      <ds-card-content>Body</ds-card-content>
    </ds-card>`

  ;(['left', 'center', 'right'] as const).forEach(pos => {
    test(`axe: label ${pos}`, async ({ page, a11y }) => {
      await page.mount(CARD(`label-position="${pos}"`))
      await a11y('ds-card')
    })
  })

  test('axe: tag in label slot', async ({ page, a11y }) => {
    await page.mount(
      `<ds-card><ds-tag slot="label" color="purple-light">Gut zu wissen</ds-tag><ds-card-content>Body</ds-card-content></ds-card>`,
    )
    await a11y('ds-card')
  })

  test('reading order: label, content, badge (1.3.2)', async ({ page }) => {
    // Light DOM order differs on purpose; the shadow slots decide the order.
    await page.mount(CARD())
    const text = (await page.locator('ds-card').ariaSnapshot()).replace(/\s+/g, ' ')

    expect(text.indexOf('Bestseller')).toBeLessThan(text.indexOf('Heading'))
    expect(text.indexOf('Heading')).toBeLessThan(text.indexOf('3 new'))
  })

  test('href: link name stays the title, badge/label not in it', async ({ page, a11y }) => {
    await page.mount(CARD('href="#x"'))

    await expect(page.getByRole('link')).toHaveAccessibleName('Heading')
    await a11y('ds-card')
  })
})

// Primary is a dark surface: slotted DS components without `inverted` must still pass contrast
test('primary surface with plain children', async ({ page, a11y }) => {
  await page.mount(`
    <ds-card color="primary">
      <ds-card-header>
        <ds-card-title>Heading</ds-card-title>
        <ds-card-subtitle>Subtitle</ds-card-subtitle>
        <ds-close></ds-close>
      </ds-card-header>
      <ds-card-content>
        <ds-text>Text with <a class="ds-link" href="#x">a link</a>.</ds-text>
        <ds-tag>Tag</ds-tag>
        <ds-text invalid>Invalid text</ds-text>
      </ds-card-content>
      <ds-card-actions>
        <ds-button color="secondary">Button</ds-button>
        <ds-button color="tertiary">Button</ds-button>
        <ds-button>Button</ds-button>
      </ds-card-actions>
    </ds-card>`)
  await a11y('ds-card')
})
