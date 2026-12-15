# 40. Angular Material is the technical reference for migration

Package: `packages/core`, `packages/angular`

Kind: process

Date: 2026-12-03

## Status

Accepted

## Context

The projects that will adopt this design system are built on [Angular Material](https://material.angular.dev/components/categories).
Every prop, event, method or behavior that works differently from its Material counterpart is
migration work in each of those projects. Until now the planning skills looked only at shadcn/ui
(what to build) and Swiss Post / Ionic (how to build it on Stencil), so Material parity was found
late, one gap report at a time (`ds-component-material-gap`).

## Decision

- When a component is created or extended, the matching Angular Material component is
  checked as the **technical reference**: the interface (inputs/outputs, values, states, methods),
  the feature set, behavior and implementation approach, and the accessibility it provides. Goal:
  feature-complete against Material so migration is cheap. Stay as close to it as our conventions
  allow.
- Bug fixes are out of scope: `ds-fix` does not check Material.
- What Material offers is a **proposal, never a requirement**. `ds-component-material-gap` lists
  its features and examples; the human gives each one a verdict before planning: `adopt` (built
  in this run), `later` (a to-do) or `never` (a row in the component's migration table that
  names what to use instead). An adopted example is rebuilt as a `visual.html` section and a
  story, so the use case can be migrated as shown.
- Material is **never a visual reference**. Look, spacing, density and motion come from our tokens,
  with shadcn/ui (and the other listed references) as visual prior art.
- Material alignment is **additive**: it never breaks or deprecates a shipped `ds-*` API. Where the
  two disagree, the existing `ds-*` API stays and the difference is written down as a migration note.
- Precedence: this repo's components → `docs/STYLE_GUIDE.md` and ADRs → ARIA APG → Angular
  Material (interface, features, a11y) → shadcn/ui (visual design) → Swiss Post / Ionic (Stencil mechanics).
- A full parity report for a component is `ds-component-material-gap`.

## Considered options

- **Keep shadcn/ui as the only design reference.** Ignores what our consumers migrate from.
  Rejected.
- **Mirror Material 1:1, including breaking our API.** Cheapest per migration, but breaks every
  current consumer. Rejected.

## Consequences

- `ds-component-plan`, `ds-component-modify` and `ds-component-implement` list Angular Material as
  a reference; plans name the Material counterpart and any deliberate difference.
- `ds-new` and `ds-feature` start with a `material` step (`ds-component-material-gap`); its
  verdicts are settled in the grill and recorded in the brief under `## Gate decisions`.
- The component's `2-Usage.mdx` carries a "Migrating from Angular Material" table, because the
  gap report under `docs/plans/components/` is gitignored.
- Components with no Material counterpart skip the check.
