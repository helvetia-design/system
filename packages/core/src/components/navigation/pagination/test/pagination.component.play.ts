import { DsPagination, expect, test } from '@helvetia-design/playwright'
import type { Page } from '@playwright/test'

test.describe('dsChange — page click', () => {
  test('should fire dsChange with the clicked page number', async ({ page }) => {
    await page.mount(`<ds-pagination page-range="2" total-pages="20" value="10"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))
    const changeSpy = await pagination.el.spyOnEvent('dsChange')

    await pagination.clickPage(12)

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail(12)
  })

  test('should not fire dsChange when clicking the active page', async ({ page }) => {
    await page.mount(`<ds-pagination page-range="2" total-pages="20" value="10"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))
    const changeSpy = await pagination.el.spyOnEvent('dsChange')

    await pagination.clickPage(10)

    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await pagination.assertCurrentPage(10)
  })
})

test.describe('dsChange — next button', () => {
  test('should fire dsChange with value + 1 when clicking next', async ({ page }) => {
    await page.mount(`<ds-pagination page-range="2" total-pages="20" value="5"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))
    const changeSpy = await pagination.el.spyOnEvent('dsChange')

    await pagination.clickNext()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail(6)
  })

  test('should not fire dsChange when already on last page', async ({ page }) => {
    await page.mount(`<ds-pagination page-range="2" total-pages="5" value="5"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))
    const changeSpy = await pagination.el.spyOnEvent('dsChange')

    await pagination.assertNextToBeDisabled()
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })
})

test.describe('dsChange — previous button', () => {
  test('should fire dsChange with value - 1 when clicking previous', async ({ page }) => {
    await page.mount(`<ds-pagination page-range="2" total-pages="20" value="5"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))
    const changeSpy = await pagination.el.spyOnEvent('dsChange')

    await pagination.clickPrevious()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail(4)
  })

  test('should not fire dsChange when already on first page', async ({ page }) => {
    await page.mount(`<ds-pagination page-range="2" total-pages="20" value="1"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))
    const changeSpy = await pagination.el.spyOnEvent('dsChange')

    await pagination.assertPreviousToBeDisabled()
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })
})

test.describe('dsChange — next() method', () => {
  test('should fire dsChange and advance page via next() method', async ({ page }) => {
    await page.mount(`<ds-pagination page-range="2" total-pages="20" value="3"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))
    const changeSpy = await pagination.el.spyOnEvent('dsChange')

    await pagination.el.evaluate((el: HTMLDsPaginationElement) => el.next())

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail(4)
  })

  test('should not fire dsChange via next() when on last page', async ({ page }) => {
    await page.mount(`<ds-pagination page-range="2" total-pages="5" value="5"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))
    const changeSpy = await pagination.el.spyOnEvent('dsChange')

    await pagination.el.evaluate((el: HTMLDsPaginationElement) => el.next())

    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })
})

test.describe('dsChange — previous() method', () => {
  test('should fire dsChange and go back via previous() method', async ({ page }) => {
    await page.mount(`<ds-pagination page-range="2" total-pages="20" value="3"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))
    const changeSpy = await pagination.el.spyOnEvent('dsChange')

    await pagination.el.evaluate((el: HTMLDsPaginationElement) => el.previous())

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail(2)
  })

  test('should not fire dsChange via previous() when on first page', async ({ page }) => {
    await page.mount(`<ds-pagination page-range="2" total-pages="20" value="1"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))
    const changeSpy = await pagination.el.spyOnEvent('dsChange')

    await pagination.el.evaluate((el: HTMLDsPaginationElement) => el.previous())

    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })
})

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

    await expect(changeSpy).toHaveReceivedEventTimes(0)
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

