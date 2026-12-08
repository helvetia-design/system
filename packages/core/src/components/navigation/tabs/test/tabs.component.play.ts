import { DsTabs, expect, test } from '@helvetia-design/playwright'
import type { Page } from '@playwright/test'

const PANELS = `
  <ds-tab name="a">Tab A</ds-tab>
  <ds-tab name="b">Tab B</ds-tab>
  <ds-tab name="c">Tab C</ds-tab>
  <ds-tab-panel for="a">Content A</ds-tab-panel>
  <ds-tab-panel for="b">Content B</ds-tab-panel>
  <ds-tab-panel for="c">Content C</ds-tab-panel>
`

test.describe('panels variant — initial state', () => {
  test('selects the first tab by default', async ({ page }) => {
    await page.mount(`<ds-tabs>${PANELS}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))

    await tabs.assertTabSelected('a')
    await tabs.assertPanelVisible('a')
    await tabs.assertPanelHidden('b')
    await tabs.assertPanelHidden('c')
  })

  test('respects a preset value prop', async ({ page }) => {
    await page.mount(`<ds-tabs value="b">${PANELS}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))

    await tabs.assertTabSelected('b')
    await tabs.assertPanelHidden('a')
    await tabs.assertPanelVisible('b')
  })
})

test.describe('panels variant — interaction', () => {
  test('clicking a tab shows its panel and hides the others', async ({ page }) => {
    await page.mount(`<ds-tabs>${PANELS}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))

    await tabs.selectTab('b')

    await tabs.assertTabSelected('b')
    await tabs.assertTabNotSelected('a')
    await tabs.assertPanelVisible('b')
    await tabs.assertPanelHidden('a')
    await tabs.assertPanelHidden('c')
  })

  test('clicking the already selected tab does not emit dsChange', async ({ page }) => {
    await page.mount(`<ds-tabs>${PANELS}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))
    const spy = await tabs.el.spyOnEvent('dsChange')

    await tabs.selectTab('a')

    expect(spy).toHaveReceivedEventTimes(0)
  })
})

test.describe('panels variant — dsChange event', () => {
  test('emits dsChange with the selected tab name', async ({ page }) => {
    await page.mount(`<ds-tabs>${PANELS}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))
    const spy = await tabs.el.spyOnEvent('dsChange')

    await tabs.selectTab('b')

    expect(spy).toHaveReceivedEventTimes(1)
    expect(spy).toHaveReceivedEventDetail({ value: 'b' })
  })

  test('emits dsChange on each tab switch', async ({ page }) => {
    await page.mount(`<ds-tabs>${PANELS}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))
    const spy = await tabs.el.spyOnEvent('dsChange')

    await tabs.selectTab('b')
    await tabs.selectTab('c')

    expect(spy).toHaveReceivedEventTimes(2)
    expect(spy).toHaveReceivedEventDetail({ value: 'c' })
  })
})

