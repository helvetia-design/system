import {
  DsDivider,
  expect,
  expectDifferentComputedStyle,
  expectSameComputedStyle,
  test,
} from '@helvetia-design/playwright'

test.describe('component', () => {
  test('should be visible', async ({ page }) => {
    await page.mount(`
      <ds-divider></ds-divider>
    `)

    const dsDivider = new DsDivider(page.locator('ds-divider'))

    await dsDivider.assertToBeVisible()
  })

  for (const color of ['primary', 'secondary', 'default']) {
    test(`inverted ${color} uses its inverted token`, async ({ page }) => {
      await page.mount(`<ds-divider color="${color}" inverted></ds-divider>`)

      await expect(page.locator('ds-divider')).toHaveCSS('background-color', 'rgb(255, 255, 255)')
    })
  }
})

test.describe('inverted surface', () => {
  const CASES: [string, string, string][] = [
    ['no color', `<ds-divider id="auto"></ds-divider>`, `<ds-divider id="ref" inverted></ds-divider>`],
    [
      'primary',
      `<ds-divider id="auto" color="primary"></ds-divider>`,
      `<ds-divider id="ref" color="primary" inverted></ds-divider>`,
    ],
    [
      'hr primary',
      `<hr id="auto" class="ds-divider is-primary" />`,
      `<hr id="ref" class="ds-divider is-primary is-inverted" />`,
    ],
    [
      'secondary',
      `<ds-divider id="auto" color="secondary"></ds-divider>`,
      `<ds-divider id="ref" color="secondary" inverted></ds-divider>`,
    ],
    [
      'hr secondary',
      `<hr id="auto" class="ds-divider is-secondary" />`,
      `<hr id="ref" class="ds-divider is-secondary is-inverted" />`,
    ],
    [
      'default',
      `<ds-divider id="auto" color="default"></ds-divider>`,
      `<ds-divider id="ref" color="default" inverted></ds-divider>`,
    ],
    [
      'hr default',
      `<hr id="auto" class="ds-divider is-default" />`,
      `<hr id="ref" class="ds-divider is-default is-inverted" />`,
    ],
  ]

  for (const [name, auto, ref] of CASES) {
    test(`should look as inverted inside a dark surface: ${name}`, async ({ page }) => {
      await page.mount(
        `<div style="--ds-surface: inverted">${auto}</div>${ref}<div id="plain-box">${auto.replace('id="auto"', 'id="plain"')}</div>`,
      )

      await expectSameComputedStyle(page.locator('#auto'), page.locator('#ref'), ['--_divider-color'])
    })
  }

  test('should keep its default look outside a dark surface', async ({ page }) => {
    await page.mount(
      `<div id="plain-box"><ds-divider id="plain" color="primary"></ds-divider></div><ds-divider id="ref" color="primary" inverted></ds-divider>`,
    )

    await expectDifferentComputedStyle(page.locator('#plain'), page.locator('#ref'), ['--_divider-color'])
  })
})