// S13 — mobile layout flips at md (768px)
test.describe('breakpoint', () => {
  for (const [width, small] of [
    [767, true],
    [768, false],
  ] as const) {
    test(`should ${small ? '' : 'not '}use small page buttons at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.mount(`<ds-pagination page-range="2" total-pages="20" value="10"></ds-pagination>`)

      await expect(page.locator('ds-pagination button.ds-button').first()).toHaveClass(
        small ? /is-sm/ : /^((?!is-sm).)*$/,
      )
    })
  }
})

test.describe('dots variant', () => {
  test('should fire dsChange with its page when a dot is clicked', async ({ page }) => {
    await page.mount(`<ds-pagination total-pages="3" value="1" variant="dots"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))
    const changeSpy = await pagination.el.spyOnEvent('dsChange')

    await pagination.pageButtons.nth(2).click()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail(3)
  })

  test('should render counter text instead of a list when there are more than 5 dots', async ({ page }) => {
    await page.mount(`<ds-pagination total-pages="20" value="1" variant="dots"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))

    await expect(pagination.list).toHaveCount(0)
    await expect(pagination.counter.locator('[aria-hidden="true"]')).toHaveText(['1', '/', '20'])
  })

  test('should fire dsChange when next is clicked in the dots variant', async ({ page }) => {
    await page.mount(`<ds-pagination total-pages="3" value="1" variant="dots"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))
    const changeSpy = await pagination.el.spyOnEvent('dsChange')

    await pagination.clickNext()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail(2)
  })

  test('should expose the localised "x of y" counter text to assistive tech', async ({ page }) => {
    await page.mount(`<ds-pagination variant="dots" value="3" total-pages="10"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))

    await expect(pagination.nav).toMatchAriaSnapshot(`
      - navigation "Seitennavigation":
        - button "Vorherige Seite"
        - status: 3 von 10
        - button "Nächste Seite"
    `)
  })
})

test.describe('page buttons', () => {
  test('should label page buttons and mark the current page with aria-current="page"', async ({ page }) => {
    await page.mount(`<ds-pagination total-pages="5" value="3"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))

    await expect(pagination.pageButtons.nth(2)).toHaveAttribute('aria-label', 'Seite 3')
    await expect(pagination.pageButtons.nth(2)).toHaveAttribute('aria-current', 'page')
    await expect(pagination.pageButtons.nth(1)).not.toHaveAttribute('aria-current')
  })

  test('should label dots and mark the current page with aria-current="page"', async ({ page }) => {
    await page.mount(`<ds-pagination total-pages="3" value="2" variant="dots"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))

    await expect(pagination.pageButtons.nth(1)).toHaveAttribute('aria-label', 'Seite 2')
    await expect(pagination.pageButtons.nth(1)).toHaveAttribute('title', 'Seite 2')
    await expect(pagination.pageButtons.nth(1)).toHaveAttribute('aria-current', 'page')
    await expect(pagination.pageButtons.nth(0)).not.toHaveAttribute('aria-current')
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

test.describe('value out of range', () => {
  const appendWithListener = (page: Page, value: number, totalPages: number) =>
    page.evaluate(
      ([v, total]) => {
        const el = document.createElement('ds-pagination')
        ;(window as any).changes = []
        el.addEventListener('dsChange', ev => (window as any).changes.push((ev as CustomEvent).detail))
        el.setAttribute('value', String(v))
        el.setAttribute('total-pages', String(total))
        document.body.appendChild(el)
      },
      [value, totalPages],
    )

  test('should clamp a value above totalPages on mount and emit dsChange once', async ({ page }) => {
    await page.mount('')
    await appendWithListener(page, 8, 3)
    await page.waitForChanges()
    const pagination = new DsPagination(page.locator('ds-pagination'))

    await pagination.assertCurrentPage(3)
    await expect(pagination.el).toHaveAttribute('value', '3')
    expect(await page.evaluate(() => (window as any).changes)).toEqual([3])
  })

  test('should step back from the clamped page when previous is clicked', async ({ page }) => {
    await page.mount(`<ds-pagination page-range="2" total-pages="3" value="8"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))
    const changeSpy = await pagination.el.spyOnEvent('dsChange')

    await pagination.assertCurrentPage(3)
    await pagination.clickPrevious()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail(2)
    await pagination.assertCurrentPage(2)
  })

  test('should clamp to the new last page when totalPages shrinks and emit dsChange once', async ({ page }) => {
    await page.mount(`<ds-pagination page-range="2" total-pages="10" value="8"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))
    const changeSpy = await pagination.el.spyOnEvent('dsChange')

    await pagination.el.evaluate((el: HTMLDsPaginationElement) => {
      el.totalPages = 3
    })

    await pagination.assertCurrentPage(3)
    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail(3)

    await pagination.clickPrevious()

    await expect(changeSpy).toHaveReceivedEventTimes(2)
    await expect(changeSpy).toHaveReceivedEventDetail(2)
  })

  test('should clamp a value below 1 to the first page and emit dsChange once', async ({ page }) => {
    await page.mount(`<ds-pagination page-range="2" total-pages="3" value="5"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))
    const changeSpy = await pagination.el.spyOnEvent('dsChange')

    await pagination.el.evaluate((el: HTMLDsPaginationElement) => {
      el.value = 0
    })

    await pagination.assertCurrentPage(1)
    await pagination.assertPreviousToBeDisabled()
    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail(1)
  })

  test('should not emit dsChange for a value in range', async ({ page }) => {
    await page.mount(`<ds-pagination page-range="2" total-pages="3" value="2"></ds-pagination>`)
    const pagination = new DsPagination(page.locator('ds-pagination'))
    const changeSpy = await pagination.el.spyOnEvent('dsChange')

    await pagination.el.evaluate((el: HTMLDsPaginationElement) => {
      el.value = 3
    })

    await pagination.assertCurrentPage(3)
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('should not clamp or emit dsChange when totalPages is 0', async ({ page }) => {
    await page.mount('')
    await appendWithListener(page, 4, 0)
    await page.waitForChanges()
    const pagination = new DsPagination(page.locator('ds-pagination'))

    expect(await pagination.el.evaluate((el: HTMLDsPaginationElement) => el.value)).toBe(4)
    expect(await page.evaluate(() => (window as any).changes)).toEqual([])
  })

  test('should not clamp or emit dsChange when totalPages becomes NaN', async ({ page }) => {
    await page.mount('')
    await appendWithListener(page, 4, 10)
    await page.waitForChanges()
    const pagination = new DsPagination(page.locator('ds-pagination'))

    await pagination.el.evaluate((el: HTMLDsPaginationElement) => {
      el.totalPages = NaN
    })
    await page.waitForChanges()

    expect(await pagination.el.evaluate((el: HTMLDsPaginationElement) => el.value)).toBe(4)
    expect(await page.evaluate(() => (window as any).changes)).toEqual([])
  })
})
