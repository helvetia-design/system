---
name: ds-a11y-test
description: Write or extend a component's `.a11y.play.ts` — axe scans plus keyboard, focus and ARIA-state tests. Use when a11y tests are missing, a variant was added, or a finding needs a regression test.
---

# ds-a11y-test

Write the automated accessibility coverage for a component.

## Where tests live

**Everything a11y lives in `test/<name>.a11y.play.ts`** — the axe scans _and_ the keyboard,
focus-order and ARIA-state tests. It is your file alone; you never write
`.component.play.ts` (build step's behavior suite) or `.po.ts`.

It is one ordinary Playwright suite: the `a11y` fixture is an extra scan helper on a live
page, so the same test can press keys, open overlays and assert focus.

Pre-existing keyboard tests in a shipped component's `.component.play.ts` and
`.touch.component.play.ts` stay there — read both first so you don't duplicate (Escape and focus
return, dialog name, target size are the usual overlaps), and report, don't move them. Add only
what they lack: axe scans, focus containment, Tab order. Everything you add goes in
`.a11y.play.ts`.

## The axe fixture

```ts
import { test } from '@helvetia-design/playwright'

test('basic', async ({ page, a11y }) => {
  await page.mount(`<ds-button>Button</ds-button>`)
  await a11y('ds-button')
})
```

`a11y(selector)` (`packages/playwright/src/lib/functions/a11y.ts`) runs AxeBuilder scoped to
the selector and asserts zero violations.

**Know its limits.** It is configured with `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa`, so
it runs `target-size` (2.5.8) on whatever the scan reaches — only the states the test puts on
screen; the rest of 2.5.8 is a manual check in `ds-a11y-verify`. axe has no rule for 2.4.11
(focus not obscured) or 2.5.7 (dragging movements): those stay manual checks in
`ds-a11y-verify`, and a green a11y suite is still not full WCAG 2.2 AA evidence.

## Phase 1: Enumerate the cases

From the component's `@Prop()`s and the plan's keyboard map, derive the matrix:

- Default/basic mount.
- Every value of every visual variant prop (`color`, `size`, …) — iterate with a `forEach`
  over a `const` array, as `button.a11y.play.ts` does, rather than writing them out.
- Every state: disabled, invalid, required, loading, expanded/collapsed, selected, empty.
- The inverted-on-dark rendering, if the component supports it.
- Icon-only / no-visible-label variants — these are where accessible names break.
- Each slot configuration that changes the tree.
- Each pointer target from the a11y plan's target-size list — one `expectMinTargetSize(locator)`
  (from `@helvetia-design/playwright`) per target, at the smallest `size`. Measured on the box,
  not by axe; a target relying on the spacing exception is a manual check in `ds-a11y-verify`.

## Phase 2: Write the axe tests

- One `test()` per case, named for the case.
- Group variant loops in a `test.describe()`.
- Mount the **smallest markup** that produces the state.
- For a state only reachable by interaction (an open overlay, an expanded panel), drive it
  first, then scan — a scan of the closed state proves nothing about the open one.
- Scope the selector to the component, not the page.

## Phase 3: Write the keyboard and focus tests

In the same `.a11y.play.ts`, under a `test.describe('keyboard')`, one test per row of the
plan's keyboard map:

- Every key: press it, assert the action _and_ where focus landed.
- Tab order through the component, and that Tab does not enter a closed overlay.
- Overlays: focus moves in on open, is trapped (Tab from the last element wraps), Esc closes,
  and focus returns to the trigger.
- ARIA state transitions: assert `aria-expanded`, `aria-selected`, `aria-invalid` actually
  change, not just the visual class.
- Mouse-only paths: if a pointer action has no keyboard equivalent, that's a defect — report
  it rather than writing a mouse-only test.

Use the component's Page Object from `@helvetia-design/playwright` where it has what you need.
`.po.ts` is the build step's file: if a locator is missing, use a local locator in your test and
report the gap instead of editing the PO.

## Phase 4: Run and report

```bash
pnpm play:component <name> "<test name>" --suite a11y   # while iterating: one test
pnpm play:component <name> --suite a11y                 # once, before you report: the whole file
```

The command waits for the dev server's rebuild and queues behind another run. No server →
`BLOCKED`; never start one here.

Report the tests added, the matrix they cover, and — explicitly — the cases you did **not**
cover and why. Never weaken an assertion to make a test pass; a failing a11y test is a finding
for `ds-a11y-audit` or `ds-component-modify`.
