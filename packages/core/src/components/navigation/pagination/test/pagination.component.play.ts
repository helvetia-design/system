import { DsPagination, expect, test } from '@helvetia-design/playwright'

test.describe('dsChange — page click', () => {
  test('should fire dsChange with the clicked page number', async ({ page }) => {
    await page.mount(`<ds-pagination page-range="2" total-pages="20" value="10"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))
    const changeSpy = await pagination.el.spyOnEvent('dsChange')

    await pagination.clickPage(12)

    expect(changeSpy).toHaveReceivedEventTimes(1)
    expect(changeSpy).toHaveReceivedEventDetail(12)
  })

  test('should not fire dsChange when clicking the active page', async ({ page }) => {
    await page.mount(`<ds-pagination page-range="2" total-pages="20" value="10"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))
    const changeSpy = await pagination.el.spyOnEvent('dsChange')

    await pagination.clickPage(10)

    expect(changeSpy).toHaveReceivedEventTimes(0)
    await pagination.assertCurrentPage(10)
  })
})

test.describe('dsChange — next button', () => {
  test('should fire dsChange with value + 1 when clicking next', async ({ page }) => {
    await page.mount(`<ds-pagination page-range="2" total-pages="20" value="5"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))
    const changeSpy = await pagination.el.spyOnEvent('dsChange')

    await pagination.clickNext()

    expect(changeSpy).toHaveReceivedEventTimes(1)
    expect(changeSpy).toHaveReceivedEventDetail(6)
  })

  test('should not fire dsChange when already on last page', async ({ page }) => {
    await page.mount(`<ds-pagination page-range="2" total-pages="5" value="5"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))
    const changeSpy = await pagination.el.spyOnEvent('dsChange')

    await pagination.assertNextToBeDisabled()
    expect(changeSpy).toHaveReceivedEventTimes(0)
  })
})

test.describe('dsChange — previous button', () => {
  test('should fire dsChange with value - 1 when clicking previous', async ({ page }) => {
    await page.mount(`<ds-pagination page-range="2" total-pages="20" value="5"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))
    const changeSpy = await pagination.el.spyOnEvent('dsChange')

    await pagination.clickPrevious()

    expect(changeSpy).toHaveReceivedEventTimes(1)
    expect(changeSpy).toHaveReceivedEventDetail(4)
  })

  test('should not fire dsChange when already on first page', async ({ page }) => {
    await page.mount(`<ds-pagination page-range="2" total-pages="20" value="1"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))
    const changeSpy = await pagination.el.spyOnEvent('dsChange')

    await pagination.assertPreviousToBeDisabled()
    expect(changeSpy).toHaveReceivedEventTimes(0)
  })
})

// test.describe('dsChange — next() method', () => {
//   test('should fire dsChange and advance page via next() method', async ({ page }) => {
//     await page.mount(`<ds-pagination page-range="2" total-pages="20" value="3"></ds-pagination>`)
//     const pagination = new DsPagination(page.locator('ds-pagination'))
//     const changeSpy = await pagination.el.spyOnEvent('dsChange')

//     await pagination.el.callMethod('next')

//     expect(changeSpy).toHaveReceivedEventTimes(1)
//     expect(changeSpy).toHaveReceivedEventDetail(4)
//   })

//   test('should not fire dsChange via next() when on last page', async ({ page }) => {
//     await page.mount(`<ds-pagination page-range="2" total-pages="5" value="5"></ds-pagination>`)
//     const pagination = new DsPagination(page.locator('ds-pagination'))
//     const changeSpy = await pagination.el.spyOnEvent('dsChange')

//     await pagination.el.callMethod('next')

//     expect(changeSpy).toHaveReceivedEventTimes(0)
//   })
// })

// test.describe('dsChange — previous() method', () => {
//   test('should fire dsChange and go back via previous() method', async ({ page }) => {
//     await page.mount(`<ds-pagination page-range="2" total-pages="20" value="3"></ds-pagination>`)
//     const pagination = new DsPagination(page.locator('ds-pagination'))
//     const changeSpy = await pagination.el.spyOnEvent('dsChange')

