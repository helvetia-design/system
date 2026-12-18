import { DsCarousel, expect, test } from '@helvetia-design/playwright'
import type { Page } from '@playwright/test'

const ITEMS = `
  <ds-carousel-item name="s1"><div style="height:150px">Slide 1</div></ds-carousel-item>
  <ds-carousel-item name="s2"><div style="height:150px">Slide 2</div></ds-carousel-item>
  <ds-carousel-item name="s3"><div style="height:150px">Slide 3</div></ds-carousel-item>
`

// let the IntersectionObserver's initial fire and any follow-up render pass
const settle = (page: Page) =>
  page.evaluate(
    () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 100)))),
  )

test.describe('image variant — initial state', () => {
  test('selects the first item by default', async ({ page }) => {
    await page.mount(`<ds-carousel>${ITEMS}</ds-carousel>`)
    const carousel = new DsCarousel(page.locator('ds-carousel'))

    await carousel.assertItemSelected('s1')
    await carousel.assertItemNotSelected('s2')
  })

  test('respects a preset value prop', async ({ page }) => {
    await page.mount(`<ds-carousel value="s2">${ITEMS}</ds-carousel>`)
    const carousel = new DsCarousel(page.locator('ds-carousel'))

    await carousel.assertItemSelected('s2')
    await carousel.assertItemNotSelected('s1')
  })

  test('scrolls the track to a preset value', async ({ page }) => {
    await page.mount(`<ds-carousel style="width:300px" value="s3">${ITEMS}</ds-carousel>`)
    const track = page.locator('ds-carousel .carousel-track')

    await expect.poll(() => track.evaluate(el => el.scrollLeft)).toBeGreaterThan(0)
  })

  test('scrolls the track when value is set later', async ({ page }) => {
    await page.mount(`<ds-carousel style="width:300px">${ITEMS}</ds-carousel>`)
    await page.locator('ds-carousel').evaluate((el: HTMLDsCarouselElement) => (el.value = 's3'))

    const track = page.locator('ds-carousel .carousel-track')

    await expect.poll(() => track.evaluate(el => el.scrollLeft)).toBeGreaterThan(0)
  })
})

