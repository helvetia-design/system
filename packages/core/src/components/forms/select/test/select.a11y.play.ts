import {
  DsPage,
  DsSelect,
  MOVEMENT_PROPERTIES,
  expect,
  expectMinTargetSize,
  recordMotion,
  test,
  waitForMotionEnd,
} from '@helvetia-design/playwright'

const COUNTRY_OPTIONS = [
  { label: 'Switzerland', value: 'ch' },
  { label: 'Germany', value: 'de' },
  { label: 'Austria', value: 'at' },
]

const CITY_GROUPS = [
  {
    label: 'Switzerland',
    options: [
      { label: 'Zurich', value: 'ch-zh' },
      { label: 'Basel', value: 'ch-bs' },
    ],
  },
  {
    label: 'Germany',
    options: [{ label: 'Berlin', value: 'de-be' }],
  },
]

const mountSelect = async (page: DsPage, html: string) => {
  await page.mount(html)
  const select = new DsSelect(page.locator('ds-select'))
  await select.el.evaluate((node, opts) => ((node as any).options = opts), COUNTRY_OPTIONS)
  await page.waitForChanges()
  return select
}

test('basic', async ({ page, a11y }) => {
  await mountSelect(page, `<ds-select label="Country" description="Select your country of residence"></ds-select>`)
  await a11y('ds-select')
})

test('with value', async ({ page, a11y }) => {
  await mountSelect(page, `<ds-select label="Country" value="ch"></ds-select>`)
  await a11y('ds-select')
})

test('disabled', async ({ page, a11y }) => {
  await mountSelect(page, `<ds-select label="Country" disabled></ds-select>`)
  await a11y('ds-select')
})

test('readonly', async ({ page, a11y }) => {
  await mountSelect(page, `<ds-select label="Country" value="ch" readonly></ds-select>`)
  await a11y('ds-select')
})

test('invalid', async ({ page, a11y }) => {
  await mountSelect(page, `<ds-select label="Country" invalid invalid-text="Please select a country"></ds-select>`)
  await a11y('ds-select')
})

test('required', async ({ page, a11y }) => {
  await mountSelect(page, `<ds-select label="Country" required></ds-select>`)
  await a11y('ds-select')
})

test('searchable', async ({ page, a11y }) => {
  await mountSelect(page, `<ds-select label="Country" searchable></ds-select>`)
  await a11y('ds-select')
})

test('clearable', async ({ page, a11y }) => {
  await mountSelect(page, `<ds-select label="Country" clearable value="ch"></ds-select>`)
  await a11y('ds-select')
})

test('multiple', async ({ page, a11y }) => {
  await page.mount(`<ds-select label="Languages" multiple></ds-select>`)
  const select = new DsSelect(page.locator('ds-select'))
  await select.el.evaluate((node, opts) => ((node as any).options = opts), COUNTRY_OPTIONS)
  await page.waitForChanges()
  await a11y('ds-select')
})

test('grouped', async ({ page, a11y }) => {
  await page.mount(`<ds-select label="Location"></ds-select>`)
  const select = new DsSelect(page.locator('ds-select'))
  await select.el.evaluate((node, groups) => ((node as any).optionGroups = groups), CITY_GROUPS)
  await page.waitForChanges()
  await a11y('ds-select')
})

test('with dropdown open', async ({ page, a11y }) => {
  const select = await mountSelect(page, `<ds-select label="Country"></ds-select>`)
  await select.open()
  await select.option('Germany').waitFor({ state: 'visible' })
  // scan the settled list, not the options half-way through the fade-in
  await waitForMotionEnd(page)
  await a11y('ds-select')
})

test('with aria-label override', async ({ page, a11y }) => {
  await mountSelect(page, `<ds-select label="Country" aria-label="Custom name"></ds-select>`)
  await a11y('ds-select')
})

