import {
  test as baseTest,
  expect,
  Locator,
  Page,
  PageAssertionsToHaveScreenshotOptions,
  PlaywrightTestArgs,
  PlaywrightTestOptions,
  PlaywrightWorkerArgs,
  PlaywrightWorkerOptions,
  TestType,
} from '@playwright/test'
import { readFileSync } from 'fs'
import { join } from 'path'
import { a11y } from './functions/a11y'
import { initPageEvents } from './page/event-spy'
import { isolateSection, trackPointer } from './page/isolate-section'
import { gotoPage, locator, LocatorOptions, mount, spyOnEvent, waitForChanges } from './page/utils'
import { DsPage, DsPageOptions } from './types'

export { expect } from '@playwright/test'

export type ExpectScreenshotOptions = PageAssertionsToHaveScreenshotOptions & {
  /**
   * Hide the other `main > section` blocks of the test page while a locator inside one is
   * captured, so the section always starts at the same position. Defaults to `true`; no effect
   * for a `Page` or a locator outside a section.
   */
  isolateSection?: boolean
}

/**
 * Custom screenshot assertion that waits for changes before taking the screenshot.
 * A locator inside a `main > section` is captured with the other sections hidden (see `isolateSection`).
 */
export async function expectScreenshot(
  received: Locator | Page,
  name?: string | string[],
  options?: ExpectScreenshotOptions,
) {
  const isolate = options?.isolateSection ?? true
  const screenshotOptions: ExpectScreenshotOptions = { ...options }
  delete screenshotOptions.isolateSection
  const isLocator = 'page' in received
  // Get page from received (either it's a Page or a Locator with .page())
  const page = isLocator ? received.page() : received

  const restore = isLocator && isolate ? await isolateSection(page, received) : async () => undefined
  try {
    await waitForChanges(page as DsPage)
    await expect(received).toHaveScreenshot(name as string | string[], screenshotOptions)
  } finally {
    await restore()
  }
}

type CustomTestArgs = PlaywrightTestArgs &
  PlaywrightTestOptions &
  PlaywrightWorkerArgs &
  PlaywrightWorkerOptions & {
    page: DsPage
  }

type CustomFixtures = {
  page: DsPage
  a11y(componentTag: string): Promise<void>
}

async function extendPageFixture(page: DsPage): Promise<DsPage> {
  const originalGoto = page.goto.bind(page)
  const originalLocator = page.locator.bind(page)

  await page.addInitScript(() => {
    window.addEventListener('dsAppReady', () => {
      ;(window as any).dsAppReady = true
      ;(window as any).DesignSystem.config.animated = false
      ;(window as any).DesignSystem.config.logger = {
        components: [],
        event: false,
        lifecycle: false,
        render: false,
        custom: false,
      }
    })
  })

  await page.addInitScript(trackPointer)

  // Overridden Playwright methods
  page.goto = (url: string, options?: DsPageOptions) => gotoPage(page, url, originalGoto, options)
  page.locator = (selector: string, options?: LocatorOptions) => locator(page, originalLocator, selector, options)

  // Custom adapter methods
  page.mount = (html: string) => baseTest.step('mount', async () => mount(page, html, test.info()))

  page.waitForChanges = (timeoutMs?: number) =>
    baseTest.step('waitForChanges', async () => waitForChanges(page, timeoutMs))

  page.spyOnEvent = (eventName: string) =>
    baseTest.step(`spyOnEvent ${eventName}`, async () => spyOnEvent(page, eventName))

  page.setupVisualTest = async (url: string) => {
    // Intercept font requests and serve local fonts for consistent, fast testing
    await baseTest.step('route fonts', async () => {
      await page.route('**/*.woff2', async route => {
        const url = route.request().url()
        const fontName = url.split('/').pop()

        if (fontName) {
          try {
            // Resolve font path from workspace root (go up from packages/core to root)
            const workspaceRoot = join(process.cwd(), '..', '..')
            const fontPath = join(workspaceRoot, 'packages', 'fonts', 'assets', fontName)
            const fontBuffer = readFileSync(fontPath)

            await route.fulfill({
              status: 200,
              contentType: 'font/woff2',
              body: fontBuffer,
            })
          } catch {
            await route.continue()
          }
        } else {
          await route.continue()
        }
      })
    })

    await baseTest.step('goTo', async () => page.goto(url, { waitUntil: 'networkidle' }))
    await baseTest.step('wait for changes', async () => waitForChanges(page))

    await baseTest.step('wait for images', async () => {
      await page.evaluate(async () => {
        const imgs = Array.from(document.images)
        await Promise.all(
          imgs.map(img => {
            if (img.complete) {
              return undefined
            }
            return new Promise(resolve => {
              img.addEventListener('load', resolve)
              img.addEventListener('error', resolve)
            })
          }),
        )
      })
    })
  }

  // Custom event behavior
  await initPageEvents(page)

  return page
}

type BalTestType = TestType<
  Omit<PlaywrightTestArgs, 'page'> & PlaywrightTestOptions & CustomFixtures,
  PlaywrightWorkerArgs & PlaywrightWorkerOptions
>

export const test: BalTestType = baseTest.extend<CustomFixtures>({
  page: async ({ page }: CustomTestArgs, use: (r: DsPage) => Promise<void>) => {
    page = await extendPageFixture(page as DsPage)
    await use(page)
  },
  a11y: async ({ page }, use) => {
    await use(async (selector: string) => {
      await a11y(page, selector)
    })
  },
})