test.describe('stale value', () => {
  const pageOf = (page: Page, index: number) => page.locator('ds-carousel ds-pagination').locator('.dot').nth(index)

  const appendWithListener = (page: Page, html: string, attrs: Record<string, string>) =>
    page.evaluate(
      ({ html: markup, attrs: attributes }) => {
        const el = document.createElement('ds-carousel')
        ;(window as any).changes = []
        el.addEventListener('dsChange', ev => (window as any).changes.push((ev as CustomEvent).detail))
        for (const [name, v] of Object.entries(attributes)) el.setAttribute(name, v)
        el.innerHTML = markup
        document.body.appendChild(el)
      },
      { html, attrs },
    )

  const track = (page: Page) => page.locator('ds-carousel .carousel-track')

  // `none` has no ds-pagination to repair the selection, so the carousel has to correct itself.
  for (const controls of ['dots', 'none']) {
    const mountItems = (page: Page & { mount: (html: string) => Promise<void> }, value: string) =>
      page.mount(`<ds-carousel style="width:300px" controls="${controls}" value="${value}">${ITEMS}</ds-carousel>`)

    test.describe(`controls="${controls}"`, () => {
      test('falls back to the first item when the selected item is removed', async ({ page }) => {
        await mountItems(page, 's2')
        const carousel = new DsCarousel(page.locator('ds-carousel'))
        const spy = await carousel.el.spyOnEvent('dsChange')

        await carousel.item('s2').evaluate(el => el.remove())

        await carousel.assertItemSelected('s1')
        await settle(page)
        await expect(spy).toHaveReceivedEventTimes(1)
        await expect(spy).toHaveReceivedEventDetail({ value: 's1' })
      })

      test('starts keyboard navigation from the fallback item', async ({ page }) => {
        await mountItems(page, 's2')
        const carousel = new DsCarousel(page.locator('ds-carousel'))
        await carousel.item('s2').evaluate(el => el.remove())
        await carousel.assertItemSelected('s1')

        await page.locator('ds-carousel .carousel-track').focus()
        await page.keyboard.press('ArrowRight')
        await carousel.assertItemSelected('s3')

        await page.keyboard.press('Home')
        await page.keyboard.press('ArrowLeft')
        await carousel.assertItemSelected('s3')
      })

      test('emits dsChange once when the selected last item is removed', async ({ page }) => {
        await mountItems(page, 's3')
        const carousel = new DsCarousel(page.locator('ds-carousel'))
        const spy = await carousel.el.spyOnEvent('dsChange')

        await carousel.item('s3').evaluate(el => el.remove())

        await carousel.assertItemSelected('s1')
        await settle(page)
        await expect(spy).toHaveReceivedEventTimes(1)
        await expect(spy).toHaveReceivedEventDetail({ value: 's1' })
      })

      test('falls back to the first item when value is set to an unknown name', async ({ page }) => {
        await mountItems(page, 's2')
        const carousel = new DsCarousel(page.locator('ds-carousel'))
        const spy = await carousel.el.spyOnEvent('dsChange')

        await carousel.el.evaluate((el: HTMLDsCarouselElement) => (el.value = 'missing'))

        await carousel.assertItemSelected('s1')
        await settle(page)
        await expect(spy).toHaveReceivedEventTimes(1)
        await expect(spy).toHaveReceivedEventDetail({ value: 's1' })
      })
    })
  }

  test('syncs the pagination to the first item after the selected last item is removed', async ({ page }) => {
    await page.mount(`<ds-carousel style="width:300px" value="s3">${ITEMS}</ds-carousel>`)
    const carousel = new DsCarousel(page.locator('ds-carousel'))
    const spy = await carousel.el.spyOnEvent('dsChange')

    await carousel.item('s3').evaluate(el => el.remove())

    await expect(pageOf(page, 0)).toHaveAttribute('aria-current', 'page')
    await settle(page)
    await expect(spy).toHaveReceivedEventTimes(1)
    await expect(spy).toHaveReceivedEventDetail({ value: 's1' })
  })

  test('falls back to the first item on mount when the value matches no item', async ({ page }) => {
    await page.mount('')
    await appendWithListener(page, ITEMS, { controls: 'none', value: 'missing' })
    const carousel = new DsCarousel(page.locator('ds-carousel'))

    await carousel.assertItemSelected('s1')
    await settle(page)
    expect(await page.evaluate(() => (window as any).changes)).toEqual([{ value: 's1' }])
  })

  test('marks the first dot current and emits dsChange once when the value matches no item on mount', async ({
    page,
  }) => {
    await page.mount('')
    await appendWithListener(page, ITEMS, { value: 'missing', style: 'width:300px' })

    await expect(pageOf(page, 0)).toHaveAttribute('aria-current', 'page')
    await settle(page)
    expect(await page.evaluate(() => (window as any).changes)).toEqual([{ value: 's1' }])
  })

  test('scrolls the slide track back to the first item when the selected last item is removed', async ({ page }) => {
    await page.mount(`<ds-carousel variant="slide" style="width:300px" value="s3">${ITEMS}</ds-carousel>`)
    const carousel = new DsCarousel(page.locator('ds-carousel'))
    await expect.poll(() => track(page).evaluate(el => el.scrollLeft)).toBeGreaterThan(0)
    await settle(page)
    const spy = await carousel.el.spyOnEvent('dsChange')

    await carousel.item('s3').evaluate(el => el.remove())

    await carousel.assertItemSelected('s1')
    await expect.poll(() => track(page).evaluate(el => el.scrollLeft)).toBe(0)
    await settle(page)
    await expect(spy).toHaveReceivedEventTimes(1)
    await expect(spy).toHaveReceivedEventDetail({ value: 's1' })
  })

  test('scrolls the slide track back to the first item when value is set to an unknown name', async ({ page }) => {
    await page.mount(`<ds-carousel variant="slide" style="width:300px">${ITEMS}</ds-carousel>`)
    const carousel = new DsCarousel(page.locator('ds-carousel'))
    await settle(page)
    await carousel.el.evaluate((el: HTMLDsCarouselElement) => (el.value = 's2'))
    await carousel.assertItemSelected('s2')
    await expect.poll(() => track(page).evaluate(el => el.scrollLeft)).toBeGreaterThan(0)
    await settle(page)
    const spy = await carousel.el.spyOnEvent('dsChange')

    await carousel.el.evaluate((el: HTMLDsCarouselElement) => (el.value = 'missing'))

    await carousel.assertItemSelected('s1')
    await expect.poll(() => track(page).evaluate(el => el.scrollLeft)).toBe(0)
    await settle(page)
    await expect(spy).toHaveReceivedEventTimes(1)
    await expect(spy).toHaveReceivedEventDetail({ value: 's1' })
  })

  test('keeps the value when the matching item is appended in the same task', async ({ page }) => {
    await page.mount('<ds-carousel style="width:300px"></ds-carousel>')
    const carousel = new DsCarousel(page.locator('ds-carousel'))
    const spy = await carousel.el.spyOnEvent('dsChange')

    await carousel.el.evaluate((el: HTMLDsCarouselElement) => {
      el.value = 's3'
      for (const name of ['s1', 's2', 's3']) {
        const item = document.createElement('ds-carousel-item')
        item.setAttribute('name', name)
        item.textContent = name
        el.appendChild(item)
      }
    })

    await carousel.assertItemSelected('s3')
    await settle(page)
    expect(await carousel.el.evaluate((el: HTMLDsCarouselElement) => el.value)).toBe('s3')
    await expect(spy).toHaveReceivedEventTimes(0)
  })
})

