# 41. Popups open as a bottom drawer on touch viewports

Package: `packages/core`

Kind: design

Date: 2026-12-03

## Status

Accepted

## Context

A floating panel anchored to a trigger (`ds-popup`) is hard to use on a phone: little room, it
overflows or covers the trigger, and small targets near the screen edge. `ds-hint` already solves
this: on touch viewports (`DsBreakpoints.touch`, < 1024 px) it renders a `ds-drawer` that slides up
from the bottom; on desktop it renders a `ds-popup`. The team agreed every component with a popup
works the same way.

## Decision

- Every component that opens a popup (floating panel, menu, picker, listbox, hint…) renders it as a
  **bottom `ds-drawer` on touch viewports** and as the anchored popup on desktop.
- The switch uses `@ListenToBreakpoints()` and `breakpoints.touch`, as in
  `packages/core/src/components/indicators/hint/hint.tsx` — the reference implementation.
- The drawer has a label (`label`), dismisses on backdrop, and returns focus to the trigger.
- Tooltips are not popups in this sense: they stay tooltips.

## Rollout

Not a sweep. Existing components adopt it **when they are next touched** — bug fix, feature or
rework — and new components ship with it. A plan or fix for a popup component that skips it says
why.

## Considered options

- **Responsive popup only (reposition/resize the floating panel).** Still cramped on phones and
  inconsistent with `ds-hint`. Rejected.
- **Migrate every popup component now.** Large, risky diff with visual-baseline churn across
  components. Rejected for the touch-when-touched rollout.

## Consequences

- Popup components need touch-viewport visual and a11y tests for the drawer branch.
- Some components still float on mobile until their next change; `ds-hint` is the only one done.
