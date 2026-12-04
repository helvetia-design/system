import { expect, test } from '@helvetia-design/playwright'
import type { Page } from '@playwright/test'

const create = (page: Page, controller: 'dsToastController' | 'dsSnackbarController', message: string) =>
  page.evaluate(
    async ([name, text]) => {
      const lib = await import('/build/index.esm.js' as string)
      return lib[name].create({ heading: 'Heading', message: text, closable: true, duration: 'infinite' })
    },
    [controller, message],
  )

test.describe('controller', () => {
  test.beforeEach(async ({ page }) => {
    await page.mount(`<p>Page</p>`)
  })

  test('should create one toast container with the toast type', async ({ page }) => {
    const id = await create(page, 'dsToastController', 'First')

    expect(id).toBeTruthy()
    const container = page.locator('ds-alert-container#ds-toast-container')
    await expect(container).toHaveCount(1)
    await expect(container).toHaveAttribute('type', 'toast')
    await expect(container.locator('ds-toast')).toHaveCount(1)
  })

  test('should reuse the container on the second create', async ({ page }) => {
    await create(page, 'dsToastController', 'First')
    await create(page, 'dsToastController', 'Second')

    await expect(page.locator('ds-alert-container#ds-toast-container')).toHaveCount(1)
    await expect(page.locator('ds-alert-container#ds-toast-container ds-toast')).toHaveCount(2)
  })

  test('should use a separate container for snackbars', async ({ page }) => {
    await create(page, 'dsToastController', 'Toast')
    await create(page, 'dsSnackbarController', 'Snackbar')

    const snackbarContainer = page.locator('ds-alert-container#ds-snackbar-container')
    await expect(snackbarContainer).toHaveCount(1)
    await expect(snackbarContainer).toHaveAttribute('type', 'snackbar')
    await expect(snackbarContainer.locator('ds-snackbar')).toHaveCount(1)
    await expect(page.locator('ds-alert-container#ds-toast-container ds-toast')).toHaveCount(1)
    await expect(page.locator('ds-alert-container')).toHaveCount(2)
  })

  test('should remove one alert by id', async ({ page }) => {
    const first = await create(page, 'dsToastController', 'First')
    await create(page, 'dsToastController', 'Second')

    await page.evaluate(async id => {
      const lib = await import('/build/index.esm.js' as string)
      await lib.dsToastController.remove(id)
    }, first)

    const toasts = page.locator('ds-alert-container#ds-toast-container ds-toast')
    await expect(toasts).toHaveCount(1)
    await expect(toasts.first()).toContainText('Second')
  })

  test('should remove every alert with removeAll', async ({ page }) => {
    await create(page, 'dsToastController', 'First')
    await create(page, 'dsToastController', 'Second')

    await page.evaluate(async () => {
      const lib = await import('/build/index.esm.js' as string)
      await lib.dsToastController.removeAll()
    })

    await expect(page.locator('ds-alert-container#ds-toast-container ds-toast')).toHaveCount(0)
  })
})