test.describe('panels variant — keyboard navigation', () => {
  test('ArrowRight moves to the next tab', async ({ page }) => {
    await page.mount(`<ds-tabs>${PANELS}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))

    await tabs.selectTab('a')
    await page.keyboard.press('ArrowRight')

    await tabs.assertTabSelected('b')
  })

  test('ArrowLeft moves to the previous tab', async ({ page }) => {
    await page.mount(`<ds-tabs value="b">${PANELS}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))

    await tabs.selectTab('b')
    await page.keyboard.press('ArrowLeft')

    await tabs.assertTabSelected('a')
  })

  test('Home moves to the first tab', async ({ page }) => {
    await page.mount(`<ds-tabs value="c">${PANELS}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))

    await tabs.selectTab('c')
    await page.keyboard.press('Home')

    await tabs.assertTabSelected('a')
  })

  test('End moves to the last tab', async ({ page }) => {
    await page.mount(`<ds-tabs>${PANELS}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))

    await tabs.selectTab('a')
    await page.keyboard.press('End')

    await tabs.assertTabSelected('c')
  })

  test('ArrowRight wraps from last to first', async ({ page }) => {
    await page.mount(`<ds-tabs value="c">${PANELS}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))

    await tabs.selectTab('c')
    await page.keyboard.press('ArrowRight')

    await tabs.assertTabSelected('a')
  })
})

test.describe('navigation variant', () => {
  test('does not emit dsChange when links are clicked', async ({ page }) => {
    await page.mount(`
      <ds-tabs label="Sections">
        <ds-tab name="first"><a href="/first" aria-current="page">First</a></ds-tab>
        <ds-tab name="second"><a href="/second">Second</a></ds-tab>
      </ds-tabs>
    `)
    const tabs = new DsTabs(page.locator('ds-tabs'))
    const spy = await tabs.el.spyOnEvent('dsChange')

    await tabs.tab('second').click()

    expect(spy).toHaveReceivedEventTimes(0)
  })

  test('marks the tab with aria-current as selected', async ({ page }) => {
    await page.mount(`
      <ds-tabs label="Sections">
        <ds-tab name="first"><a href="/first" aria-current="page">First</a></ds-tab>
        <ds-tab name="second"><a href="/second">Second</a></ds-tab>
      </ds-tabs>
    `)
    const tabs = new DsTabs(page.locator('ds-tabs'))

    await tabs.assertTabSelected('first')
    await tabs.assertTabNotSelected('second')
  })

  test('follows aria-current when a router moves it to another link', async ({ page }) => {
    await page.mount(`
      <ds-tabs label="Sections">
        <ds-tab name="first"><a href="/first" aria-current="page">First</a></ds-tab>
        <ds-tab name="second"><a href="/second">Second</a></ds-tab>
      </ds-tabs>
    `)
    const tabs = new DsTabs(page.locator('ds-tabs'))

    await page.evaluate(() => {
      document.querySelector('a[href="/first"]')!.removeAttribute('aria-current')
      document.querySelector('a[href="/second"]')!.setAttribute('aria-current', 'page')
    })

    await tabs.assertTabSelected('second')
    await tabs.assertTabNotSelected('first')
  })

  test('follows aria-current when a router replaces the link node', async ({ page }) => {
    await page.mount(`
      <ds-tabs label="Sections">
        <ds-tab name="first"><a href="/first" aria-current="page">First</a></ds-tab>
        <ds-tab name="second"><a href="/second">Second</a></ds-tab>
      </ds-tabs>
    `)
    const tabs = new DsTabs(page.locator('ds-tabs'))

    await page.evaluate(() => {
      document.querySelector('a[href="/first"]')!.remove()
      const link = document.createElement('a')
      link.href = '/second'
      link.setAttribute('aria-current', 'page')
      link.textContent = 'Second'
      const tab = document.querySelector('ds-tab[name="second"]')!
      tab.replaceChildren(link)
    })

    await tabs.assertTabSelected('second')
    await tabs.assertTabNotSelected('first')
  })

  test('keeps following aria-current after being moved in the DOM', async ({ page }) => {
    await page.mount(`
      <ds-tabs label="Sections">
        <ds-tab name="first"><a href="/first" aria-current="page">First</a></ds-tab>
        <ds-tab name="second"><a href="/second">Second</a></ds-tab>
      </ds-tabs>
    `)
    const tabs = new DsTabs(page.locator('ds-tabs'))

    await page.evaluate(() => {
      const newParent = document.createElement('div')
      document.body.appendChild(newParent)
      newParent.appendChild(document.querySelector('ds-tabs')!)
    })
    await page.waitForChanges()
    await page.evaluate(() => {
      document.querySelector('a[href="/first"]')!.removeAttribute('aria-current')
      document.querySelector('a[href="/second"]')!.setAttribute('aria-current', 'page')
    })

    await tabs.assertTabSelected('second')
    await tabs.assertTabNotSelected('first')
  })

  test('follows aria-current changes made while detached', async ({ page }) => {
    await page.mount(`
      <ds-tabs label="Sections">
        <ds-tab name="first"><a href="/first" aria-current="page">First</a></ds-tab>
        <ds-tab name="second"><a href="/second">Second</a></ds-tab>
      </ds-tabs>
    `)
    const tabs = new DsTabs(page.locator('ds-tabs'))
    await tabs.assertTabSelected('first')

    await page.evaluate(() => {
      const el = document.querySelector('ds-tabs')!
      const parent = el.parentElement!
      el.remove()
      el.querySelector('a[href="/first"]')!.removeAttribute('aria-current')
      el.querySelector('a[href="/second"]')!.setAttribute('aria-current', 'page')
      parent.appendChild(el)
    })

    await tabs.assertTabSelected('second')
    await tabs.assertTabNotSelected('first')
  })
})

test.describe('without ResizeObserver', () => {
  test('renders without throwing', async ({ page }) => {
    await page.addInitScript(() => {
      delete (window as any).ResizeObserver
    })
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text())
    })

    await page.mount(`<ds-tabs>${PANELS}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))

    await tabs.assertTabSelected('a')
    expect(errors).toEqual([])
  })
})