test.describe('image variant — page scroll', () => {
  const belowFold = (attrs = '') =>
    `<div style="height:1500px"></div><ds-carousel style="width:300px" ${attrs}>${ITEMS}</ds-carousel>`

  test('does not scroll the window when a preset value initialises below the fold', async ({ page }) => {
    await page.mount(belowFold('value="s3"'))
    const track = page.locator('ds-carousel .carousel-track')

    await expect.poll(() => track.evaluate(el => el.scrollLeft)).toBeGreaterThan(0)
    await settle(page)
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
  })

  test('does not scroll the window when value changes below the fold', async ({ page }) => {
    await page.mount(belowFold())
    await page.locator('ds-carousel').evaluate((el: HTMLDsCarouselElement) => (el.value = 's3'))
    const track = page.locator('ds-carousel .carousel-track')

    await expect.poll(() => track.evaluate(el => el.scrollLeft)).toBeGreaterThan(0)
    await settle(page)
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
  })
})

test.describe('slide variant — keyboard', () => {
  const focusTrack = (page: Page) => page.locator('ds-carousel .carousel-track').focus()

  test('wraps from the last item to the first on ArrowRight', async ({ page }) => {
    await page.mount(`<ds-carousel style="width:300px" value="s3">${ITEMS}</ds-carousel>`)
    const carousel = new DsCarousel(page.locator('ds-carousel'))
    const spy = await carousel.el.spyOnEvent('dsChange')

    await focusTrack(page)
    await page.keyboard.press('ArrowRight')

    await carousel.assertItemSelected('s1')
    await expect(spy).toHaveReceivedEventTimes(1)
    await expect(spy).toHaveReceivedEventDetail({ value: 's1' })
  })

  test('wraps from the first item to the last on ArrowLeft', async ({ page }) => {
    await page.mount(`<ds-carousel style="width:300px">${ITEMS}</ds-carousel>`)
    const carousel = new DsCarousel(page.locator('ds-carousel'))
    const spy = await carousel.el.spyOnEvent('dsChange')

    await focusTrack(page)
    await page.keyboard.press('ArrowLeft')

    await carousel.assertItemSelected('s3')
    await expect(spy).toHaveReceivedEventTimes(1)
    await expect(spy).toHaveReceivedEventDetail({ value: 's3' })
  })

  test('selects the first item on Home and the last item on End', async ({ page }) => {
    await page.mount(`<ds-carousel style="width:300px" value="s2">${ITEMS}</ds-carousel>`)
    const carousel = new DsCarousel(page.locator('ds-carousel'))
    const spy = await carousel.el.spyOnEvent('dsChange')

    await focusTrack(page)
    await page.keyboard.press('Home')

    await carousel.assertItemSelected('s1')
    await expect(spy).toHaveReceivedEventDetail({ value: 's1' })

    await page.keyboard.press('End')

    await carousel.assertItemSelected('s3')
    await expect(spy).toHaveReceivedEventTimes(2)
    await expect(spy).toHaveReceivedEventDetail({ value: 's3' })
  })
})

