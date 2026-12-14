---
name: ds-component-modify
description: Fix a bug in or extend a shipped component, preserving architecture and backward compatibility — smallest change, test-first (TDD) — or work through review findings with a per-finding status. Use for bug fixes, additive changes and review findings.
---

# ds-component-modify

Change an existing component without breaking its consumers.

## Input

- Change request or bug report
- Acceptance criteria
- Architecture plan, if the change needed one
- `## Fix decisions` in `docs/plans/components/<slug>-research.md`, if it exists (written by
  `ds-design-research` step 10): the grilled cause, smallest change and red test. Treat them as
  settled; reproduce the red test from them in Phase 1. Say so in your report if the code
  contradicts one.

## Phase 1: Analyze

- Understand the requested change.
- Read the component's own source — `.tsx`, `.interfaces.ts`, `.host.scss` — and its
  per-component `CONTEXT.md` if it has one.
- **Grep every caller before editing anything shared.** A change to a mixin, the `Field`
  wrapper, a util or a sub-component reaches every consumer of it; fix the root cause once in
  the shared code rather than patching each call site.
- **Reproduce the defect as a failing test first**, in the component's existing test file —
  `test/<name>.component.play.ts` for behavior, `test/<name>.spec.ts` for pure logic. Follow
  the file's existing style; `button.component.play.ts`'s
  `test('should not fire dsClick when disabled')` is the shape for an
  "interaction should not happen" bug.

  These files and the Page Object are **yours** — a fix without a test that pins it is how the
  same bug ships twice. Name the seam the test sits at in your report (one line: what it
  catches, what it misses); the human confirms it at review. Hand to `ds-test-visual` only a new
  `visual.html` section (it regenerates `.variants.ts`) or integration tests.

  Run it and watch it fail before you change any source. A test that passes before the fix
  is testing the wrong thing.

