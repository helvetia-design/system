import { DsBadge, DsTabs, expect, test } from '@helvetia-design/playwright'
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

test.describe('panels variant — stale value', () => {
  const PAIR = `
    <ds-tab name="a">Tab A</ds-tab>
    <ds-tab name="b">Tab B</ds-tab>
    <ds-tab-panel for="a">Content A</ds-tab-panel>
    <ds-tab-panel for="b">Content B</ds-tab-panel>
  `

  const appendWithListener = (page: Page, html: string, value?: string) =>
    page.evaluate(
      ({ html: markup, value: initial }) => {
        const el = document.createElement('ds-tabs')
        ;(window as any).changes = []
        el.addEventListener('dsChange', ev => (window as any).changes.push((ev as CustomEvent).detail))
        if (initial) el.setAttribute('value', initial)
        el.innerHTML = markup
        document.body.appendChild(el)
      },
      { html, value },
    )

  test('does not emit dsChange for the initial default', async ({ page }) => {
    await page.mount('')
    await appendWithListener(page, PAIR)
    const tabs = new DsTabs(page.locator('ds-tabs'))

    await tabs.assertTabSelected('a')
    await page.waitForChanges()
    expect(await page.evaluate(() => (window as any).changes)).toEqual([])
  })

  test('falls back to the first tab when the value matches no tab on mount', async ({ page }) => {
    await page.mount('')
    await appendWithListener(page, PAIR, 'missing')
    const tabs = new DsTabs(page.locator('ds-tabs'))

    await tabs.assertTabSelected('a')
    await expect(tabs.tab('a')).toHaveAttribute('tabindex', '0')
    await tabs.assertPanelVisible('a')
    await tabs.assertPanelHidden('b')
    await page.waitForChanges()
    expect(await page.evaluate(() => (window as any).changes)).toEqual([{ value: 'a' }])
  })

  test('falls back to the first tab when value is set to an unknown name', async ({ page }) => {
    await page.mount(`<ds-tabs value="b">${PAIR}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))
    const spy = await tabs.el.spyOnEvent('dsChange')

    await tabs.el.evaluate((el: HTMLDsTabsElement) => (el.value = 'missing'))

    await tabs.assertTabSelected('a')
    await expect(tabs.tab('a')).toHaveAttribute('tabindex', '0')
    await expect(tabs.tab('b')).toHaveAttribute('tabindex', '-1')
    await tabs.assertPanelVisible('a')
    await page.waitForChanges()
    await expect(spy).toHaveReceivedEventTimes(1)
    await expect(spy).toHaveReceivedEventDetail({ value: 'a' })
  })

  test('falls back to the first remaining tab when the selected tab is removed', async ({ page }) => {
    await page.mount(`<ds-tabs value="b">${PANELS}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))
    const spy = await tabs.el.spyOnEvent('dsChange')

    await tabs.el.evaluate(el => {
      el.querySelector('ds-tab[name="b"]')?.remove()
      el.querySelector('ds-tab-panel[for="b"]')?.remove()
    })

    await tabs.assertTabSelected('a')
    await expect(tabs.tab('a')).toHaveAttribute('tabindex', '0')
    await expect(tabs.tab('c')).toHaveAttribute('tabindex', '-1')
    await tabs.assertPanelVisible('a')
    await page.waitForChanges()
    await expect(spy).toHaveReceivedEventTimes(1)
    await expect(spy).toHaveReceivedEventDetail({ value: 'a' })
  })

  test('keeps the value when the matching tab is appended in the same task', async ({ page }) => {
    await page.mount('<ds-tabs></ds-tabs>')
    const tabs = new DsTabs(page.locator('ds-tabs'))
    const spy = await tabs.el.spyOnEvent('dsChange')

    await tabs.el.evaluate((el: HTMLDsTabsElement) => {
      el.value = 'c'
      for (const name of ['a', 'b', 'c']) {
        const tab = document.createElement('ds-tab')
        tab.setAttribute('name', name)
        tab.textContent = `Tab ${name}`
        el.appendChild(tab)
        const panel = document.createElement('ds-tab-panel')
        panel.setAttribute('for', name)
        panel.textContent = `Content ${name}`
        el.appendChild(panel)
      }
    })

    await tabs.assertTabSelected('c')
    await tabs.assertPanelVisible('c')
    expect(await tabs.el.evaluate((el: HTMLDsTabsElement) => el.value)).toBe('c')
    await page.waitForChanges()
    await expect(spy).toHaveReceivedEventTimes(0)
  })

  test('does not select a fallback or emit dsChange for an unknown value in the navigation variant', async ({
    page,
  }) => {
    await page.mount('')
    await appendWithListener(
      page,
      `<ds-tab name="first"><a href="/first">First</a></ds-tab>
       <ds-tab name="second"><a href="/second">Second</a></ds-tab>`,
      'missing',
    )
    await page.waitForChanges()
    const tabs = new DsTabs(page.locator('ds-tabs'))

    await tabs.assertTabNotSelected('first')
    await tabs.assertTabNotSelected('second')
    expect(await tabs.el.evaluate((el: HTMLDsTabsElement) => el.value)).toBe('missing')
    expect(await page.evaluate(() => (window as any).changes)).toEqual([])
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

    await expect(spy).toHaveReceivedEventTimes(0)
  })
})

