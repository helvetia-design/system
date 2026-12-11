import { matchers } from '@helvetia-design/playwright'
import { dirname } from 'path'
import { fileURLToPath } from 'url'
import { defineConfig, devices, expect } from '@playwright/test'
import { playwrightRunProfile } from './config/playwright-run-profile.mjs'
import { ssrRenderOptions } from './ssr.mjs'

// Get workspace root from file location
const __dirname = dirname(fileURLToPath(import.meta.url))

// For CI, you may want to set BASE_URL to the deployed application.
const port = process.env['DS_PORT'] ?? '4000'
const baseURL = process.env['BASE_URL'] || `http://localhost:${port}`

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// import('dotenv').then(({ config }) => config());

// Add custom Stencil matchers to Playwright assertions
expect.extend(matchers)

const projects = [
  {
    name: '♿️ A11Y',
    testMatch: '**/*.a11y.play.ts',
    use: { ...devices['Desktop Chrome'] },
  },
  {
    name: '⚙️ Component',
    testMatch: '**/*.component.play.ts',
    grepInvert: /@touch/,
    use: { ...devices['Desktop Chrome'] },
  },
  {
    // Touch interaction (tap, no hover-only behavior) — only tests tagged `@touch`.
    name: '⚙️ Component / 👆 Touch',
    testMatch: '**/*.component.play.ts',
    grep: /@touch/,
    use: { ...devices['Pixel 5'] },
  },
  {
    name: '🧬 SSR',
    testMatch: '**/*.ssr.play.ts',
    use: { ...devices['Desktop Chrome'] },
    // Resolves visualBaseline() names to the desktop baselines of the visual tests.
    snapshotPathTemplate: '{testDir}/{testFileDir}/{arg}-🖼️-Visual-💻-Desktop-Chrome{-snapshotSuffix}{ext}',
  },
  {
    name: '🧬 SSR / Scoped',
    testMatch: '**/*.ssr.play.ts',
    // what AEM ships: scoped, with the complex families as declarative shadow DOM (ADR 0042)
    metadata: { serializeShadowRoot: ssrRenderOptions.serializeShadowRoot },
    use: { ...devices['Desktop Chrome'] },
    // Resolves visualBaseline() names to the desktop baselines of the visual tests.
    snapshotPathTemplate: '{testDir}/{testFileDir}/{arg}-🖼️-Visual-💻-Desktop-Chrome{-snapshotSuffix}{ext}',
  },
  {
    name: '🖼️ Visual / 💻 Desktop Chrome',
    testMatch: '**/*.visual.play.ts',
    use: { ...devices['Desktop Chrome'] },
  },
  {
    name: '🖼️ Visual / 📱 Mobile Chrome',
    testMatch: '**/*.visual.play.ts',
    use: { ...devices['Pixel 5'] },
  },
  // {
  //   name: '🖼️ Visual / 💻 Desktop Safari',
  //   testMatch: '**/*.visual.play.ts',
  //   use: { ...devices['Desktop Safari'] },
  // },
  // {
  //   name: '🖼️ Visual / 📱 Mobile Safari',
  //   testMatch: '**/*.visual.play.ts',
  //   use: { ...devices['iPhone 12'] },
  // },
]

// Worker limit, reporters and visual projects key off the real CI runner (GITHUB_ACTIONS), not CI.
const profile = playwrightRunProfile(process.env, projects)

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testMatch: '**/*.play.ts',
  expect: {
    /**
     * Maximum time expect() should wait for the condition to be met.
     * For example in `await expect(locator).toHaveText();`
     */
    timeout: 5000,
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.05,
      threshold: 0.1,
    },
  },
  /* Split shards by test, not file, so they balance. */
  fullyParallel: true,
  forbidOnly: profile.forbidOnly,
  maxFailures: 0,
  /* Test retries help catch flaky tests on CI */
  // retries: process.env.CI ? 2 : 0,
  retries: 0,
  reportSlowTests: null,
  workers: profile.workers,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  /* Sharded CI runs emit a 'blob' report so they can be merged into a single HTML report afterwards. */
  reporter: profile.reporter,
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    baseURL,
    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'retain-on-failure',
  },
  /* Run your local dev server before starting the tests */
  webServer: {
    command: profile.webServerCommand,
    url: `http://localhost:${port}`,
    reuseExistingServer: true,
    cwd: __dirname,
  },
  projects: profile.projects,
})
