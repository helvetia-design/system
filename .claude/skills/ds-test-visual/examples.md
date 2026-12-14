# ds-test-visual — examples

Referenced from [SKILL.md](SKILL.md). Patterns to copy, not rules.

## Data-driven visual tests

The variant lists live in `test/<name>.variants.ts`; each value is both the test name and the
`data-testid`:

```ts
export const TAG = 'divider'

export const VARIANTS = ['basic', 'colors', 'dashed', 'dashed-vertical', 'horizontal', 'vertical']
```

**Loop through variants in forEach** (`badge.visual.play.ts`, no `style.html`):

```ts
import { expectScreenshot, screenshot, test } from '@helvetia-design/playwright'
import { TAG, VARIANTS } from './badge.variants'

const image = screenshot(TAG)

test.describe('host', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.setupVisualTest(`/components/indicators/${TAG}/test/${TAG}.visual.html`)
  })

  VARIANTS.forEach(variant => {
    test(variant, async ({ page }) => {
      const el = page.getByTestId(variant)
      await expectScreenshot(el, image(variant))
    })
  })
})
```

**If the component has both style.html and visual.html with different sections**
(`button.visual.play.ts`): the style suite loops `VARIANTS`, the host suite `HOST_VARIANTS`.

```ts
import { expectScreenshot, screenshot, test } from '@helvetia-design/playwright'
import { HOST_VARIANTS, TAG, VARIANTS } from './button.variants'

const image = screenshot(TAG)

test.describe('style', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.setupVisualTest(`/components/actions/${TAG}/test/${TAG}.style.html`)
  })

  VARIANTS.forEach(variant => {
    test(variant, async ({ page }) => {
      const el = page.getByTestId(variant)
      await expectScreenshot(el, image(`style-${variant}`))
    })
  })
})

test.describe('host', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.setupVisualTest(`/components/actions/${TAG}/test/${TAG}.visual.html`)
  })

  HOST_VARIANTS.forEach(variant => {
    test(variant, async ({ page }) => {
      const el = page.getByTestId(variant)
      await expectScreenshot(el, image(variant))
    })
  })

  test('tooltip', async ({ page }) => {
    const el = page.getByTestId('tooltip')
    await el.locator('ds-button button').hover()
    await expectScreenshot(el, image('tooltip'))
  })
})
```

## SSR test

**ssr.play.ts** — Renders `visual.html` with `renderToString`, takes one screenshot before and one after hydration, and compares both against the desktop baseline of the visual test. It loops the host list (`HOST_VARIANTS`, or `VARIANTS` when there is only one):

```ts
import { expectScreenshot, setupSsrVisualTest, test, visualBaseline } from '@helvetia-design/playwright'
import { renderToString } from '@helvetia-design/core/hydrate'
import { HOST_VARIANTS, TAG } from './button.variants'

const baseline = visualBaseline(TAG)
const PAGE_URL = `/components/actions/${TAG}/test/${TAG}.visual.html`

test.describe('ssr', () => {
  HOST_VARIANTS.forEach(variant => {
    test(variant, async ({ page }) => {
      const ssr = await setupSsrVisualTest(page, PAGE_URL, renderToString)
      const el = page.getByTestId(variant)

      await expectScreenshot(el, baseline(variant))
      await ssr.hydrate()
      await expectScreenshot(el, baseline(variant))
    })
  })
})
```

## Client-only SSR test

```ts
import { renderToString } from '@helvetia-design/core/hydrate'
import { DsModal, mountSsr, test } from '@helvetia-design/playwright'

test.describe('ssr', () => {
  test('renders and hydrates', async ({ page }, testInfo) => {
    await mountSsr(page, '<ds-modal id="modal"></ds-modal>', renderToString, testInfo)
    await new DsModal(page.locator('ds-modal')).assertToBeClosed()
  })
})
```

## Generator output

`node .claude/skills/ds-test-visual/index.js toggle --dry-run`, files missing:

```
ds-test-visual: toggle (dry run)

Fixture sections: basic, no-label, disabled, invalid, invalid-disabled, invalid-slot, required, form
Style sections:   basic, no-label, disabled, invalid, invalid-disabled, required, field, field-invalid, form
Detected: 12 props, 3 events, 1 slots, 6 parts
No section named after: labelPosition, checked, readonly — check the fixture covers them

  would write packages/core/src/components/forms/toggle/test/toggle.variants.ts (24 lines, variants)
  would write packages/core/src/components/forms/toggle/test/toggle.visual.play.ts (30 lines, visual)
  would write packages/core/src/components/forms/toggle/test/toggle.ssr.play.ts (19 lines, ssr)
```

A dry run also prints each file's content. An existing file prints
`skip … (exists; --force overwrites)`.

## Example: Button Component

### Fixture sections it reads (authored by the build step):

```html
<!-- Basic -->
<section data-testid="basic">
  <span>Basic</span>
  <ds-button icon="plus">Button</ds-button>
</section>

<!-- Colors (enum) -->
<section data-testid="colors">
  <span>Colors</span>
  <ds-button color="primary">Primary</ds-button>
  <ds-button color="secondary">Secondary</ds-button>
  ...
</section>

<!-- Disabled (state) -->
<section data-testid="disabled">
  <span>Disabled</span>
  <ds-button disabled>Disabled</ds-button>
</section>
```

Each `data-testid` becomes one entry in the variant list and one screenshot.