test.describe('slide and tile variant — steps', () => {
  test('next scrolls the slide track by two widths when steps is 2', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const slides = [1, 2, 3, 4, 5, 6, 7, 8]
      .map(i => `<ds-carousel-item name="s${i}"><div style="height:150px">Slide ${i}</div></ds-carousel-item>`)
      .join('')
    await page.mount(`<ds-carousel controls="large-below" steps="2" style="width:300px">${slides}</ds-carousel>`)
    const carousel = new DsCarousel(page.locator('ds-carousel'))
    const track = page.locator('ds-carousel .carousel-track')
    await settle(page)
    await track.evaluate(el => el.scrollTo({ left: 0, behavior: 'instant' }))
    await settle(page)
    const width = await track.evaluate(el => el.clientWidth)
    const start = await track.evaluate(el => el.scrollLeft)

    await carousel.scrollBtnBelow('next').click()

    await expect.poll(async () => (await track.evaluate(el => el.scrollLeft)) - start).toBeCloseTo(width * 2, 0)
  })

  test('next brings the third tile to the start when steps is 2', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const tiles = [1, 2, 3, 4, 5, 6]
      .map(i => `<ds-carousel-item name="t${i}"><div style="height:100px">Item ${i}</div></ds-carousel-item>`)
      .join('')
    await page.mount(
      `<ds-carousel variant="tile" controls="large" items-per-view="2" steps="2" style="width:300px">${tiles}</ds-carousel>`,
    )
    const track = page.locator('ds-carousel .carousel-track')
    await settle(page)

    const left = (name: string) =>
      page.locator(`ds-carousel-item[name="${name}"]`).evaluate(el => el.getBoundingClientRect().left)

    await page.locator('ds-carousel .scroll-btn--next').click()

    await expect.poll(() => track.evaluate(el => el.scrollLeft)).toBeGreaterThan(0)
    await settle(page)
    const trackLeft = await track.evaluate(el => el.getBoundingClientRect().left)
    expect(await left('t2')).toBeLessThan(trackLeft)
    expect(await left('t3')).toBeGreaterThanOrEqual(trackLeft - 2)
  })
})

test.describe('image variant — dsChange event', () => {
  test('emits dsChange when dot is clicked', async ({ page }) => {
    await page.mount(`<ds-carousel style="width:300px">${ITEMS}</ds-carousel>`)
    const carousel = new DsCarousel(page.locator('ds-carousel'))
    const spy = await carousel.el.spyOnEvent('dsChange')

    await carousel.clickDot(1)

    await expect(spy).toHaveReceivedEventTimes(1)
  })
})

test.describe('slide variant — swipe', () => {
  test('emits dsChange once when the track is scrolled to another slide', async ({ page }) => {
    await page.mount(`<ds-carousel style="width:300px">${ITEMS}</ds-carousel>`)
    const carousel = new DsCarousel(page.locator('ds-carousel'))
    const spy = await carousel.el.spyOnEvent('dsChange')
    // let the initial observer fire settle
    await settle(page)

    await page
      .locator('ds-carousel .carousel-track')
      .evaluate(el => el.scrollTo({ left: el.scrollWidth, behavior: 'instant' }))

    await expect.poll(() => carousel.el.evaluate((el: HTMLDsCarouselElement) => el.value)).toBe('s3')
    await expect(spy).toHaveReceivedEventTimes(1)
    await expect(spy).toHaveReceivedEventDetail({ value: 's3' })
  })

  test('does not emit dsChange on initial setup', async ({ page }) => {
    await page.mount(`<ds-carousel style="width:300px">${ITEMS}</ds-carousel>`)
    const carousel = new DsCarousel(page.locator('ds-carousel'))
    const spy = await carousel.el.spyOnEvent('dsChange')
    await settle(page)

    await expect(spy).toHaveReceivedEventTimes(0)
  })
})

test.describe('tile variant — dragging', () => {
  test('toggles is-dragging on the track while the pointer is down', async ({ page }) => {
    await page.mount(`
      <ds-carousel variant="tile" controls="large" style="width:300px">
        <ds-carousel-item name="p1">Item 1</ds-carousel-item>
        <ds-carousel-item name="p2">Item 2</ds-carousel-item>
      </ds-carousel>
    `)
    const track = page.locator('ds-carousel .carousel-track')
    const box = (await track.boundingBox())!

    await page.mouse.move(box.x + 20, box.y + 10)
    await page.mouse.down()
    await expect(track).toHaveClass(/is-dragging/)

    await page.mouse.up()
    await expect(track).not.toHaveClass(/is-dragging/)
  })
})

test.describe('tile variant — initial state', () => {
  test('selects the first item by default', async ({ page }) => {
    await page.mount(`
      <ds-carousel variant="tile" controls="large">
        <ds-carousel-item name="p1">Item 1</ds-carousel-item>
        <ds-carousel-item name="p2">Item 2</ds-carousel-item>
      </ds-carousel>
    `)
    const carousel = new DsCarousel(page.locator('ds-carousel'))
    await carousel.assertItemSelected('p1')
  })

  test('emits dsChange on item click', async ({ page }) => {
    await page.mount(`
      <ds-carousel variant="tile" controls="large">
        <ds-carousel-item name="p1">Item 1</ds-carousel-item>
        <ds-carousel-item name="p2">Item 2</ds-carousel-item>
      </ds-carousel>
    `)
    const carousel = new DsCarousel(page.locator('ds-carousel'))
    const spy = await carousel.el.spyOnEvent('dsChange')

    await carousel.item('p2').click()

    await expect(spy).toHaveReceivedEventTimes(1)
    await expect(spy).toHaveReceivedEventDetail({ value: 'p2' })
  })
})

