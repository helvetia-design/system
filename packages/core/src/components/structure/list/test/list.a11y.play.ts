import { DsItem, expect, expectMinTargetSize, test } from '@helvetia-design/playwright'
import type { CDPSession, Locator } from '@playwright/test'

const ITEMS = `
  <ds-item label="Default item"></ds-item>
  <ds-item variant="link" label="Link item" href="#target"></ds-item>
  <ds-item variant="button" label="Button item"></ds-item>
`

const KEYBOARD_LIST = `
  <button id="before">Before</button>
  <ds-list>
    <ds-item label="Default item"></ds-item>
    <ds-item variant="link" label="Link item" href="#target"></ds-item>
    <ds-item variant="link" label="Disabled link" href="#disabled" disabled></ds-item>
    <ds-item variant="button" label="Button item"></ds-item>
    <ds-item variant="button" label="Disabled button" disabled></ds-item>
  </ds-list>
  <button id="after">After</button>
`

type AXNode = {
  nodeId: string
  parentId?: string
  role?: { value: string }
  ignored: boolean
}

// Real Chrome accessibility tree (flattened across shadow roots and slots) below a CSS selector.
async function axQuery(cdp: CDPSession, selector: string, role: string): Promise<AXNode[]> {
  const { root } = await cdp.send('DOM.getDocument', { depth: 0 })
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector })
  const { node } = await cdp.send('DOM.describeNode', { nodeId })
  const { nodes } = await cdp.send('Accessibility.queryAXTree', { backendNodeId: node.backendNodeId, role })
  return (nodes as AXNode[]).filter(n => !n.ignored)
}

type Rgba = [number, number, number, number]

function parseColors(value: string): Rgba[] {
  return [...value.matchAll(/rgba?\(([^)]+)\)/g)].map(([, inner]) => {
    const [r, g, b, a = 1] = inner
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map(Number)
    return [r, g, b, a]
  })
}

function blend([r, g, b, a]: Rgba, [br, bg, bb]: Rgba): Rgba {
  return [r * a + br * (1 - a), g * a + bg * (1 - a), b * a + bb * (1 - a), 1]
}

