import { expect, expectMinTargetSize, test } from '@helvetia-design/playwright'

const PANELS = `
  <ds-tab name="a">Tab A</ds-tab>
  <ds-tab name="b">Tab B</ds-tab>
  <ds-tab name="c">Tab C</ds-tab>
  <ds-tab-panel for="a">Content A</ds-tab-panel>
  <ds-tab-panel for="b">Content B</ds-tab-panel>
  <ds-tab-panel for="c">Content C</ds-tab-panel>
`

test.describe('a11y — panels variant', () => {
  test('basic', async ({ page, a11y }) => {
    await page.mount(`<ds-tabs>${PANELS}</ds-tabs>`)
    await a11y('ds-tabs')
  })

  test('preset value', async ({ page, a11y }) => {
    await page.mount(`<ds-tabs value="b">${PANELS}</ds-tabs>`)
    await a11y('ds-tabs')
  })

  test('vertical', async ({ page, a11y }) => {
    await page.mount(`<ds-tabs vertical>${PANELS}</ds-tabs>`)
    await a11y('ds-tabs')
  })

  test('fullwidth', async ({ page, a11y }) => {
    await page.mount(`<ds-tabs fullwidth>${PANELS}</ds-tabs>`)
    await a11y('ds-tabs')
  })
})

test.describe('a11y — navigation variant', () => {
  test('basic', async ({ page, a11y }) => {
    await page.mount(`
      <ds-tabs label="Page sections">
        <ds-tab name="first"><a href="/first" aria-current="page">First</a></ds-tab>
        <ds-tab name="second"><a href="/second">Second</a></ds-tab>
        <ds-tab name="third"><a href="/third">Third</a></ds-tab>
      </ds-tabs>
    `)
    await a11y('ds-tabs')
  })

  test('vertical', async ({ page, a11y }) => {
    await page.mount(`
      <ds-tabs label="Page sections" vertical>
        <ds-tab name="first"><a href="/first" aria-current="page">First</a></ds-tab>
        <ds-tab name="second"><a href="/second">Second</a></ds-tab>
      </ds-tabs>
    `)
    await a11y('ds-tabs')
  })

  test('no label', async ({ page, a11y }) => {
    await page.mount(`
      <ds-tabs>
        <ds-tab name="first"><a href="/first" aria-current="page">First</a></ds-tab>
        <ds-tab name="second"><a href="/second">Second</a></ds-tab>
      </ds-tabs>
    `)
    await a11y('ds-tabs')
  })
})

test.describe('inline badge', () => {
  const TABS = `
    <ds-tab name="a">Inbox<ds-badge size="sm" value="3" label="3 unread"></ds-badge></ds-tab>
    <ds-tab name="b">Sent<ds-badge size="sm" value="12" label="12 sent"></ds-badge></ds-tab>
    <ds-tab name="c">Alerts<ds-badge size="sm" color="danger" value="2" label="2 alerts"></ds-badge></ds-tab>
    <ds-tab-panel for="a">A</ds-tab-panel>
    <ds-tab-panel for="b">B</ds-tab-panel>
    <ds-tab-panel for="c">C</ds-tab-panel>
  `

  test('axe: selected + unselected', async ({ page, a11y }) => {
    await page.mount(`<ds-tabs value="a">${TABS}</ds-tabs>`)
    await a11y('ds-tabs')
  })

  test('axe: inverted', async ({ page, a11y }) => {
    await page.mount(`<div class="s-bg-inverted"><ds-tabs inverted value="a">${TABS}</ds-tabs></div>`)
    await a11y('ds-tabs')
  })

  test('tab name = label + badge label; selection unchanged', async ({ page }) => {
    await page.mount(`<ds-tabs value="a">${TABS}</ds-tabs>`)

    await expect(page.getByRole('tab', { name: 'Inbox 3 unread', selected: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Sent 12 sent', selected: false })).toBeVisible()
  })

  test('host target size with badge ≥ 24', async ({ page }) => {
    await page.mount(`<ds-tabs value="a">${TABS}</ds-tabs>`)
    await expectMinTargetSize(page.getByRole('tab', { name: /^Sent/ }))
  })
})
