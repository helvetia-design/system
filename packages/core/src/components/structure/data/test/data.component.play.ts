import { test, expect, DsData, DsDataItem } from '@helvetia-design/playwright'
import { i18nDsDataItem } from '../data-item.i18n'

test.describe('ds-data', () => {
  test.describe('vertical layout (default)', () => {
    test('should render list of data items', async ({ page }) => {
      await page.mount(`
        <ds-data>
          <ds-data-item>
            <ds-data-label slot="label">Name</ds-data-label>
            <ds-data-value>John Doe</ds-data-value>
          </ds-data-item>
          <ds-data-item>
            <ds-data-label slot="label">Email</ds-data-label>
            <ds-data-value>john@example.com</ds-data-value>
          </ds-data-item>
          <ds-data-item>
            <ds-data-label slot="label">Phone</ds-data-label>
            <ds-data-value>+1 (555) 123-4567</ds-data-value>
          </ds-data-item>
        </ds-data>
      `)

      const data = new DsData(page.locator('ds-data'))
      await data.assertItemCount(3)
      await data.assertIsNotHorizontal()
    })
  })

  test.describe('horizontal layout', () => {
    test('should render items in horizontal layout when horizontal prop is true', async ({ page }) => {
      await page.mount(`
        <ds-data horizontal>
          <ds-data-item>
            <ds-data-label slot="label">Metric 1</ds-data-label>
            <ds-data-value>100</ds-data-value>
          </ds-data-item>
          <ds-data-item>
            <ds-data-label slot="label">Metric 2</ds-data-label>
            <ds-data-value>200</ds-data-value>
          </ds-data-item>
        </ds-data>
      `)

      const data = new DsData(page.locator('ds-data'))
      await data.assertIsHorizontal()
      await data.assertItemCount(2)
    })

    test('should stack label above value in items of a horizontal data list', async ({ page }) => {
      await page.mount(`
        <ds-data horizontal>
          <ds-data-item>
            <ds-data-label slot="label">Metric 1</ds-data-label>
            <ds-data-value>100</ds-data-value>
          </ds-data-item>
        </ds-data>
        <ds-data>
          <ds-data-item>
            <ds-data-label slot="label">Name</ds-data-label>
            <ds-data-value>John</ds-data-value>
          </ds-data-item>
        </ds-data>
      `)

      const stacked = new DsDataItem(page.locator('ds-data[horizontal] ds-data-item'))
      const vertical = new DsDataItem(page.locator('ds-data:not([horizontal]) ds-data-item'))
      await stacked.assertIsStacked()
      await vertical.assertIsNotStacked()
      await expect(stacked.el).toHaveCSS('flex-direction', 'column')
      await expect(stacked.el).toHaveCSS('border-bottom-style', 'none')
      await expect(vertical.el).toHaveCSS('display', 'grid')
    })

    test('should update stacked items when horizontal is toggled at runtime', async ({ page }) => {
      await page.mount(`
        <ds-data>
          <ds-data-item>
            <ds-data-label slot="label">Name</ds-data-label>
            <ds-data-value>John</ds-data-value>
          </ds-data-item>
        </ds-data>
      `)

      const dataEl = page.locator('ds-data')
      const item = new DsDataItem(page.locator('ds-data-item'))
      await item.assertIsNotStacked()

      await dataEl.evaluate((el: HTMLDsDataElement) => (el.horizontal = true))
      await item.assertIsStacked()

      await dataEl.evaluate((el: HTMLDsDataElement) => (el.horizontal = false))
      await item.assertIsNotStacked()
    })

    test('should stack items appended after load in a horizontal data list', async ({ page }) => {
      await page.mount(`
        <ds-data horizontal>
          <ds-data-item>
            <ds-data-label slot="label">Metric 1</ds-data-label>
            <ds-data-value>100</ds-data-value>
          </ds-data-item>
        </ds-data>
      `)

      await page.locator('ds-data').evaluate(el => {
        const item = document.createElement('ds-data-item')
        item.innerHTML = '<ds-data-label slot="label">Metric 2</ds-data-label><ds-data-value>200</ds-data-value>'
        el.appendChild(item)
      })

      await new DsDataItem(page.locator('ds-data-item:nth-child(2)')).assertIsStacked()
    })
  })

  test.describe('state props', () => {
    test('should apply disabled state to items', async ({ page }) => {
      await page.mount(`
        <ds-data>
          <ds-data-item disabled>
            <ds-data-label slot="label">Status</ds-data-label>
            <ds-data-value>Inactive</ds-data-value>
          </ds-data-item>
        </ds-data>
      `)

      const data = new DsData(page.locator('ds-data'))
      const item = new DsDataItem(data.getItem(0))
      await item.assertIsDisabled()
    })

    test('should apply multiline state to items', async ({ page }) => {
      await page.mount(`
        <ds-data>
          <ds-data-item multiline>
            <ds-data-label slot="label">Description</ds-data-label>
            <ds-data-value>This is a long description that spans multiple lines</ds-data-value>
          </ds-data-item>
        </ds-data>
      `)

      const data = new DsData(page.locator('ds-data'))
      const item = new DsDataItem(data.getItem(0))
      await item.assertIsMultiline()
    })

    test('should apply editable state to items', async ({ page }) => {
      await page.mount(`
        <ds-data>
          <ds-data-item editable>
            <ds-data-label slot="label">Name</ds-data-label>
            <ds-data-value>John</ds-data-value>
          </ds-data-item>
        </ds-data>
      `)

      const data = new DsData(page.locator('ds-data'))
      const item = new DsDataItem(data.getItem(0))
      await item.assertIsEditable()
    })
  })

  test.describe('semantic accessibility', () => {
    test('should link labels and values within items', async ({ page }) => {
      await page.mount(`
        <ds-data>
          <ds-data-item>
            <ds-data-label slot="label">Name</ds-data-label>
            <ds-data-value>John</ds-data-value>
          </ds-data-item>
        </ds-data>
      `)

      const data = new DsData(page.locator('ds-data'))
      const item = new DsDataItem(data.getItem(0))
      await item.assertLabelLinksToValue()
    })

    test('should name the value group after its label', async ({ page }) => {
      await page.mount(`
        <ds-data>
          <ds-data-item>
            <ds-data-label slot="label">Name</ds-data-label>
            <ds-data-value>John</ds-data-value>
          </ds-data-item>
          <ds-data-item>
            <ds-data-label slot="label">Email</ds-data-label>
            <ds-data-value>john@example.com</ds-data-value>
          </ds-data-item>
        </ds-data>
      `)

      await expect(page.getByRole('group', { name: 'Name', exact: true })).toBeVisible()
      await expect(page.getByRole('group', { name: 'Email', exact: true })).toBeVisible()
    })

    test('should render the label without a form label element', async ({ page }) => {
      await page.mount(`
        <ds-data>
          <ds-data-item>
            <ds-data-label slot="label">Name</ds-data-label>
            <ds-data-value>John</ds-data-value>
          </ds-data-item>
        </ds-data>
      `)

      await expect(page.locator('ds-data-item .label-container')).toHaveJSProperty('tagName', 'SPAN')
    })

    test('should not add a group role when a custom label element is slotted', async ({ page }) => {
      await page.mount(`
        <ds-data>
          <ds-data-item>
            <label slot="label">Custom</label>
            <ds-data-value>John</ds-data-value>
          </ds-data-item>
        </ds-data>
      `)

      await expect(page.locator('ds-data-item .value-container')).not.toHaveAttribute('role', 'group')
      await expect(page.locator('ds-data-item label')).toHaveText('Custom')
    })
  })

  test.describe('slot assignment', () => {
    test('should assign slot="label" to the label and the default slot to the value when no slot is set', async ({
      page,
    }) => {
      await page.mount(`
        <ds-data>
          <ds-data-item>
            <ds-data-label>Name</ds-data-label>
            <ds-data-value>John</ds-data-value>
          </ds-data-item>
        </ds-data>
      `)

      await expect(page.locator('ds-data-label')).toHaveAttribute('slot', 'label')
      await expect(page.locator('ds-data-value')).toHaveAttribute('slot', '')
    })
  })

  test.describe('edit button', () => {
    test('should name the edit button with edit-label', async ({ page }) => {
      await page.mount(`
        <ds-data>
          <ds-data-item editable edit-label="Change name">
            <ds-data-label slot="label">Name</ds-data-label>
            <ds-data-value>John</ds-data-value>
          </ds-data-item>
        </ds-data>
      `)

      await expect(page.getByRole('button', { name: 'Change name', exact: true })).toBeVisible()
    })

    test('should name the edit button in the configured language when edit-label is not set', async ({ page }) => {
      await page.mount(`
        <ds-data>
          <ds-data-item editable>
            <ds-data-label slot="label">Name</ds-data-label>
            <ds-data-value>John</ds-data-value>
          </ds-data-item>
        </ds-data>
      `)
      const editButton = page.locator('ds-data-item .edit-button button')
      await expect(editButton).toHaveAccessibleName(i18nDsDataItem.de.editLabel)

      await page.locator('body > ds-root').evaluate((el: HTMLDsRootElement) => (el.language = 'fr'))

      await expect(editButton).toHaveAccessibleName(i18nDsDataItem.fr.editLabel)
    })

    test('should keep an explicit slot on ds-data-label', async ({ page }) => {
      await page.mount(`
        <ds-data>
          <ds-data-item>
            <ds-data-label slot="custom">Name</ds-data-label>
            <ds-data-value>John</ds-data-value>
          </ds-data-item>
        </ds-data>
      `)

      await expect(page.locator('ds-data-label')).toHaveAttribute('slot', 'custom')
    })
  })
})