test.describe('tile variant — keyboard selection', () => {
  const TILES = `
    <ds-carousel variant="tile" controls="large">
      <ds-carousel-item name="p1">Item 1</ds-carousel-item>
      <ds-carousel-item name="p2">Item 2</ds-carousel-item>
    </ds-carousel>
    <div style="height:3000px"></div>
  `

  for (const key of ['Enter', 'Space']) {
    test(`${key} selects the focused tile`, async ({ page }) => {
      await page.mount(TILES)
      const carousel = new DsCarousel(page.locator('ds-carousel'))
      const changeSpy = await carousel.el.spyOnEvent('dsChange')
      const itemSpy = await page.locator('ds-carousel-item[name="p2"]').spyOnEvent('dsCarouselItemSelect')

      await carousel.item('p2').focus()
      await page.keyboard.press(key)

      await expect(changeSpy).toHaveReceivedEventTimes(1)
      await expect(changeSpy).toHaveReceivedEventDetail({ value: 'p2' })
      await expect(itemSpy).toHaveReceivedEventDetail({ name: 'p2' })
      await carousel.assertItemSelected('p2')
    })
  }

  test('Space does not scroll the page', async ({ page }) => {
    await page.mount(TILES)
    const carousel = new DsCarousel(page.locator('ds-carousel'))

    await carousel.item('p2').focus()
    await page.keyboard.press('Space')

    expect(await page.evaluate(() => window.scrollY)).toBe(0)
  })

  test('other keys do not select the tile', async ({ page }) => {
    await page.mount(TILES)
    const carousel = new DsCarousel(page.locator('ds-carousel'))
    const changeSpy = await carousel.el.spyOnEvent('dsChange')

    await carousel.item('p2').focus()
    await page.keyboard.press('a')

    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await carousel.assertItemNotSelected('p2')
  })

  test('Enter on a slotted button activates the button and selects the tile', async ({ page }) => {
    await page.mount(`
      <ds-carousel variant="tile" controls="large">
        <ds-carousel-item name="p1">Item 1</ds-carousel-item>
        <ds-carousel-item name="p2"><button type="button" onclick="window.innerClicks = (window.innerClicks || 0) + 1">Item 2</button></ds-carousel-item>
      </ds-carousel>
    `)
    const carousel = new DsCarousel(page.locator('ds-carousel'))
    const changeSpy = await carousel.el.spyOnEvent('dsChange')

    await carousel.item('p2').locator('button').focus()
    await page.keyboard.press('Enter')

    expect(await page.evaluate(() => (window as any).innerClicks)).toBe(1)
    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await carousel.assertItemSelected('p2')
  })
})

test.describe('tile variant — itemsPerView string', () => {
  test('sets per-breakpoint item widths and updates on change', async ({ page }) => {
    await page.mount(`
      <ds-carousel variant="tile" items-per-view="1 @md:2 @lg:3">
        <ds-carousel-item name="p1">Item 1</ds-carousel-item>
        <ds-carousel-item name="p2">Item 2</ds-carousel-item>
      </ds-carousel>
    `)
    const item = page.locator('ds-carousel-item').first()
    const vars = () =>
      item.evaluate(el => ['', '-md', '-lg'].map(s => el.style.getPropertyValue(`--carousel-item-width${s}`)))
    expect(await vars()).toEqual(['calc(100% / 1)', 'calc(100% / 2)', 'calc(100% / 3)'])

    await page.locator('ds-carousel').evaluate((el: HTMLDsCarouselElement) => (el.itemsPerView = 2))
    await page.waitForChanges()
    expect(await vars()).toEqual(['calc(100% / 2)', '', ''])
  })
})