- **For a feature addition** (not a bug fix), check the matching
  [Angular Material](https://material.angular.dev/components/categories) component first (ADR 0040) for interface, behavior, implementation approach and a11y — our
  consumers migrate from it, so match it where it doesn't break the shipped `ds-*` API; note any
  difference you keep. Never a visual reference — that's shadcn/ui.
- **Touching a component with a popup?** If it still floats on touch viewports, switch it to a
  bottom `ds-drawer` there (ADR 0041, model `ds-hint`) — or say in your report why not.
- **For a feature addition**, also check the matching component at
  [shadcn/ui](https://ui.shadcn.com/docs/components) for visual prior art and API shape — whether
  the capability is usually a prop or a slot, what it's named, which states come with it.
  Take the shape only: no React, Radix or Tailwind patterns, no copied source. The
  component's own existing API always wins — a new prop must look like it was there from the
  start.
- **If the feature needs a Stencil mechanism with no precedent here**, check
  [Swiss Post DS](https://github.com/swisspost/design-system) (nearest peer — a design system
  on Stencil), [Porsche DS](https://github.com/porsche-design-system/porsche-design-system)
  (a11y contracts, SSR, wrappers) and [Ionic](https://github.com/ionic-team/ionic-framework)
  (deep runtime mechanics). The mechanism only, never their design or UX. Full scope:
  [`ds-component-implement` REFERENCE → Stencil prior art](../ds-component-implement/REFERENCE.md#stencil-prior-art).

## Phase 2: Assess

Evaluate the impact on:

- Public API — any prop/event/method rename, removal, type or default change is **breaking**
  (see `docs/ARCHITECTURE.md#semantic-versioning-policy`).
- Existing behavior and Shadow DOM structure — removing or renaming a slot or `part` breaks
  consumer styling.
- Accessibility, design tokens, framework integrations (React/Angular output targets), and
  existing tests.

**Escalate breaking changes and architectural decisions** rather than deciding them here. A
breaking change needs an approved plan (`ds-component-plan`) and a deprecation path.

## Phase 3: Implement — test-first

Call the Skill tool with `mattpocock-skills:tdd` and follow it. **Bug fix:** one cycle — the
Phase 1 test goes green. **Feature / deprecation:** one cycle per seam in the plan's
`## Test seams` section — failing test → run, see red → minimal code → run, see green → next
seam. Never all tests first; no test at an unlisted seam; no refactoring inside the loop.
Conventions: [`ds-test-visual/REFERENCE.md`](../ds-test-visual/REFERENCE.md); add PO
locators only as a test needs them.

**Touch seams** (from the plan's `## Touch`) are ordinary cycles: tag the test `@touch`
(`test('opens on tap', { tag: '@touch' }, …)`), drive it with `tap()` from the Page Object —
it then runs only in the `⚙️ Component / 👆 Touch` project (Pixel 5, `hasTouch`). Emulation
only; say so in the report. A change to tap, hover or gesture behavior
always gets a touch seam.

- Make the smallest sufficient change.
- Reuse the patterns the component already uses — match its style even where you'd differ.
- **Read tokens, never create them.** `packages/tokens/` is written only through `ds-tokens-manage`. If the
  change needs a token that doesn't exist, reference the name it should have, hardcode
  nothing, and report it as a blocking handoff.
- Preserve backward compatibility; deprecate before removing
  (`docs/ARCHITECTURE.md#deprecation-policy`).
- The Phase 1 reproduction test is a bug fix's regression coverage — don't add a second one.
- No unrelated refactoring. Remove only the imports and variables _your_ change orphaned.

## Phase 4: Validate

While iterating, run only the test you work on; run the component's whole file once at the end:

```bash
pnpm play:component <name> "<test name>"   # while iterating: only the test you work on
pnpm play:component <name>                 # once, before you report: the whole file
```

The reproduction test from Phase 1 must now pass, and the component's existing suite must stay
green. `play:component` waits by itself until the dev server has rebuilt your edit; exit code 4
means the build failed. No server → `BLOCKED`; never start one here. A change to anything visible (SCSS,
markup, a new state) also gets the screenshot self-critique from
[`ds-component-implement` → Look at it](../ds-component-implement/SKILL.md#look-at-it) before you
report, not after the human sees it; report what you saw and fixed. A touch or drawer change: every
open state at 375 and 320 px (long list, long label, searchable, multiple, other views). An input
inside a drawer or sheet: open it on the iOS simulator (`orca emulator attach <udid>`,
`xcrun simctl openurl <udid> <dev-server url>`) and check the on-screen keyboard leaves it usable.
The full `ds-component-validate` pass is the playbook's validate step, not part of this skill.

## Phase 5: Deliver

Report:

- Root cause, when there was a defect
- Implementation changes
- Compatibility impact — explicitly state whether anything is breaking
- Validation results, with evidence
- **Per seam: test name, red output line, green output line**
- Remaining risks

Write no changeset here — the workflow's changeset step writes it (patch for a fix, minor for an addition).

**Started from a Figma-plan findings file** (`docs/plans/components/<name>-findings.md`)? Tick
each finding there and update the rows your fix changed in the plan it names — see
"Findings from a Figma plan" below. `/ds-figma` resumes without a re-plan.

## Findings input — repair

When the input is review findings (a reviewer findings file, a code review, PR comments, a token-check report) instead of a change request, work them like this.

Work through review findings on a component.

### Input

- Review findings — a review report, PR comments, an a11y audit's findings, or a
  `<family>.token-check.md` report
- Original requirements
- Approved architecture plan

### Phase 1: Analyze findings

For each finding:

- Understand what it claims.
- **Verify it against the current implementation** — read the file and line it refers to.
- Identify the root cause, not just the symptom.
- Decide whether it is actually valid.

**Do not blindly apply reviewer suggestions.** A reviewer asked to find problems will always
find something; some findings are wrong, already fixed, or would add abstraction for a case
that cannot happen. Say so and justify it.

### Phase 2: Prioritize

Classify each verified finding:

- **Critical** — broken behavior, accessibility failure, data loss, security
- **Major** — wrong public API, token-layer violation, missing test coverage for real logic
- **Minor** — naming, comment formatting, style guide details

Escalate findings that require an architecture change — those need `ds-component-plan`, not a
patch here.

### Phase 3: Repair

- Fix verified findings, most severe first, about 5 per pass; while iterating run only the
  test a finding touches (`pnpm play:component <name> "<test name>"`).
- Preserve the approved architecture.
- Keep each fix focused on its finding; don't bundle in unrelated cleanups.
- Add regression coverage where the finding was a real defect.

### Phase 4: Validate

End every repair pass with this fixed check and report its output, pass or fail:

```bash
pnpm play:component <name>        # add --suite a11y / --suite ssr if the pass touched that suite
pnpm --filter @helvetia-design/core exec tsc --noEmit -p tsconfig.lib.json
```

The full `ds-component-validate` pass is the playbook's validate step, after the last finding.

### Phase 5: Report

For every finding, return:

- Finding reference
- Resolution status — `RESOLVED` / `INVALID` / `BLOCKED` / `REQUIRES_APPROVAL`
- Changed files
- Validation evidence

For `INVALID`, give the reason it doesn't hold. For `BLOCKED` or `REQUIRES_APPROVAL`, state
what is needed to unblock it.

**Findings from a Figma plan** (`docs/plans/components/<name>-findings.md`, `ds-figma` playbook pause):
tick each finding in that file with its status, then update the plan it names
(`<name>-figma-plan.md`) — only the rows your fix changed: anatomy (`@part` names and text),
token table, and drop its code-findings section. Report any row you could not update, e.g. a
changed variant axis. Resume then skips a re-plan.
