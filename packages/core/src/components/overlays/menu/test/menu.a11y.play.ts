import { test } from '@helvetia-design/playwright'

const BASIC = `
  <ds-button id="trigger" data-menu="menu">Save</ds-button>
  <ds-menu id="menu" label="Save options">
    <ds-menu-item value="close">Save and close</ds-menu-item>
    <ds-menu-item value="new">Save and add new item</ds-menu-item>
  </ds-menu>
`

test.describe('a11y — closed', () => {
  test('closed menu', async ({ page, a11y }) => {
    await page.mount(BASIC)
    await a11y('ds-menu')
  })
})

test.describe('a11y — open', () => {
  test('basic', async ({ page, a11y }) => {
    await page.mount(BASIC)
    await page.evaluate(() => (document.getElementById('menu') as any).present())
    await a11y('ds-menu')
  })

  test('with icons, shortcut, divider and disabled item', async ({ page, a11y }) => {
    await page.mount(`
      <ds-button id="trigger" data-menu="menu">Edit</ds-button>
      <ds-menu id="menu" label="Edit actions">
        <ds-menu-item value="copy">
          <ds-icon name="copy" size="sm" slot="start"></ds-icon>
          Copy
          <span slot="end">Ctrl+C</span>
        </ds-menu-item>
        <ds-divider></ds-divider>
        <ds-menu-item value="delete" disabled>Delete</ds-menu-item>
      </ds-menu>
    `)
    await page.evaluate(() => (document.getElementById('menu') as any).present())
    await a11y('ds-menu')
  })

  test('with items as links', async ({ page, a11y }) => {
    await page.mount(`
      <ds-button id="trigger" data-menu="menu">Go to</ds-button>
      <ds-menu id="menu" label="Navigation">
        <ds-menu-item href="https://example.com" target="_blank">Example</ds-menu-item>
        <ds-menu-item href="#anchor">This page</ds-menu-item>
      </ds-menu>
    `)
    await page.evaluate(() => (document.getElementById('menu') as any).present())
    await a11y('ds-menu')
  })

  test('with an open submenu', async ({ page, a11y }) => {
    await page.mount(`
      <ds-button id="trigger" data-menu="menu">Insert</ds-button>
      <ds-menu id="menu" label="Insert">
        <ds-menu-item value="text">Text block</ds-menu-item>
        <ds-menu-item id="media-item">
          Media
          <ds-menu slot="submenu" label="Media">
            <ds-menu-item value="image">Image</ds-menu-item>
            <ds-menu-item value="video">Video</ds-menu-item>
          </ds-menu>
        </ds-menu-item>
      </ds-menu>
    `)
    await page.evaluate(() => (document.getElementById('menu') as any).present())
    await page.evaluate(() => (document.getElementById('media-item') as any).openSubmenu())
    await a11y('ds-menu')
  })
})

test.describe('a11y — touch drawer', () => {
  test('open', async ({ page, a11y }) => {
    await page.setViewportSize({ width: 375, height: 700 })
    await page.mount(BASIC)
    await page.evaluate(() => (document.getElementById('menu') as any).present())
    await page.locator('ds-menu ds-drawer dialog[open]').waitFor()
    await a11y('ds-menu')
  })

  test('drilled into a submenu', async ({ page, a11y }) => {
    await page.setViewportSize({ width: 375, height: 700 })
    await page.mount(`
      <ds-button id="trigger" data-menu="menu">Insert</ds-button>
      <ds-menu id="menu">
        <ds-menu-item value="text">Text block</ds-menu-item>
        <ds-menu-item>
          Media
          <ds-menu slot="submenu">
            <ds-menu-item value="image">Image</ds-menu-item>
          </ds-menu>
        </ds-menu-item>
      </ds-menu>
    `)
    await page.getByRole('button', { name: 'Insert' }).click()
    await page.getByRole('menuitem', { name: 'Media' }).click()
    await page.getByRole('menuitem', { name: 'Image' }).waitFor()
    await a11y('ds-menu#menu')
  })
})
