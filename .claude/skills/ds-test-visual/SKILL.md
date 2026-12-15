---
name: ds-test-visual
description: Review the coverage of a component's TDD tests and generate its visual, SSR and integration tests (not unit, interaction, PO or a11y). Use after a component is implemented or changed.
---

# ds-test-visual

Two jobs, one pass: **review the coverage** of the behavior tests the build step
wrote test-first, then **generate the visual and SSR tests** (plus framework integration tests
for a form component). It reads the build step's visual fixture; it never writes one.

## Review mode

Run as a `review: coverage` step (the read-only `reviewer`): the [Coverage review](#coverage-review)
only. Report, generate nothing, and run nothing that writes (no generator, no `play:*`, no
build). Findings go to the file the dispatch names; default
`docs/plans/components/<component>-review-ds-test-visual.md`.

## Quick Start

Generate the visual and SSR tests for a component:

```bash
node .claude/skills/ds-test-visual/index.js button --dry-run   # the plan and file contents, writes nothing
node .claude/skills/ds-test-visual/index.js button             # writes the missing files
node .claude/skills/ds-test-visual/index.js button --force     # also overwrites existing ones
```

Process:

1. Read the visual fixture's `data-testid` sections (and the `style.html` ones, if it exists)
2. Parse the component's props, slots and parts; print the ones no section is named after
3. Write the test files (SSR only with a `.host.scss`); an existing file is skipped without
   `--force`
4. Report the files written with test counts

A printed prop or slot is a hint, not a gap: check the fixture shows it. When you cannot tell
whether it needs its own screenshot, ask: `board.mjs set <label> human "<question>"`, then stop.

Output files:

- `button.variants.ts` — `TAG` + `VARIANTS`, derived from the fixtures, shared by the visual and
  SSR tests
- `button.visual.play.ts` — Playwright visual regression tests
- `button.ssr.play.ts` — SSR screenshots before and after hydration (only when the component has a `.host.scss`)

**Not written here:**

| File                                                   | Owner                                 |
| ------------------------------------------------------ | ------------------------------------- |
| `button.visual.html` / `.style.html`                   | `ds-component-implement`              |
| `button.spec.ts`, `.component.play.ts`, `button.po.ts` | build step — written test-first (TDD) |
| `button.a11y.play.ts`                                  | `ds-a11y-test`                        |

The **visual fixture is an input, not an output.** The build step builds it so a human
can review the component before any test exists; this skill reads its
`<section data-testid="…">` values to decide what to screenshot. If the fixture is missing the
generator stops with an error — ask for it rather than authoring one, or the screenshot baseline
gets taken over a component nobody has looked at.

A variant with no section gets no screenshot, so an incomplete fixture silently means
incomplete visual coverage. Report the sections you found.

The chain:

```
test/<name>.visual.html        ← build step, human-approved
  └─ test/<name>.variants.ts   → TAG + VARIANTS (+ HOST_VARIANTS)
       ├─ .visual.play.ts      (style + host suites)
       └─ .ssr.play.ts         (host variants, same baselines)
```

**`VARIANTS` and `HOST_VARIANTS`.** `VARIANTS` is the `style.html` section list, or the
`visual.html` one when there is no `style.html`. When the two fixtures have different
sections, `HOST_VARIANTS` holds the `visual.html` list: the host suite and the SSR test loop it,
the style suite loops `VARIANTS` (`button.variants.ts`, `brand-button.variants.ts`). Same
sections, one `VARIANTS` for both suites. Older files (`toggle`, `checkbox`, `radio`) keep the
style list as a local `STYLE_VARIANTS` in `.visual.play.ts`; leave them.

`.ssr.play.ts` uses `visualBaseline(TAG)`, so it reuses the **visual test's** host snapshots
rather than keeping its own. Both suites must therefore iterate the same host list — which is
why it lives in one file. Adding a variant to one suite only yields a missing-baseline error,
not a diff.

**SSR is skipped for CSS-only components.** No `.host.scss` means no shadow root to hydrate,
so there is nothing to assert — `form`, `link`, `table`, `grid`, `picture` and `time-input`
have no SSR test for this reason.

**Never run the visual projects locally** (`DS_PLAY_VISUAL`, `play:visual`, `play:update`): they
compare in CI only (`docs/agents/ds-rules.md` → Every run). New baselines come only from
`/ds-test-screenshots` (the PR bot `/update-screenshots`); stale baselines are a line in the PR.
Check the look in a browser on the dev server.

## What Gets Generated

### 1. Visual Tests

**visual.play.ts** — Playwright tests, with the variant lists read from the engineer's fixtures:

- "style" suite: screenshots from `button.style.html`, looping `VARIANTS`
- "host" suite: screenshots from `button.visual.html`, looping `HOST_VARIANTS` (or `VARIANTS`)
- One test per variant

A section that needs interaction before its screenshot (hover, open) gets its own test after
the loop and leaves the list (`tooltip` in `button.visual.play.ts`). See
[examples.md](examples.md#data-driven-visual-tests).

### 2. SSR Tests

**variants.ts** — Holds the variant lists. Playwright does not allow a test file to import
another test file, so the visual and SSR tests both import this file:

```ts
export const TAG = 'button'

export const VARIANTS = ['basic', 'colors', 'html-tags'] as const

export const HOST_VARIANTS = ['basic', 'colors', 'disabled-interactive'] as const
```

**ssr.play.ts** — Renders `visual.html` with `renderToString`, takes one screenshot before and one after hydration, and compares both against the desktop baseline of the visual test (code: [examples.md](examples.md#ssr-test)).

Rules:

- Desktop only. No new baseline files unless the component renders in the browser only (below).
- Components that finish rendering in the browser need their own first screenshot: `visualBaseline(TAG, `${TAG}.ssr.play.ts`)(`${variant}-ssr-static`)`. Its baseline comes from `/ds-test-screenshots` like every other (the bot runs the SSR project after the visual one and discards anything SSR writes into the visual baselines). Never write it locally.
- A component that shifts on hydration is a bug. Fix it or mark the test with `test.fixme` and the issue number.
- Client-only components (`ds-modal`, `ds-toast`, `ds-snackbar`, see ADR 0031) keep the `mountSsr()` form with an inline snippet — see [examples.md](examples.md#client-only-ssr-test).

## Framework integration tests (form components)

**Every form component** — and any component whose events or framework wrapper change — also
gets a test in the Angular and React integration apps. Core suites can't prove a wrapper works;
these run the real `@helvetia-design/angular` / `@helvetia-design/react` package in a real app.
Skip a framework only if the component has no wrapper there, and say so in the report.

**Angular** — `apps/integration-angular`, modelled on `select-demo/` + `e2e/select.spec.ts`:

- `src/app/<name>-demo/<name>-demo.ts` + `.html`: one `[(ngModel)]` instance and one reactive
  `FormControl` instance, each with a `data-testid` value readout, plus buttons to `setValue`
  and toggle disabled.
- Register the demo in `src/app/app.ts` (import) and `src/app/app.html` (`<app-<name>-demo />`).
- `e2e/<name>.spec.ts` asserts: initial value shown, a user change updates the model, `setValue`
  updates the component, disabled toggles both ways, and touched + invalid after blur on a
  required control.

**React** — `apps/integration-react`, modelled on the `ds-phone-input` test:

- Add the component to `src/Root.tsx` with a `data-testid` and a state readout.
- Add tests to `e2e/app.spec.ts`: it renders (the existing no-console-errors test then covers
  it), and its change event updates React state.

**Run** — the apps need built core, styles and framework packages (`packages/*/dist`). Reuse
the build `ds-component-wrappers` made in this run. Build only if a `dist` is missing or older
than the last source edit — the build half of `pnpm app:angular` / `pnpm app:react` — and at
most once per run. Then only your tests:

```bash
pnpm --filter integration-angular play:run e2e/<name>.spec.ts
pnpm --filter integration-react build && pnpm --filter integration-react play:run -g "<name>"
```

The wrapper itself (`packages/angular/src/forms/ds-<name>.ts`) is the build step's. If
`ngModel` or `formControlName` does nothing, the wrapper or its value accessor is missing:
report it, don't add it.

## Coverage review

Runs **first**, read-only, over the build step's `.spec.ts`, `.component.play.ts` and
Page Object. Follow the `mattpocock-skills:tdd` skill's definition of a good test. Check:

1. **Every seam** in the plan's `## Test seams` section has a test (bug fix: the seam the engineer
   named in its report).
2. **Every reachable state** — each enum variant, disabled, invalid, loading, empty, each event
   and its "does not fire" case — is covered.
3. **No anti-pattern** from `tdd`: implementation-coupled (asserts internals, breaks on refactor),
   tautological (expected value recomputed the way the code does), horizontal slicing (bulk tests
   asserting shape, not behavior).
4. **Mounts through the Page Object** — no direct DOM queries in core suites.
5. **Touch** — every item in the plan's `## Touch` has a `@touch`-tagged test driven by `tap()`;
   no behavior is reachable by hover only; every gesture has a single-pointer alternative that is
   tested. Layout on phones and tablets (one breakpoint) is the `📱 Mobile Chrome` visual project:
   check `visual.html` has the sections that reflow there. Emulation only — say so.
6. **Stress content** — `visual.html` has a `stress` section (very long unbroken label, long
   wrapping label, one-character label, optional slots empty) and covers the rows of
   [STRESS.md](STRESS.md) that fit what the component renders: zero / one / many items for a
   collection, `0` / `1` / a large value for a number, a missing and an extreme-ratio image for
   media, non-Latin text for a label. Missing is a finding for the engineer; it is the only
   screenshot that catches overflow and empty-state breakage.

No numeric coverage threshold. **Never edit those files** — each gap is a finding in your report
(`file:line`, what is missing, which check) for `ds-component-modify`.

## Workflow

### Step 1: Review coverage

See "Coverage review" above. Findings, not fixes.

### Step 2: Generate

```bash
node .claude/skills/ds-test-visual/index.js <name> --dry-run
node .claude/skills/ds-test-visual/index.js <name>
```

Read the dry run first: the sections it found and the props or slots no section is named after.
An open question goes to the human through `board.mjs set <label> human "<question>"`.

### Step 3: Report

Coverage findings first, then the files generated with test counts. Generator output and a full
Button example: [examples.md](examples.md#generator-output).

## Assertions come from the plan, not the implementation

When a plan exists (`docs/plans/components/<name>-plan.md`,
`docs/plans/components/<name>-a11y-plan.md`), **structural
assertions — roles, ARIA wiring, live regions, focus targets, announced text — are read from the
plan.** Read the implementation to find _selectors_, never to decide what is _correct_.

A test written by reading the implementation can only ever confirm the implementation.

> Real case: the a11y plan required the no-results message to live in a `role="status"` region and
> explicitly forbade a bare `div` inside the listbox. The component shipped the forbidden version,
> this skill asserted `listbox .no-results` was visible, and the test then **defended** a WCAG
> 1.3.1 violation (`aria-required-children`) until axe caught it — costing a repair round and a
> test rewrite on top of the original fix.

**If the implementation disagrees with the plan, that is a finding, not a test target.** Report it
with `file:line` and assert the plan's behaviour.

## Key Behaviors

- ✅ **Reads the fixture** — one screenshot per `data-testid` section
- ✅ **Never overwrites** an existing test file without `--force`
- ✅ **Never writes behavior tests** — gaps there are review findings for the build step

## Related

See [REFERENCE.md](REFERENCE.md) for the conventions of each test type — shared with the
build step, who writes the behavior tests from it.
Copy-ready code for each test type and a full Button example: [examples.md](examples.md).