test.describe('image variant — below controls', () => {
  test('next scrolls the track forward and enables prev', async ({ page }) => {
    await page.mount(`<ds-carousel controls="large-below" style="width:300px">${ITEMS}</ds-carousel>`)
    const carousel = new DsCarousel(page.locator('ds-carousel'))
    const track = page.locator('ds-carousel .carousel-track')

    await expect(carousel.scrollBtnBelow('prev')).toHaveAttribute('aria-disabled', 'true')
    await expect(carousel.scrollBtnBelow('next')).not.toHaveAttribute('aria-disabled', 'true')

    await carousel.scrollBtnBelow('next').click()

    await expect.poll(() => track.evaluate(el => el.scrollLeft)).toBeGreaterThan(0)
    await carousel.assertItemSelected('s2')
    await expect(carousel.scrollBtnBelow('prev')).not.toHaveAttribute('aria-disabled', 'true')
  })

  test('prev scrolls back after next and is disabled again at the start', async ({ page }) => {
    await page.mount(`<ds-carousel controls="large-below" style="width:300px">${ITEMS}</ds-carousel>`)
    const carousel = new DsCarousel(page.locator('ds-carousel'))
    const track = page.locator('ds-carousel .carousel-track')

    await carousel.scrollBtnBelow('next').click()
    await expect.poll(() => track.evaluate(el => el.scrollLeft)).toBeGreaterThan(0)
    await expect(carousel.scrollBtnBelow('prev')).not.toHaveAttribute('aria-disabled', 'true')

    await carousel.scrollBtnBelow('prev').click()

    await expect.poll(() => track.evaluate(el => el.scrollLeft)).toBe(0)
    await expect(carousel.scrollBtnBelow('prev')).toHaveAttribute('aria-disabled', 'true')
  })

  test('next button is focusable', async ({ page }) => {
    await page.mount(`<ds-carousel controls="large-below" style="width:300px">${ITEMS}</ds-carousel>`)
    const carousel = new DsCarousel(page.locator('ds-carousel'))

    await carousel.scrollBtnBelow('next').focus()
    await expect(carousel.scrollBtnBelow('next')).toBeFocused()
  })
})

test.describe('tile variant — side arrows', () => {
  test('next and prev scroll the track in both directions', async ({ page }) => {
    const items = [1, 2, 3, 4, 5, 6]
      .map(i => `<ds-carousel-item name="t${i}"><div style="height:100px">Item ${i}</div></ds-carousel-item>`)
      .join('')
    await page.mount(
      `<ds-carousel variant="tile" controls="large" items-per-view="2" style="width:300px">${items}</ds-carousel>`,
    )
    const track = page.locator('ds-carousel .carousel-track')

    await page.locator('ds-carousel .scroll-btn--next').click()
    await expect.poll(() => track.evaluate(el => el.scrollLeft)).toBeGreaterThan(0)

    await page.locator('ds-carousel .scroll-btn--prev').click()
    await expect.poll(() => track.evaluate(el => el.scrollLeft)).toBe(0)
  })
})

test.describe('variant switch at runtime', () => {
  const ITEMS_6 = [1, 2, 3, 4, 5, 6]
    .map(i => `<ds-carousel-item name="s${i}"><div style="height:100px">Item ${i}</div></ds-carousel-item>`)
    .join('')

  test('slide to tile tracks scroll position for the arrows', async ({ page }) => {
    await page.mount(
      `<ds-carousel controls="large-below" items-per-view="2" style="width:300px">${ITEMS_6}</ds-carousel>`,
    )
    const carousel = new DsCarousel(page.locator('ds-carousel'))
    await carousel.assertItemSelected('s1')

    await carousel.el.evaluate((el: HTMLDsCarouselElement) => (el.variant = 'tile'))
    await expect(carousel.scrollBtnBelow('next')).not.toHaveAttribute('aria-disabled', 'true')
    await expect(carousel.scrollBtnBelow('prev')).toHaveAttribute('aria-disabled', 'true')
    await settle(page)

    await page.locator('ds-carousel .carousel-track').evaluate(el => el.scrollTo({ left: 40, behavior: 'instant' }))

    await expect(carousel.scrollBtnBelow('prev')).not.toHaveAttribute('aria-disabled', 'true')
  })

  test('tile to slide selects the slide scrolled into view', async ({ page }) => {
    await page.mount(`<ds-carousel variant="tile" items-per-view="1" style="width:300px">${ITEMS_6}</ds-carousel>`)
    const carousel = new DsCarousel(page.locator('ds-carousel'))
    await carousel.assertItemSelected('s1')

    await carousel.el.evaluate((el: HTMLDsCarouselElement) => (el.variant = 'slide'))
    await page.waitForChanges()
    const spy = await carousel.el.spyOnEvent('dsChange')
    await page
      .locator('ds-carousel .carousel-track')
      .evaluate(el => el.scrollTo({ left: el.scrollWidth, behavior: 'instant' }))

    await expect.poll(() => carousel.el.evaluate((el: HTMLDsCarouselElement) => el.value)).toBe('s6')
    await expect(spy).toHaveReceivedEventDetail({ value: 's6' })
  })
})

test.describe('without ResizeObserver and IntersectionObserver', () => {
  for (const variant of ['tile', 'slide']) {
    test(`renders the ${variant} variant without throwing`, async ({ page }) => {
      await page.addInitScript(() => {
        delete (window as any).ResizeObserver
        delete (window as any).IntersectionObserver
      })
      const errors: string[] = []
      page.on('pageerror', error => errors.push(error.message))
      page.on('console', message => {
        if (message.type() === 'error') errors.push(message.text())
      })

      await page.mount(`<ds-carousel variant="${variant}">${ITEMS}</ds-carousel>`)
      const carousel = new DsCarousel(page.locator('ds-carousel'))

      await carousel.assertItemSelected('s1')
      expect(errors).toEqual([])
    })
  }
})

