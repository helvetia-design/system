# 44. Substeps are an uncoordinated sub-component

Package: `packages/core`

Date: 2026-12-09

## Status

Accepted

## Context

The APL component `process-steps` has a feature the core `ds-steps` does not: **substeps** — a
short list of links or text rows shown under the step the user is on. In the APL it is pure CSS:
any element with `uxngm-process-steps__substep--active` / `--inactive` gets a bullet, an indent
and a color. The markup, including whether the row is a link and whether rows are grouped in an
accordion, is entirely the consumer's. GROUPTEHDS-273 brings it into `ds-steps`.

Every other child in the steps family is coordinated by the parent: `ds-steps` walks its
`directChildren`, hands each `ds-step` its `index`, `last`, `selected`, `navigation` and
`vertical` through `@internal` props, and pairs steps with panels. The obvious thing to do is the
same for substeps — let `ds-steps` (or `ds-step`) find them and own which one is current, so a
single-current invariant is enforced in one place.

That does not work here, for two reasons.

- **`directChildren` only sees direct children** (`packages/core/src/utils/dom.ts`). The APL's
  substeps are routinely wrapped in an accordion so a long list can collapse, and the DS
  equivalent is `ds-accordion-list` (ADR-0042). A coordinated substep would be invisible to the
  parent the moment a consumer wraps it, and the feature would silently half-work.
- **There is no state for the parent to own.** A substep's current-ness comes from the consumer's
  router or scroll position, exactly like the step's own `aria-current="step"`. The parent has
  nothing to decide; it would only mirror what the consumer already knows.

## Decision

`ds-substep` is a sub-component of `ds-steps` that the parent does not coordinate.

- **No `@internal` props, no parent walk.** `ds-substep` has one public prop, `current`, set by
  the consumer. Nothing writes to it. `ds-steps` neither reads nor enforces it, so two substeps
  marked `current` render as two current substeps.
- **Visibility is CSS, not logic.** `ds-step` renders `<ul part="substeps">` around the
  `substep` slot and hides it unless the step itself is selected. Because it hides the whole
  wrapper, it is depth-agnostic: substeps inside a `ds-accordion-list`, or inside anything else,
  hide with it. No JS has to find them.
- **List semantics are derived from position, not handed down.** `ds-substep` takes
  `role="listitem"` only when it is a direct child of its `ds-step` — the case where the shadow
  `<ul>` is its owning element in the flattened tree. Inside a group its parent is the
  accordion's content panel, which is not a list, so it renders without a role rather than as a
  listitem outside a list. It reads its own parent (precedent: `hasPanels()` in `step.tsx`); the
  parent does not write to it.
- **`ds-steps`' current-step scan is scoped.** `updateChildren()` found the active step with
  `step.querySelector('[aria-current]')`, a descendant query. A `ds-substep[current]` reflects
  `aria-current="true"`, so the scan becomes `:scope > [aria-current]` — the step's own link
  only. Without this, a current substep inside a step would mark that step as the current page.

## Consequences

- Grouping is free. `ds-accordion-list` in the `substep` slot works with no code in `ds-steps`,
  and anything else a consumer puts there works too.
- We gave up the single-current invariant. Two current substeps are a consumer bug that the
  component does not catch, and deliberately does not warn about: a substep is not required to
  be a link, so there is no reliable signal for "should have been exactly one".
- `ds-substep` has no `index`, `done`, `invalid` or `disabled`. It is a styled row, not a step,
  and nothing about it is derived from its siblings. Adding any of those later means adding
  coordination, which this ADR says is not available — it would be a new decision.
- `ds-substep` is vertical-navigation-only. `ds-step` does not render the wrapper in panels mode
  or in a horizontal steplist and warns once instead, because the parent places panels after the
  whole steplist (`steps.tsx` render) and there is no between-steps content area to grow into.