/**
 * MOTION — under reduced motion the dropdown opens instantly (motion-plan gate 4; 2.3.3)
 * ─────────────────────────────────────────────────────
 */

test.describe('motion', () => {
  // dropdown motion: scale/slide and the fade — all of it is off under reduce, only colour may transition
  const DROPDOWN = [...MOVEMENT_PROPERTIES, 'opacity']
  const MOTION_CASES = [
    { reducedMotion: 'reduce', animates: false },
    { reducedMotion: 'no-preference', animates: true },
  ] as const

  MOTION_CASES.forEach(({ reducedMotion, animates }) => {
    test(`${reducedMotion}: keyboard opens the dropdown ${animates ? 'animated' : 'instantly'}`, async ({
      page,
      a11y,
    }) => {
      await page.emulateMedia({ reducedMotion })
      const select = await mountSelect(page, `<ds-select label="Country"></ds-select>`)
      await select.trigger.focus()

      const motion = recordMotion(page)
      await page.keyboard.press('Enter')
      await select.assertOpen()
      await expect(select.option('Germany')).toBeVisible()
      expect((await motion).some(p => DROPDOWN.includes(p))).toBe(animates)
      await a11y('ds-select')
    })
  })
})

/**
 * TOUCH DRAWER — below 1024 px the options open in a bottom ds-drawer (ADR 0041 / 0046)
 * ─────────────────────────────────────────────────────
 */
test.describe('touch drawer', () => {
  const mountTouch = async (page: DsPage, attrs = '') => {
    await page.setViewportSize({ width: 375, height: 700 })
    const select = await mountSelect(page, `<ds-select label="Country" ${attrs}></ds-select>`)
    return { select, dialog: select.el.locator('ds-drawer dialog') }
  }

  test('open drawer has no axe violations', async ({ page, a11y }) => {
    const { select, dialog } = await mountTouch(page)
    await select.open()
    await expect(dialog).toHaveAttribute('open', '')
    await waitForMotionEnd(page)
    await a11y('ds-select')
  })

  test('open drawer with search has no axe violations', async ({ page, a11y }) => {
    const { select, dialog } = await mountTouch(page, 'searchable')
    await select.open()
    await expect(dialog).toHaveAttribute('open', '')
    await waitForMotionEnd(page)
    await a11y('ds-select')
  })

  test('dialog is named by the field label', async ({ page }) => {
    const { select, dialog } = await mountTouch(page)
    await select.open()
    await expect(dialog).toHaveAttribute('open', '')
    await expect(dialog).toHaveAccessibleName('Country')
  })

  test('Tab never reaches the page behind the open drawer', async ({ page }) => {
    const { select, dialog } = await mountTouch(page)
    await page.evaluate(() => {
      document.body.insertAdjacentHTML('afterbegin', '<button id="before">before</button>')
      document.body.insertAdjacentHTML('beforeend', '<button id="after">after</button>')
    })
    await select.open()
    await expect(dialog).toHaveAttribute('open', '')
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab')
      await expect(page.locator('#before')).not.toBeFocused()
      await expect(page.locator('#after')).not.toBeFocused()
    }
  })

  test('Escape closes the drawer and returns focus to the trigger', async ({ page }) => {
    const { select, dialog } = await mountTouch(page)
    await select.open()
    await expect(dialog).toHaveAttribute('open', '')
    await page.keyboard.press('Escape')
    await expect(dialog).not.toHaveAttribute('open', '')
    await expect(select.trigger).toBeFocused()
    await expect(select.trigger).toHaveAttribute('aria-expanded', 'false')
  })

  test('option rows and the close button are large enough to tap', async ({ page }) => {
    const { select, dialog } = await mountTouch(page)
    await select.open()
    await expect(dialog).toHaveAttribute('open', '')
    await waitForMotionEnd(page)
    await expectMinTargetSize(select.option('Germany'), 44)
    await expectMinTargetSize(select.el.locator('ds-drawer ds-close'), 24)
  })
})