test.describe('moved in the DOM', () => {
  test('should still track the active slide on scroll after being moved', async ({ page }) => {
    await page.mount(`<ds-carousel style="width:300px">${ITEMS}</ds-carousel>`)
    const carousel = new DsCarousel(page.locator('ds-carousel'))

    await page.evaluate(() => {
      const newParent = document.createElement('div')
      document.body.appendChild(newParent)
      newParent.appendChild(document.querySelector('ds-carousel')!)
    })
    await page.waitForChanges()
    await carousel.el.locator('[part="track"]').evaluate(el => el.scrollTo({ left: el.clientWidth }))

    await carousel.assertItemSelected('s2')
  })
})

const IMAGE = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='

test.describe('image variant — alt text', () => {
  let warnings: string[]

  test.beforeEach(({ page }) => {
    warnings = []
    page.on('console', msg => {
      if (msg.type() === 'warning' && msg.text().includes('[ds-carousel-item]')) warnings.push(msg.text())
    })
  })

  test('renders the alt prop on the image without warning', async ({ page }) => {
    await page.mount(
      `<ds-carousel><ds-carousel-item name="s1" src="${IMAGE}" alt="A logo"></ds-carousel-item></ds-carousel>`,
    )

    await expect(page.locator('ds-carousel-item img')).toHaveAttribute('alt', 'A logo')
    await page.waitForChanges()
    expect(warnings).toHaveLength(0)
  })

  test('does not warn for a decorative image with an empty alt', async ({ page }) => {
    await page.mount(`<ds-carousel><ds-carousel-item name="s1" src="${IMAGE}" alt=""></ds-carousel-item></ds-carousel>`)

    await expect(page.locator('ds-carousel-item img')).toHaveAttribute('alt', '')
    await page.waitForChanges()
    expect(warnings).toHaveLength(0)
  })

  test('renders an empty alt and warns once when alt is not set', async ({ page }) => {
    await page.mount(`<ds-carousel><ds-carousel-item name="s1" src="${IMAGE}"></ds-carousel-item></ds-carousel>`)

    await expect(page.locator('ds-carousel-item img')).toHaveAttribute('alt', '')
    await page.waitForChanges()
    expect(warnings).toHaveLength(1)
  })

  test('does not warn for tile items with src', async ({ page }) => {
    await page.mount(
      `<ds-carousel variant="tile"><ds-carousel-item name="t1" src="${IMAGE}">Tile</ds-carousel-item></ds-carousel>`,
    )

    await expect(page.locator('ds-carousel-item img')).toHaveCount(0)
    await page.waitForChanges()
    expect(warnings).toHaveLength(0)
  })
})

// S11 — @md:/@lg:/@xl: follow the carousel's container width
test.describe('tile variant — container queries', () => {
  test.use({ viewport: { width: 1440, height: 800 } })

  const tileWidth = async (page: any, containerWidth: number, itemsPerView: string) => {
    await page.mount(`
      <div style="width:${containerWidth}px">
        <ds-carousel variant="tile" items-per-view="${itemsPerView}" style="--ds-carousel-gap:0px">
          <ds-carousel-item name="p1">1</ds-carousel-item><ds-carousel-item name="p2">2</ds-carousel-item>
          <ds-carousel-item name="p3">3</ds-carousel-item><ds-carousel-item name="p4">4</ds-carousel-item>
        </ds-carousel>
      </div>`)
    await settle(page)
    const ratio = await page
      .locator('ds-carousel-item')
      .first()
      .evaluate((el: Element) => {
        const track = el.parentElement!.shadowRoot!.querySelector('.carousel-track')!
        return track.clientWidth / el.getBoundingClientRect().width
      })
    return Math.round(ratio * 100) / 100
  }

  for (const [w, n] of [
    [600, 1],
    [900, 2],
    [1200, 3],
  ] as const) {
    test(`items-per-view="1 @md:2 @lg:3" shows ${n} item(s) at container ${w}px`, async ({ page }) => {
      const shown = await tileWidth(page, w, '1 @md:2 @lg:3')
      expect(shown).toBeGreaterThan(n - 0.2)
      expect(shown).toBeLessThan(n + 0.4)
    })
  }

  test('bare "md:" is ignored and warns once pointing to "@md:"', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', m => m.type() === 'warning' && warnings.push(m.text()))
    expect(await tileWidth(page, 900, '1 md:2')).toBeLessThan(1.2)
    expect(warnings.filter(w => w.includes('@md:'))).toHaveLength(1)
  })

  test('a removed viewport prefix such as "tablet:" is ignored and warns once pointing to "@md:"', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', m => m.type() === 'warning' && warnings.push(m.text()))
    expect(await tileWidth(page, 900, '1 tablet:2')).toBeLessThan(1.2)
    expect(warnings.filter(w => w.includes('"tablet:"') && w.includes('@md:'))).toHaveLength(1)
  })

  test('changing items-per-view from "@md:3" to "2" clears stale container vars', async ({ page }) => {
    await page.mount(`
      <ds-carousel variant="tile" items-per-view="@md:3">
        <ds-carousel-item name="p1">1</ds-carousel-item>
      </ds-carousel>`)
    const item = page.locator('ds-carousel-item').first()
    const md = () => item.evaluate(el => el.style.getPropertyValue('--carousel-item-width-md'))
    expect(await md()).toBe('calc(100% / 3)')
    await page.locator('ds-carousel').evaluate((el: HTMLDsCarouselElement) => (el.itemsPerView = 2))
    await page.waitForChanges()
    expect(await md()).toBe('')
  })
})

