# ds-component-plan — reference

## External references

Five references, three questions. **Material answers what it must do; shadcn/ui answers what
it looks like; Porsche, Swiss Post and Ionic answer how to build it on Stencil — and Ionic, how
it behaves on touch. Never swap them.**

| Reference                                                              | Answers                                                 | Why it fits                                                                                                          | Where it doesn't                                         |
| ---------------------------------------------------------------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| [Angular Material](https://material.angular.dev/components/categories) | **What it must do** — interface, features, a11y         | What our consumers migrate from — every missing feature or API difference is migration cost (ADR 0040)               | Material Design look. **Never a visual reference.**      |
| [shadcn/ui](https://ui.shadcn.com/docs/components)                     | **What it looks like** — visual design, anatomy, states | Desktop-oriented UX, like this system                                                                                | React/Radix/Tailwind stack — nothing to copy technically |
| [Ionic](https://github.com/ionic-team/ionic-framework)                 | **How to build it**, and **how it behaves on touch**    | The largest production Stencil codebase there is — deep runtime mechanics, and the best open model for mobile        | Its look and density. **Never a visual reference.**      |
| [Swiss Post DS](https://github.com/swisspost/design-system)            | **How to build it**                                     | The nearest peer — a Swiss enterprise _design system_ on Stencil, desktop web, multi-framework                       | Its own brand and UX. **Never a design reference.**      |
| [Porsche DS](https://designsystem.porsche.com/)                        | **How to build it**                                     | An enterprise _design system_ on Stencil with Angular/React/Vue wrappers, strict a11y, SSR, and well-structured docs | Its own brand and UX. **Never a design reference.**      |

**Ionic vs. Swiss Post vs. Porsche:** Ionic is an app framework — go there for a hard Stencil
runtime problem at scale. Swiss Post and Porsche are design systems with the same shape as this
one — go there for how a _design system_ on Stencil is put together. Swiss Post is the closer
peer (Swiss, same stack); Porsche is the more polished one for a11y, SSR and documentation.

#### Angular Material — interface, features and a11y for migration

The projects adopting this system run on Angular Material (ADR 0040); the goal is **feature
completeness** against it so migration is cheap. Read the matching component's API and overview
pages (`https://material.angular.dev/components/<name>/api`) before naming anything.

**Take:** the technical interface (input/output names and values, methods, states), the feature
set, behavior and how it is implemented (e.g. overlay, focus, form-control handling), and the
accessibility it provides (roles, ARIA, keyboard, announcements). Name the Material counterpart
in the plan and list every deliberate difference as a migration note.

**Never take:** anything visual — look, spacing, density, motion; that comes from shadcn/ui and
our tokens. No `mat-*` class/selector conventions, no copied Angular/CDK code — take the
approach, build it the Stencil way. **Never break or deprecate** a shipped `ds-*` API to match Material —
alignment is additive. No Material counterpart → say so and skip. Full parity report:
`ds-component-material-gap`.

#### shadcn/ui — design and API shape

shadcn/ui is a mature, widely-reviewed catalogue. Reading its version of the component you're
planning is a cheap way to catch a missing state, a sub-component you hadn't decomposed, or a
composition pattern that solves a case you'd have hit later.

**Take:** the anatomy and sub-component split, the set of variants and states worth
supporting, what is composed rather than configured, which concerns are separate components,
and the edge cases its docs call out.

**Never take:** React, Radix or Tailwind anything. No `class-variance-authority`, no `cn()`,
no utility-class styling, no `asChild`, no hook-based API, no copy-paste source. This repo is
Stencil web components styled through the token cascade — a prop named after a Tailwind
concept is a bug.

#### Ionic — Stencil implementation patterns and touch behavior

Ionic is the largest production Stencil codebase in the open. When a component needs a
Stencil mechanism this repo has no precedent for, look at how Ionic solved it before
inventing something.

Worth reading it for: slot forwarding and delegated focus in Shadow DOM, form-control
participation (`formAssociated`, value accessors), overlay/portal and scroll-lock handling,
framework output-target behavior for React/Angular, SSR and hydration edge cases, and
`@Method()` design on an async boundary.

**Read it for touch too.** Ionic is the strongest of the five on mobile, and this system covers
320px upward. For anything a finger operates — an overlay, sheet or drawer, a picker, a gesture
(swipe to dismiss, drag, long-press), the on-screen keyboard over an input, scroll lock, safe
areas, touch-target size — read how the matching `ion-*` component behaves before the plan's
`## Touch` section is written. Take the behavior and the mechanism behind it.

**Never read it for looks.** Its visual language, density, navigation model and `ios`/`md` styling
are an app framework's, not ours.

Also skip: Ionic's theming system (we have the token cascade), its CSS custom-property
conventions, its mode/platform switching (`ios`/`md`), and its component API naming.

#### Swiss Post Design System — design-system architecture on Stencil

The closest peer this system has: a Swiss enterprise design system built on Stencil, aimed at
desktop web, shipping framework wrappers — the same problem shape, solved by another team.

Worth reading it for: how a component family is decomposed across a monorepo, the token
pipeline and how tokens reach components, `@Prop()` and slot API conventions for a design
system rather than an app, Angular/React wrapper generation, versioning and the changeset
flow, Storybook documentation structure, and its accessibility approach to composite widgets.

**Never read it for design.** It carries Swiss Post's brand, visual language and UX
decisions, which are not ours. Take the structure, never the look or the interaction
choices.

#### Porsche Design System — a11y, SSR and docs on Stencil

A second design-system peer on Stencil ([source](https://github.com/porsche-design-system/porsche-design-system)),
with Angular, React and Vue wrappers, SSR support and an unusually complete accessibility and
documentation layer.

Worth reading it for: how a component documents its a11y contract (keyboard, ARIA, focus) and
tests it, SSR/hydration handling, wrapper generation for three frameworks, component API
conventions (`@Prop()` naming, slots vs props), and how a docs page is structured (examples,
usage, a11y, API). Its component pages are a good model when ours is missing a section.

**Never read it for design.** Its brand, visual language and motion are Porsche's. Take the
mechanism, the a11y contract and the docs structure, never the look.

#### Precedence

**Highest first:** this repo's existing components → `docs/STYLE_GUIDE.md` and ADRs → the
ARIA Authoring Practices pattern → Angular Material (interface, features, a11y) → shadcn/ui (visual design) / Swiss Post, Porsche and Ionic (Stencil
mechanics). Where an external reference disagrees with anything above it, the higher one wins
and the external one is not mentioned again. Consistency with the components that already ship beats
consistency with another library.

**Popups:** `docs/agents/ds-rules.md` → External references (ADR 0041, model `ds-hint`).

#### In the plan: `## References`

Reading them is not optional and leaves a trace. The plan (in a `ds-feature` run without a plan:
the `ds-component-modify` report) gets one row per reference:

| Reference | Counterpart (link to its source or docs) | Taken | Deliberately not taken |

Rows: Angular Material, Ionic, Swiss Post, Porsche; shadcn/ui when the change is visible. Read
the counterpart's source, not only its docs page — the three Stencil ones are the same stack, so
their `.tsx` answers directly. No counterpart → the row says `none`. A row is never left empty.
With a `<name>-material-gap.md`, the Material row links to it.

Cite any of them as a **reference**, never as a justification on its own. "shadcn does X" and
"Ionic does Y" are not reasons; "X, because this component needs a loading state and
`ds-button` already models one the same way" is.
