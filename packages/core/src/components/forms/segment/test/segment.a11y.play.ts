import { expect, test } from '@helvetia-design/playwright'

const ITEMS = `
  <ds-segment-item value="apple" label="Apple"></ds-segment-item>
  <ds-segment-item value="strawberry" label="Strawberry"></ds-segment-item>
  <ds-segment-item value="banana" label="Banana"></ds-segment-item>
`

test('default', async ({ page, a11y }) => {
  await page.mount(`<ds-segment name="fruits" label="Fruits">${ITEMS}</ds-segment>`)
  await a11y('ds-segment')
})

test('with value', async ({ page, a11y }) => {
  await page.mount(`<ds-segment name="fruits" label="Fruits" value="apple">${ITEMS}</ds-segment>`)
  await a11y('ds-segment')
})

test('with description', async ({ page, a11y }) => {
  await page.mount(
    `<ds-segment name="fruits" label="Fruits" value="apple" description="Choose your favorite fruit">${ITEMS}</ds-segment>`,
  )
  await a11y('ds-segment')
})

test('disabled', async ({ page, a11y }) => {
  await page.mount(`<ds-segment name="fruits" label="Fruits" value="apple" disabled>${ITEMS}</ds-segment>`)
  await a11y('ds-segment')
})

test('invalid', async ({ page, a11y }) => {
  await page.mount(
    `<ds-segment name="fruits" label="Fruits" invalid invalid-text="Please select a fruit">${ITEMS}</ds-segment>`,
  )
  await a11y('ds-segment')
})

test('required', async ({ page, a11y }) => {
  await page.mount(`<ds-segment name="fruits" label="Fruits" required>${ITEMS}</ds-segment>`)
  await a11y('ds-segment')
})

test('vertical', async ({ page, a11y }) => {
  await page.mount(`<ds-segment name="fruits" label="Fruits" value="apple" vertical>${ITEMS}</ds-segment>`)
  await a11y('ds-segment')
})

test.describe('badge', () => {
  const BADGE_ITEMS = `
    <ds-segment-item value="inbox" label="Inbox" icon="message" badge="3" badge-label="3 unread"></ds-segment-item>
    <ds-segment-item value="sent" label="Sent" icon="message" badge="120" badge-label="120 sent"></ds-segment-item>
  `

  test('axe', async ({ page, a11y }) => {
    await page.mount(`<ds-segment name="mail" label="Mail" value="inbox">${BADGE_ITEMS}</ds-segment>`)
    await a11y('ds-segment')
  })

  test('axe: icon-only', async ({ page, a11y }) => {
    await page.mount(`<ds-segment name="mail" label="Mail" value="inbox" icon-only>${BADGE_ITEMS}</ds-segment>`)
    await a11y('ds-segment')
  })

  test('axe: invalid', async ({ page, a11y }) => {
    await page.mount(
      `<ds-segment name="mail" label="Mail" value="inbox" invalid invalid-text="Please select">${BADGE_ITEMS}</ds-segment>`,
    )
    await a11y('ds-segment')
  })

  test('radio name includes the badge label', async ({ page }) => {
    await page.mount(`<ds-segment name="mail" label="Mail" value="inbox">${BADGE_ITEMS}</ds-segment>`)
    await expect(page.getByRole('radio', { name: 'Inbox 3 unread' })).toBeChecked()
    await expect(page.getByRole('radio', { name: 'Sent 120 sent' })).not.toBeChecked()
  })

  test('icon-only: radio name includes the badge label', async ({ page }) => {
    await page.mount(`<ds-segment name="mail" label="Mail" value="inbox" icon-only>${BADGE_ITEMS}</ds-segment>`)
    await expect(page.getByRole('radio', { name: 'Inbox 3 unread' })).toBeChecked()
  })

  test('without badge-label the number is read', async ({ page }) => {
    await page.mount(
      `<ds-segment name="mail" label="Mail" value="inbox"><ds-segment-item value="inbox" label="Inbox" badge="3"></ds-segment-item></ds-segment>`,
    )
    await expect(page.getByRole('radio', { name: 'Inbox 3' })).toBeVisible()
  })
})

test.describe('selected item cue', () => {
  test('axe: invalid with a selected item (danger text on white pill)', async ({ page, a11y }) => {
    await page.mount(
      `<ds-segment name="fruits" label="Fruits" value="apple" invalid invalid-text="Please select a fruit">${ITEMS}</ds-segment>`,
    )
    await a11y('ds-segment')
  })

  test('axe: invalid selected item with badge', async ({ page, a11y }) => {
    await page.mount(
      `<ds-segment name="mail" label="Mail" value="inbox" invalid invalid-text="Please select">
        <ds-segment-item value="inbox" label="Inbox" badge="3" badge-label="3 unread"></ds-segment-item>
        <ds-segment-item value="sent" label="Sent"></ds-segment-item>
      </ds-segment>`,
    )
    await a11y('ds-segment')
  })

  test('forced colors: the selected item still has a visible outline', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.mount(`<ds-segment name="fruits" label="Fruits" value="apple">${ITEMS}</ds-segment>`)
    const outline = await page
      .locator('ds-segment')
      .evaluate(el => getComputedStyle(el.shadowRoot!.querySelector('#pill')!).outlineStyle)
    expect(outline).toBe('solid')
  })

  test('forced colors: the CSS-only selected item still has a visible outline', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.mount(`<fieldset class="ds-field"><legend class="ds-label">Fruits</legend>
      <div class="ds-segment">
        <label><input type="radio" name="f" value="apple" checked /><span>Apple</span></label>
        <label><input type="radio" name="f" value="banana" /><span>Banana</span></label>
      </div></fieldset>`)
    const outline = await page
      .locator('.ds-segment label:last-of-type')
      .evaluate(el => getComputedStyle(el, '::after').outlineStyle)
    expect(outline).toBe('solid')
  })
})