function luminance([r, g, b]: Rgba): number {
  const [lr, lg, lb] = [r, g, b].map(c => {
    const s = c / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb
}

function contrast(a: Rgba, b: Rgba): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const ringShadow = (target: Locator) => target.evaluate(el => getComputedStyle(el, '::before').boxShadow)

const WHITE: Rgba = [255, 255, 255, 1]

const backgroundLayers = (el: Locator) =>
  el.evaluate(start => {
    const layers: string[] = []
    for (let node: Element | null = start; node;) {
      layers.push(getComputedStyle(node).backgroundColor)
      const root = node.getRootNode()
      node = node.parentElement ?? (root instanceof ShadowRoot ? root.host : null)
    }
    return layers
  })

// Composites every background, across shadow roots, from the document down to the element over white.
async function surfaceColor(el: Locator): Promise<Rgba> {
  const layers = await backgroundLayers(el)
  return layers.reduceRight<Rgba>((below, layer) => {
    const [color] = parseColors(layer)
    return color ? blend(color, below) : below
  }, WHITE)
}

async function expectFocusRingContrast(target: Locator, list: Locator) {
  await expect.poll(async () => parseColors(await ringShadow(target)).length, 'focus ring not painted').toBe(2)
  await target.evaluate(el => Promise.allSettled(el.getAnimations({ subtree: true }).map(a => a.finished)))

  const shadow = await ringShadow(target)
  const outer = parseColors(shadow)[1]
  const surfaces = { list: await surfaceColor(list), item: await surfaceColor(target) }

  for (const [name, surface] of Object.entries(surfaces)) {
    const ratio = contrast(blend(outer, surface), surface)
    test.info().annotations.push({
      type: 'focus-ring-contrast',
      description: `${ratio.toFixed(2)}:1 ring ${shadow} vs ${name} rgb(${surface.slice(0, 3).join(', ')})`,
    })
    expect(ratio, `ring ${shadow} vs ${name} surface`).toBeGreaterThanOrEqual(3)
  }
}

test.describe('axe', () => {
  test('list with default, link and button items', async ({ page, a11y }) => {
    await page.mount(`<ds-list>${ITEMS}</ds-list>`)
    await a11y('ds-list')
  })

  test('ordered list', async ({ page, a11y }) => {
    await page.mount(`<ds-list ordered>${ITEMS}</ds-list>`)
    await a11y('ds-list')
  })

  test('size lg', async ({ page, a11y }) => {
    await page.mount(`<ds-list size="lg">${ITEMS}</ds-list>`)
    await a11y('ds-list')
  })

  test('inverted list on inverted surface', async ({ page, a11y }) => {
    await page.mount(`<div class="s-bg-inverted"><ds-list inverted>${ITEMS}</ds-list></div>`)
    await a11y('ds-list')
  })

  test('disabled link and disabled button', async ({ page, a11y }) => {
    await page.mount(`
      <ds-list>
        <ds-item variant="link" label="Disabled link" href="#target" disabled></ds-item>
        <ds-item variant="button" label="Disabled button" disabled></ds-item>
      </ds-list>
    `)
    await a11y('ds-list')
  })

  test('items with description', async ({ page, a11y }) => {
    await page.mount(`
      <ds-list>
        <ds-item label="Default item" description="Default description"></ds-item>
        <ds-item variant="link" label="Link item" description="Link description" href="#target"></ds-item>
        <ds-item variant="button" label="Button item" description="Button description"></ds-item>
      </ds-list>
    `)
    await a11y('ds-list')
  })

  test('items with label-level', async ({ page, a11y }) => {
    await page.mount(`
      <h2>Section</h2>
      <ds-list>
        <ds-item label="Default item" label-level="h3"></ds-item>
        <ds-item variant="link" label="Link item" label-level="h3" href="#target"></ds-item>
        <ds-item variant="button" label="Button item" label-level="h3"></ds-item>
      </ds-list>
    `)
    await a11y('ds-list')
  })
})

test.describe('semantics', () => {
  test('exposes one list whose listitems are the ds-item hosts', async ({ page }) => {
    await page.mount(`<ds-list>${ITEMS}</ds-list>`)

    await expect(page.locator('ds-list [part="list"]')).toHaveJSProperty('tagName', 'UL')
    for (const item of await page.locator('ds-item').all()) await expect(item).toHaveRole('listitem')

    const cdp = await page.context().newCDPSession(page)
    const lists = await axQuery(cdp, 'ds-list', 'list')
    expect(lists).toHaveLength(1)
    const items = await axQuery(cdp, 'ds-list', 'listitem')
    expect(items).toHaveLength(3)
    for (const item of items) expect(item.parentId).toBe(lists[0].nodeId)
  })

  test('ordered renders an ol', async ({ page }) => {
    await page.mount(`<ds-list ordered>${ITEMS}</ds-list>`)

    await expect(page.locator('ds-list [part="list"]')).toHaveJSProperty('tagName', 'OL')
    await expect(page.getByRole('list')).toHaveCount(1)
  })

  test('link item is a link named by its label only', async ({ page }) => {
    await page.mount(`<ds-list>${ITEMS}</ds-list>`)

    const link = page.getByRole('link', { name: 'Link item', exact: true })
    await expect(link).toHaveCount(1)
    await expect(link).toHaveAccessibleName('Link item')
    await expect(link).toHaveAttribute('href', '#target')
  })

  test('button item is a button named by its label only', async ({ page }) => {
    await page.mount(`<ds-list>${ITEMS}</ds-list>`)

    const button = page.getByRole('button', { name: 'Button item', exact: true })
    await expect(button).toHaveCount(1)
    await expect(button).toHaveAccessibleName('Button item')
  })

  test('default item exposes no interactive role', async ({ page }) => {
    await page.mount(`<ds-list><ds-item label="Default item"></ds-item></ds-list>`)

    await expect(page.getByRole('link')).toHaveCount(0)
    await expect(page.getByRole('button')).toHaveCount(0)
  })

  test('action icon is hidden from assistive technology', async ({ page }) => {
    await page.mount(`<ds-list>${ITEMS}</ds-list>`)

    const icons = page.locator('ds-item [part="action-icon"]')
    await expect(icons).toHaveCount(2)
    for (const icon of await icons.all()) await expect(icon).toHaveAttribute('aria-hidden', 'true')
  })

  test('disabled button is natively disabled', async ({ page }) => {
    await page.mount(`
      <ds-list>
        <ds-item variant="button" label="Disabled button" disabled></ds-item>
      </ds-list>
    `)

    const button = page.getByRole('button', { name: 'Disabled button', exact: true })
    await expect(button).toBeDisabled()
    await expect(button).toHaveAttribute('disabled', '')
  })
})

test.describe('keyboard', () => {
  test('Tab reaches link then button in DOM order and skips default and disabled items', async ({ page }) => {
    await page.mount(KEYBOARD_LIST)

    await page.locator('#before').focus()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Link item' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'Button item' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.locator('#after')).toBeFocused()
  })

  test('Enter on the link item fires dsClick and navigates', async ({ page }) => {
    await page.mount(KEYBOARD_LIST)
    const item = new DsItem(page.locator('ds-item[variant="link"]:not([disabled])'))
    const spy = await item.el.spyOnEvent('dsClick')

    await page.getByRole('link', { name: 'Link item' }).focus()
    await page.keyboard.press('Enter')

    await expect(spy).toHaveReceivedEventTimes(1)
    await expect.poll(() => page.evaluate(() => location.hash)).toBe('#target')
  })

  for (const key of ['Enter', 'Space'] as const) {
    test(`${key} on the button item fires dsClick once and keeps focus`, async ({ page }) => {
      await page.mount(KEYBOARD_LIST)
      const item = new DsItem(page.locator('ds-item[variant="button"]:not([disabled])'))
      const spy = await item.el.spyOnEvent('dsClick')
      const button = page.getByRole('button', { name: 'Button item' })

      await button.focus()
      await page.keyboard.press(key)

      await expect(spy).toHaveReceivedEventTimes(1)
      await expect(button).toBeFocused()
    })
  }

  test('disabled button is not a tab stop and a programmatic click emits no dsClick', async ({ page }) => {
    await page.mount(KEYBOARD_LIST)
    const item = new DsItem(page.locator('ds-item[variant="button"][disabled]'))
    const spy = await item.el.spyOnEvent('dsClick')
    const button = page.getByRole('button', { name: 'Disabled button' })

    await button.focus()
    await expect(button).not.toBeFocused()
    await button.evaluate((el: HTMLElement) => el.click())

    await expect(spy).toHaveReceivedEventTimes(0)
  })

  test('disabled link is not a tab stop and a programmatic click emits no dsClick or navigation', async ({ page }) => {
    await page.mount(KEYBOARD_LIST)
    const item = new DsItem(page.locator('ds-item[variant="link"][disabled]'))
    const spy = await item.el.spyOnEvent('dsClick')
    const link = page.getByRole('link', { name: 'Disabled link' })

    await link.focus()
    await expect(link).not.toBeFocused()
    await link.evaluate((el: HTMLElement) => el.click())

    await expect(spy).toHaveReceivedEventTimes(0)
    expect(await page.evaluate(() => location.hash)).toBe('')
  })
})

test.describe('focus', () => {
  const SURFACES = [
    { name: 'default', wrapper: '', list: '<ds-list>' },
    { name: 'inverted', wrapper: 's-bg-inverted', list: '<ds-list inverted>' },
  ] as const

  for (const surface of SURFACES) {
    for (const variant of ['link', 'button'] as const) {
      test(`${surface.name} ${variant} item: focus ring outer band has 3:1 contrast`, async ({ page }) => {
        await page.mount(`
          <div class="${surface.wrapper}">
            <button id="before">Before</button>
            ${surface.list}<ds-item variant="${variant}" label="Item" href="#target"></ds-item></ds-list>
          </div>
        `)

        await page.locator('#before').focus()
        await page.keyboard.press('Tab')
        const target = page.locator('ds-item [part="item"]')
        await expect(target).toBeFocused()

        await expectFocusRingContrast(target, page.locator('ds-list'))
      })
    }
  }
})

test.describe('target size', () => {
  for (const variant of ['link', 'button'] as const) {
    test(`${variant} item is at least 24x24 px at base size`, async ({ page }) => {
      await page.mount(`<ds-list><ds-item variant="${variant}" label="Item" href="#target"></ds-item></ds-list>`)

      await expectMinTargetSize(page.locator('ds-item [part="item"]'))
    })
  }
})

test.describe('ordered list with step badges', () => {
  const STEPS = `
    <ds-list ordered>
      <ds-item label="Personal data"><ds-badge color="done" slot="icon" label="Step 1, completed"></ds-badge></ds-item>
      <ds-item label="Vehicle"><ds-badge color="info" slot="icon" value="2"></ds-badge></ds-item>
      <ds-item label="Payment"><ds-badge color="invalid" slot="icon" icon="alert-triangle" label="Step 3, invalid"></ds-badge></ds-item>
      <ds-item label="Summary" disabled><ds-badge color="disabled" slot="icon" value="4"></ds-badge></ds-item>
    </ds-list>`

  test('axe', async ({ page, a11y }) => {
    await page.mount(STEPS)
    await a11y('ds-list')
  })

  test('list semantics kept; done/invalid steps state their label', async ({ page }) => {
    await page.mount(STEPS)
    const items = page.getByRole('listitem')

    await expect(page.getByRole('list')).toBeVisible()
    await expect(items).toHaveCount(4)
    await expect(items.nth(0)).toContainText('Step 1, completed')
    await expect(items.nth(2)).toContainText('Step 3, invalid')
  })

  test('step badges are base (32px)', async ({ page }) => {
    await page.mount(STEPS)
    const box = await page.locator('ds-badge').nth(1).boundingBox()
    expect(Math.round(box!.height)).toBe(32)
  })

  test('no missing-label warning on list steps', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => msg.type() === 'warning' && warnings.push(msg.text()))
    await page.mount(STEPS)
    await expect(page.locator('ds-badge').first()).toBeVisible()

    expect(warnings.filter(w => w.includes('[ds-badge]'))).toEqual([])
  })
})
