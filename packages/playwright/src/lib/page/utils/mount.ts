import type { TestInfo } from '@playwright/test'
import type { DsPage } from '../../types'
import { waitForChanges } from './wait-for-changes'

export const mount = async (page: DsPage, content: string, testInfo: TestInfo) => {
  if (page.isClosed()) {
    throw new Error('setContent unavailable: page is already closed')
  }

  const baseUrl = testInfo.project.use.baseURL

  if (baseUrl) {
    // A RegExp, not a glob: Playwright globs only match a query string when the
    // glob itself contains a `?`, and tests navigate to the mounted content with
    // URL parameters (e.g. ?ds-grid).
    const escapedBaseUrl = baseUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    await page.route(new RegExp(`^${escapedBaseUrl}([/?#]|$)`), route => {
      const url = route.request().url()
      // Match the empty page with or without trailing slash, fragment or query
      // (e.g. http://localhost:4000, …/, …/#, …?ds-grid#).
      const plain = url.replace(/[?#].*$/, '')
      if (plain === baseUrl || plain === `${baseUrl}/`) {
        /**
         * Intercepts the empty page request and returns the
         * HTML content that was passed in.
         */
        route.fulfill({
          status: 200,
          contentType: 'text/html',
          body: template(content),
        })
      } else {
        // Allow all other requests to pass through
        route.fallback()
      }
    })

    await page.goto(`${baseUrl}#`, { waitUntil: 'domcontentloaded' })

    await waitForChanges(page)
    // await page.waitForFunction(
    //   () => !!document.documentElement && document.documentElement.classList.contains('lcp-ready'),
    //   {},
    //   { timeout: 5000 },
    // )
  } else {
    throw new Error('setContent unavailable: no dev server base URL provided')
  }
}

export const template = (html: string) => `
<!doctype html>
<html dir="ltr" lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, minimum-scale=1.0, maximum-scale=5.0" />
    <meta http-equiv="X-UA-Compatible" content="IE=edge,chrome=1" />

    <link rel="stylesheet" href="/assets/section.css" />
    <link rel="stylesheet" href="/assets/tokens/base.tokens.css" />
    <link rel="stylesheet" href="/assets/css/design-system.local.min.css" />
    <link rel="stylesheet" href="/assets/css/utilities.min.css" />

    <script type="module" src="/build/design-system.esm.js"></script>
    <script nomodule src="/build/design-system.js"></script>
  </head>

  <body>
    <ds-root animated="false">
      <main id="root">${html}</main>
    </ds-root>
  </body>
</html>
`
