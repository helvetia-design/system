# 59. A choice list component for rows that select

Package: `packages/core`

Date: 2026-12-16 · Deck: https://claude.ai/artifact/3UrN5kUyjTwxB9SFJ2QDjK

## Status

Accepted

Kind: design

## Context

The same selectable row exists three times with three looks: `ds-item`, `ds-menu-item` and the touch
options of `ds-select`. No ready element offers radio, checkbox or pick-only rows with correct roles,
and the separator line is drawn three ways. See `docs/plans/components/choice-list-research.md`.

## Decision

New pair `ds-choice-list` / `ds-choice-item` plus the CSS class `.ds-choice-list`. A `selection` prop
(`none`, `single`, `multiple`) sets the roles (listbox/option, `aria-selected` on every row). Look and
tokens come from `ds-item`. Menu and select adopt the look in separate steps; the menu keeps its menu roles.

## Considered options

- Shared row look only (mixin + class): leaves the missing choice list (P2). Strong runner-up; take it if the team judges a grade C gap too small for a new component.
- Extend `ds-list` / `ds-item` with `selectable`: gives the static list a second job.

## Consequences

No breaking changes in step one. Row looks: 3 now, 4 after step one, 2 once select adopts it.
Risks: listbox read as "option" in forms (test VoiceOver, TalkBack), two list components confuse teams,
interactive content in option slots. Revisit when two teams want single and multiple in one list.
Settled at the plan gate: name `ds-choice-list`; check at the end for `single`, checkbox at the start for `multiple`, `control` optional; listbox rows in forms are checked with VoiceOver and TalkBack. State styling reads ARIA attributes, a documented exception to the no-attribute-selector rule. The CSS class covers `selection="none"` only.