test.describe('panels variant — dsChange event', () => {
  test('emits dsChange with the selected tab name', async ({ page }) => {
    await page.mount(`<ds-tabs>${PANELS}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))
    const spy = await tabs.el.spyOnEvent('dsChange')

    await tabs.selectTab('b')

    await expect(spy).toHaveReceivedEventTimes(1)
    await expect(spy).toHaveReceivedEventDetail({ value: 'b' })
  })

  test('emits dsChange on each tab switch', async ({ page }) => {
    await page.mount(`<ds-tabs>${PANELS}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))
    const spy = await tabs.el.spyOnEvent('dsChange')

    await tabs.selectTab('b')
    await tabs.selectTab('c')

    await expect(spy).toHaveReceivedEventTimes(2)
    await expect(spy).toHaveReceivedEventDetail({ value: 'c' })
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

  test('ArrowLeft wraps from first to last', async ({ page }) => {
    await page.mount(`<ds-tabs>${PANELS}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))

    await tabs.selectTab('a')
    await page.keyboard.press('ArrowLeft')

    await tabs.assertTabSelected('c')
  })

  test('ArrowDown/ArrowUp move between tabs in vertical mode', async ({ page }) => {
    await page.mount(`<ds-tabs vertical>${PANELS}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))

    await tabs.selectTab('a')
    await page.keyboard.press('ArrowDown')
    await tabs.assertTabSelected('b')

    await page.keyboard.press('ArrowUp')
    await tabs.assertTabSelected('a')

    await page.keyboard.press('ArrowRight')
    await tabs.assertTabSelected('a')
  })

  test('Enter and Space on a focused tab select it', async ({ page }) => {
    await page.mount(`<ds-tabs>${PANELS}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))

    await tabs.tab('b').focus()
    await page.keyboard.press('Enter')
    await tabs.assertTabSelected('b')

    await tabs.tab('c').focus()
    await page.keyboard.press(' ')
    await tabs.assertTabSelected('c')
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

    await expect(spy).toHaveReceivedEventTimes(0)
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

test.describe('inline badge', () => {
  // seam 15
  test('a badge without color sits inline after the label and is tinted', async ({ page }) => {
    await page.mount(
      `<ds-tabs><ds-tab name="a">Inbox<ds-badge size="sm" value="3" label="3 unread"></ds-badge></ds-tab><ds-tab-panel for="a">A</ds-tab-panel></ds-tabs>`,
    )
    const badge = new DsBadge(page.locator('ds-badge'))

    await badge.assertInlineIn(page.locator('ds-tab'))
    await badge.assertTinted()
  })

  test('color="danger" keeps the solid badge', async ({ page }) => {
    await page.mount(
      `<ds-tabs><ds-tab name="a">Inbox<ds-badge size="sm" color="danger" value="3" label="3 unread"></ds-badge></ds-tab><ds-tab-panel for="a">A</ds-tab-panel></ds-tabs>`,
    )
    const badge = new DsBadge(page.locator('ds-badge'))

    await badge.assertInlineIn(page.locator('ds-tab'))
    await badge.assertSolid()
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

test.describe('scroll buttons', () => {
  test('next scroll button scrolls the tablist', async ({ page }) => {
    const tabs = Array.from({ length: 10 }, (_, i) => `<ds-tab name="t${i}">Tab number ${i}</ds-tab>`).join('')
    await page.mount(`<ds-tabs style="width:240px">${tabs}</ds-tabs>`)
    const dsTabs = new DsTabs(page.locator('ds-tabs'))
    await expect(dsTabs.el).toHaveClass(/can-scroll-right/)

    await dsTabs.scrollNextButton.click()

    await expect.poll(() => dsTabs.tablist.evaluate(el => el.scrollLeft)).toBeGreaterThan(0)
  })
})

test.describe('label', () => {
  test('names the tablist in panels mode', async ({ page }) => {
    await page.mount(`<ds-tabs label="Account sections">${PANELS}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))

    await expect(tabs.tablist).toHaveAttribute('role', 'tablist')
    await expect(tabs.tablist).toHaveAttribute('aria-label', 'Account sections')
  })
})

