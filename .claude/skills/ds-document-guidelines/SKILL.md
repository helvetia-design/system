---
name: ds-document-guidelines
description: Write non-component Storybook docs — foundations, guidelines, developer guides, migrations, CSS utility and token pages. Use for anything in apps/storybook/src outside a component folder.
---

# ds-document-guidelines

Write the pages that explain the system itself, rather than one component.

Per-component documentation is `ds-document-component`. This skill owns everything else under
`apps/storybook/src/`:

| Area                         | Contains                                                                |
| ---------------------------- | ----------------------------------------------------------------------- |
| `foundation/`                | Color, typography, spacing, elevation — the design basis                |
| `development/00-guides/`     | Setup, framework integration, developer guides                          |
| `development/01-migrations/` | Version migration guides                                                |
| `css-utilities/`             | Utility class reference pages                                           |
| `tokens/`                    | Consumer-facing token guidance                                          |
| `templates/`                 | Composed page/layout examples                                           |
| root `*.mdx`                 | `welcome`, `design`, `contributing`, `support`, `versions`, `whats-new` |

## Audience

Write for someone deciding **which** component to use and **whether** the system supports
their case — not for someone who already knows and wants the prop table. That reader is
served by the component pages.

A guideline page answers one of:

- What is this concept, and why does the system work this way?
- Which option do I pick for my situation?
- How do I get this working in my app?

If a page answers none of those, it's a component page in the wrong folder.

## Phase 1: Find the precedent

Read two or three existing pages in the same area before writing. These pages share voice,
heading depth and block usage, and an inconsistent one is obvious to a reader moving between
them.

Reuse the existing Storybook blocks rather than hand-rolling markup — `CssUtilitiesTable`,
`CssPropertyTable`, `ColorCard`, `PackageTable`, `Code`, `Banner`, `Lead`, `Tabs`. The block
index lives in `apps/storybook/.storybook/blocks/`.

## Phase 2: Write

- **Show the real thing.** Every example must be copy-pasteable and actually work against the
  current packages. A snippet referencing a prop that no longer exists is worse than no
  snippet.
- **Bind generated data, don't retype it.** Token tables, utility class lists and package
  versions come from blocks reading generated data. A hand-written list goes stale silently.
- **Tables go in `<Markdown>{`…`}</Markdown>`** (from `@storybook/addon-docs/blocks`) —
  raw pipe tables don't render in MDX. See `apps/storybook/CONTEXT.md` → MDX Documentation.
- **Link, don't restate.** Point at the component page rather than re-documenting its API —
  there is exactly one place a prop is described.
- Respect the repo's ubiquitous language (`packages/tokens/CONTEXT.md`): **brand mode**, not
  theme or variant; component variants are a separate concept.
- **The `Lead` goes inside the `Banner`** on every page: `<Banner …><Lead>…</Lead></Banner>`,
  not as a sibling after it.
- **Composition pages stay simple** (templates, sections, recipes from a magpie brief): Banner,
  its Lead inside, the canvas with its code, and a short "When to use". No "How it is built" or
  "Decisions" sections. The markup shows how, and the brief and ADRs hold the why.
- **Copy** follows [`docs/STYLE_GUIDE.md` → Copy](../../../docs/STYLE_GUIDE.md#copy).
- **Structure is information.** Numbered markers only on a real sequence (steps, a migration
  path); a divider, eyebrow label or card only where it separates or groups real content. One
  focal element per page — the canvas or the decision table — everything around it quiet.
  Before adding a device, name the information it carries; none means it goes.
- Decisions have a home in `docs/adr/`. A guideline page may summarize and link an ADR; it
  does not replace or contradict one.

## Phase 3: Token and architecture pages

These have owners elsewhere, and you are writing the **consumer-facing** version:

- The token _architecture_ (four layers, naming anatomy, brand modes) belongs to the
  token-engineer in `packages/tokens/CONTEXT.md`. Your page explains to a consumer which
  tokens to use and how to override them — link the source, don't fork it.
- Architecture decisions belong to the architect in `docs/adr/`. Same rule.

Where a source document and your page disagree, the source wins and your page gets fixed.

## Phase 4: Validate

Follow `ds-validate-documentation`. Every code example must be verified against the current
API, not assumed.

## Report

Pages created or changed; which area; examples verified and how; stale content found; and
anything that belongs to another owner (a token or ADR correction) raised as a finding rather
than fixed here.