test.describe('moved in the DOM', () => {
  test('should still track tablist overflow on scroll after being moved', async ({ page }) => {
    const tabs = Array.from({ length: 10 }, (_, i) => `<ds-tab name="t${i}">Tab number ${i}</ds-tab>`).join('')
    await page.mount(`<ds-tabs style="width:240px">${tabs}</ds-tabs>`)
    const dsTabs = new DsTabs(page.locator('ds-tabs'))
    await expect(dsTabs.el).toHaveClass(/can-scroll-right/)

    await page.evaluate(() => {
      const newParent = document.createElement('div')
      document.body.appendChild(newParent)
      newParent.appendChild(document.querySelector('ds-tabs')!)
    })
    await page.waitForChanges()
    await dsTabs.el.locator('[part="tablist"]').evaluate(el => el.scrollTo({ left: el.scrollWidth }))

    await expect(dsTabs.el).toHaveClass(/can-scroll-left/)
  })
})

test.describe('motion', () => {
  const spyScrollBehavior = (page: Page) =>
    page.evaluate(() => {
      const calls: (ScrollBehavior | undefined)[] = ((window as any).scrollCalls = [])
      for (const method of ['scrollBy', 'scrollIntoView'] as const) {
        const original = Element.prototype[method] as any
        ;(Element.prototype as any)[method] = function (this: Element, ...args: any[]) {
          calls.push(args[0]?.behavior)
          return original.apply(this, args)
        }
      }
    })
  const scrollCalls = (page: Page) => page.evaluate(() => (window as any).scrollCalls)

  test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }))

  test('under reduced motion the scroll buttons jump instead of smooth-scrolling', async ({ page }) => {
    const tabs = Array.from({ length: 10 }, (_, i) => `<ds-tab name="t${i}">Tab number ${i}</ds-tab>`).join('')
    await page.mount(`<ds-tabs style="width:240px">${tabs}</ds-tabs>`)
    const dsTabs = new DsTabs(page.locator('ds-tabs'))
    await expect(dsTabs.el).toHaveClass(/can-scroll-right/)
    await spyScrollBehavior(page)

    await dsTabs.el.locator('.scroll-btn--next').click()

    expect(await scrollCalls(page)).toEqual(['auto'])
    await expect(dsTabs.el.locator('[part="tablist"]')).toHaveCSS('scroll-behavior', 'auto')
  })

  test('under reduced motion keyboard selection scrolls the tab into view without smooth-scrolling', async ({
    page,
  }) => {
    await page.mount(`<ds-tabs>${PANELS}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))
    await tabs.selectTab('a')
    await spyScrollBehavior(page)

    await page.keyboard.press('ArrowRight')

    await tabs.assertTabSelected('b')
    expect(await scrollCalls(page)).toEqual(['auto'])
  })
})