test.describe('panels variant — ARIA wiring', () => {
  test('links each tab to its panel', async ({ page }) => {
    await page.mount(`<ds-tabs>${PANELS}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))

    for (const name of ['a', 'b', 'c']) {
      const tabId = await tabs.tab(name).getAttribute('id')
      const panelId = await tabs.panel(name).getAttribute('id')
      await expect(tabs.tab(name)).toHaveAttribute('id', /^ds-tab-\d+$/)
      await expect(tabs.panel(name)).toHaveAttribute('id', /^ds-tab-panel-\d+$/)
      await expect(tabs.tab(name)).toHaveAttribute('aria-controls', panelId!)
      await expect(tabs.panel(name)).toHaveAttribute('aria-labelledby', tabId!)
    }

    await expect(tabs.panel('a')).toHaveAttribute('tabindex', '0')
    await expect(tabs.panel('a')).not.toHaveAttribute('aria-hidden')
    for (const name of ['b', 'c']) {
      await expect(tabs.panel(name)).toHaveAttribute('aria-hidden', 'true')
      await expect(tabs.panel(name)).toHaveAttribute('tabindex', '-1')
    }
  })

  test('does not set aria-label on the tablist without a label', async ({ page }) => {
    await page.mount(`<ds-tabs>${PANELS}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))

    await expect(tabs.tablist).toHaveAttribute('role', 'tablist')
    await expect(tabs.tablist).not.toHaveAttribute('aria-label')
  })
})

test.describe('navigation variant — label', () => {
  test('leaves the tablist unlabelled in the navigation variant', async ({ page }) => {
    await page.mount(`
      <ds-tabs label="Sections">
        <ds-tab name="first"><a href="/first" aria-current="page">First</a></ds-tab>
        <ds-tab name="second"><a href="/second">Second</a></ds-tab>
      </ds-tabs>
    `)
    const tabs = new DsTabs(page.locator('ds-tabs'))

    await expect(tabs.tablist).not.toHaveAttribute('aria-label')
    await expect(tabs.el.locator('nav')).toHaveAttribute('aria-label', 'Sections')
  })
})

test.describe('anatomy parts', () => {
  test('exposes the indicator and the scroll buttons as parts', async ({ page }) => {
    await page.mount(`<ds-tabs>${PANELS}</ds-tabs>`)
    const tabs = new DsTabs(page.locator('ds-tabs'))

    await expect(tabs.el.locator('[part="indicator"]')).toHaveCount(1)
    await expect(tabs.el.locator('[part="scroll-button"]')).toHaveCount(2)
  })
})

test.describe('vertical layout', () => {
  const gapOf = (page: Page) => page.locator('ds-tabs').evaluate(el => getComputedStyle(el).columnGap)

  test('keeps 24px between the tablist and the panel on desktop', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.mount(`<ds-tabs vertical>${PANELS}</ds-tabs>`)

    expect(await gapOf(page)).toBe('24px')
  })

  test('keeps 16px between the tablist and the panel on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 900 })
    await page.mount(`<ds-tabs vertical>${PANELS}</ds-tabs>`)

    expect(await gapOf(page)).toBe('16px')
  })
})