//     await pagination.el.callMethod('previous')

//     expect(changeSpy).toHaveReceivedEventTimes(1)
//     expect(changeSpy).toHaveReceivedEventDetail(2)
//   })

//   test('should not fire dsChange via previous() when on first page', async ({ page }) => {
//     await page.mount(`<ds-pagination page-range="2" total-pages="20" value="1"></ds-pagination>`)
//     const pagination = new DsPagination(page.locator('ds-pagination'))
//     const changeSpy = await pagination.el.spyOnEvent('dsChange')

//     await pagination.el.callMethod('previous')

//     expect(changeSpy).toHaveReceivedEventTimes(0)
//   })
// })

test.describe('disabled', () => {
  test('should hide navigation buttons when disabled', async ({ page }) => {
    await page.mount(`<ds-pagination page-range="2" total-pages="20" value="5" disabled></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))

    await pagination.assertToBeDisabled()
    await expect(pagination.previousButton).toBeHidden()
    await expect(pagination.nextButton).toBeHidden()
  })

  test('should not fire dsChange via keyboard when disabled', async ({ page }) => {
    await page.mount(`<ds-pagination page-range="2" total-pages="20" value="5" disabled></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))
    const changeSpy = await pagination.el.spyOnEvent('dsChange')

    await expect(pagination.el.locator('button[part="page"]').first()).toBeDisabled()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')

    expect(changeSpy).toHaveReceivedEventTimes(0)
    await pagination.assertCurrentPage(5)
  })
})

test.describe('totalPages', () => {
  test('should render no pages when totalPages is 0', async ({ page }) => {
    await page.mount(`<ds-pagination total-pages="0"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))

    await expect(pagination.el.locator('button[part="page"]')).toHaveCount(0)
    await pagination.assertNextToBeDisabled()
  })
})

test.describe('focus order', () => {
  test('should match the visual order: previous, pages, next', async ({ page }) => {
    await page.mount(`<ds-pagination total-pages="3" value="2"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))

    const order = await pagination.el.locator('#nav > *').evaluateAll(els => els.map(el => el.getAttribute('part')))
    expect(order).toEqual(['previous', 'list', 'next'])
  })
})

test.describe('value', () => {
  test('should reflect the initial value as the active page', async ({ page }) => {
    await page.mount(`<ds-pagination page-range="2" total-pages="20" value="7"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))

    await pagination.assertCurrentPage(7)
  })
})

test.describe('sticky', () => {
  test('should apply top when sticky is enabled after load and clear it when disabled', async ({ page }) => {
    await page.mount(`<ds-pagination total-pages="5" top="40"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))

    await pagination.el.evaluate((el: HTMLDsPaginationElement) => {
      el.sticky = true
    })
    await expect(pagination.el).toHaveCSS('top', '40px')

    await pagination.el.evaluate((el: HTMLDsPaginationElement) => {
      el.sticky = false
    })
    await expect.poll(() => pagination.el.evaluate(el => (el as HTMLElement).style.top)).toBe('')
  })

  test('should keep a consumer inline top when not sticky', async ({ page }) => {
    await page.mount(`<ds-pagination total-pages="5" style="top: 8px"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))

    await expect(pagination.el).toHaveCSS('top', '8px')
    await pagination.el.evaluate((el: HTMLDsPaginationElement) => {
      el.top = 30
    })
    await expect(pagination.el).toHaveCSS('top', '8px')
  })

  test('should apply top initially when sticky', async ({ page }) => {
    await page.mount(`<ds-pagination total-pages="5" sticky top="24"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))

    await expect(pagination.el).toHaveCSS('top', '24px')
  })

  test('should update top while sticky', async ({ page }) => {
    await page.mount(`<ds-pagination total-pages="5" sticky top="24"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))

    await pagination.el.evaluate((el: HTMLDsPaginationElement) => {
      el.top = 50
    })
    await expect(pagination.el).toHaveCSS('top', '50px')
  })
})
