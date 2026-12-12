import { expect, expectMinTargetSize, test } from '@helvetia-design/playwright'

test('basic', async ({ page, a11y }) => {
  await page.mount(`<ds-close></ds-close>`)
  await a11y('ds-close')
})

test('button', async ({ page, a11y }) => {
  await page.mount(`<ds-close button></ds-close>`)
  await a11y('ds-close')
})

test.describe('accessible name (action + subject)', () => {
  // Default language is de.
  test('default action is close', async ({ page }) => {
    await page.mount(`<ds-close></ds-close>`)
    await expect(page.getByRole('button')).toHaveAccessibleName('Schliessen')
  })

  test('action remove + subject names what is removed', async ({ page, a11y }) => {
    await page.mount(`<ds-close action="remove" subject="Auto"></ds-close>`)
    await expect(page.getByRole('button')).toHaveAccessibleName('Entfernen Auto')
    await a11y('ds-close')
  })

  test('subject on close', async ({ page }) => {
    await page.mount(`<ds-close subject="Hinweis"></ds-close>`)
    await expect(page.getByRole('button')).toHaveAccessibleName('Schliessen Hinweis')
  })

  test('button variant uses the same name', async ({ page, a11y }) => {
    await page.mount(`<ds-close button action="remove" subject="Auto"></ds-close>`)
    await expect(page.getByRole('button')).toHaveAccessibleName('Entfernen Auto')
    await a11y('ds-close')
  })

  test('target size ≥ 24', async ({ page }) => {
    await page.mount(`<ds-close action="remove" subject="Auto"></ds-close>`)
    await expectMinTargetSize(page.getByRole('button'))
  })
})