// S12 — 1.4.10 reflow
test.describe('carousel reflow at 320px', () => {
  test.use({ viewport: { width: 320, height: 640 } })

  test('carousel page has no horizontal overflow', async ({ page }) => {
    await page.goto('/components/structure/carousel/test/carousel.visual.html')
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    ).toBe(true)
  })
})

// The test environment defaults to the German UI language.
test.describe('accessible names', () => {
  test('uses a dedicated carousel label as region fallback', async ({ page }) => {
    await page.mount(`<ds-carousel>${ITEMS}</ds-carousel>`)

    await expect(page.locator('ds-carousel [part="track"]')).toHaveAttribute('aria-label', 'Karussell')
  })

  test('uses the label prop for the region when set', async ({ page }) => {
    await page.mount(`<ds-carousel label="Offers">${ITEMS}</ds-carousel>`)

    await expect(page.locator('ds-carousel [part="track"]')).toHaveAttribute('aria-label', 'Offers')
  })

  test('exposes slides as translated groups with position and count', async ({ page }) => {
    await page.mount(`<ds-carousel>${ITEMS}</ds-carousel>`)
    const second = page.locator('ds-carousel-item[name="s2"]')

    await expect(second).toHaveAttribute('role', 'group')
    await expect(second).toHaveAttribute('aria-roledescription', 'Folie')
    await expect(second).toHaveAttribute('aria-label', '2 von 3')
  })
})

test.describe('motion', () => {
  test('under reduced motion programmatic scrolling jumps instead of smooth-scrolling', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.mount(`<ds-carousel controls="large-below" style="width:300px">${ITEMS}</ds-carousel>`)
    const carousel = new DsCarousel(page.locator('ds-carousel'))
    await settle(page)
    await page.evaluate(() => {
      const calls: (ScrollBehavior | undefined)[] = ((window as any).scrollCalls = [])
      const scrollBy = Element.prototype.scrollBy
      Element.prototype.scrollBy = function (this: Element, ...args: any[]) {
        calls.push(args[0]?.behavior)
        return (scrollBy as any).apply(this, args)
      }
    })

    await carousel.scrollBtnBelow('next').click()

    expect(await page.evaluate(() => (window as any).scrollCalls)).toEqual(['auto'])
  })

  test('under reduced motion the tile track does not smooth-scroll', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.mount(`<ds-carousel variant="tile">${ITEMS}</ds-carousel>`)
    await expect(page.locator('ds-carousel .carousel-track')).toHaveCSS('scroll-behavior', 'auto')
  })

  test('under reduced motion a tile drag does not glide on after release', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.mount(`<ds-carousel variant="tile" style="width:300px">${ITEMS}</ds-carousel>`)
    await settle(page)
    const track = page.locator('ds-carousel .carousel-track')
    const box = (await track.boundingBox())!
    await page.mouse.move(box.x + 250, box.y + 20)
    await page.mouse.down()
    await page.mouse.move(box.x + 150, box.y + 20, { steps: 3 })
    await page.mouse.move(box.x + 50, box.y + 20, { steps: 3 })
    await page.mouse.up()
    const atRelease = await track.evaluate(el => el.scrollLeft)
    await track.evaluate(() => new Promise(r => setTimeout(r, 300)))
    expect(await track.evaluate(el => el.scrollLeft)).toBe(atRelease)
  })
})
