import { expect, test } from '@playwright/test'

test('ds-button fires dsClick and updates Angular state', async ({ page }) => {
  await page.goto('/')

  const clicks = page.getByTestId('clicks')
  await expect(clicks).toHaveText('Clicks: 0')

  await page.getByTestId('button').click()

  await expect(clicks).toHaveText('Clicks: 1')
})

test('tracked ds-button pushes a record to the Adobe data layer', async ({ page }) => {
  await page.goto('/')

  await page.getByTestId('button').click()

  const layer = await page.evaluate(() => (window as unknown as { adobeDataLayer: unknown[] }).adobeDataLayer)
  expect(layer).toEqual([
    {
      event: 'ds:click',
      eventInfo: { component: 'ds-button', trackingId: 'demo-button', path: ['demo-button'] },
    },
  ])
})
