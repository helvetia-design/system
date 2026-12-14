---
name: ds-component-material-gap
description: Compare a ds-* component against its Angular Material equivalent (e.g. MatBadge) and list the features we must add so Material users can migrate — must-have vs nice-to-have, each one non-breaking. Report only. Use when asked whether a component is feature-complete against Angular Material, or what a migration from Material needs.
---

# ds-component-material-gap

List what a `ds-*` component lacks compared with its Angular Material equivalent, ranked by what blocks a
migration. Report it. Change nothing.

Fixes belong to `ds-component-modify` (`ds-fix` or `ds-feature`). This skill never edits component,
token or docs files.

Input: the component (`badge`). The reference is always Angular Material; find its equivalent
(`MatBadge`). If Material has none, say so and stop.

## Phase 1: Read our side

Grep and read only what defines the public surface:

- `packages/core/src/components/**/<name>/<name>.tsx` and `<name>.interfaces.ts`: props, enum
  values, slots, parts, events, methods
- `<name>.*.scss`: CSS vars, size/color variants, `@media (forced-colors)`, `prefers-reduced-motion`,
  and a `:host { display: … }` that silently overrides the native `hidden` attribute
- Host components that style it (`grep -rn "ds-<name>" packages/core/src --include='*.scss'`).
  A prop like `position` may only do something inside those hosts.

## Phase 2: Read Material's side, from the docs

**Fetch Material's current API docs** (the `web-fetch` agent:
`https://material.angular.dev/components/<name>/api` and the overview page). Never compare
from memory. If the fetch fails, say so in the report and label every claim about Material
"from memory, unverified".

Collect every input, enum value, method, a11y behaviour (ARIA, live regions,
`aria-describedby`, high-contrast handling, RTL), and theming hook (tokens, overrides).

## Phase 3: Compare

First note the **model difference** in one line. For example, `matBadge` is a
directive on any element, while ours is a standalone element. Many gaps come from that
difference, so name it before listing them.

Sort every feature into one of four buckets:

| Bucket                  | Meaning                                                  |
| ----------------------- | -------------------------------------------------------- |
| **Missing**             | They have it, we don't                                   |
| **Even**                | Both have it under different names (show the mapping)    |
| **We have, they don't** | Our extras. Keep them; the migration guide can sell them |
| **Neither**             | Commonly expected (e.g. `99+` max count). Not a gap      |

## Phase 4: Rank the missing features for migration

For each **Missing** feature:

- **Must-have**: Common Material usage can't be migrated without it, or leaving it
  out drops below WCAG 2.2 AA. Screen-reader text and forced colors are always must-have.
- **Nice-to-have**: A row in the migration guide's mapping table covers it (e.g.
  `matBadgeDisabled` → `color="disabled"`). Nothing gets built.

Then add to every must-have:

- **Smallest non-breaking shape**: a new prop value, an opt-in prop, a CSS fix or a platform
  feature (native `hidden`, logical `start`/`end` for RTL). **Never propose a breaking change or a
  deprecation unless no additive shape exists.** If none does, flag it ⚠️ BREAKING and say why.
- **Route**: `ds-fix` if the API doesn't change (a CSS or a11y fix), `ds-feature` if it does.
- **Open design question**: the one decision a planner needs settled first (e.g. "how the
  badge attaches to its host"). It feeds `mattpocock-skills:grilling`.

## Phase 5: Write the report

Write `docs/plans/components/<name>-material-gap.md`:

```markdown
# <name> vs Angular Material — gap analysis

Source: <doc URLs fetched> · <date>
Model: <one line on the structural difference>

## Must-have

| # | Feature (their API) | Why must | Non-breaking shape | Route | Open question |

## Nice-to-have (migration guide only)

| Their API | Our equivalent |

## Even

| Their API | Ours |

## We have, they don't

## Neither has

## Unverified

<every claim not backed by a fetched doc or a file:line>
```

Every claim about our component carries a `file:line`.

Then set the component's **Material gap** cell in `docs/component-status.md` to ✅. Change no
other cell or row.

Reply to the user in a few lines:
the must-haves, which ones go to `ds-fix` and which to `ds-feature`, and the report path.

## Done when

- Material's docs were fetched, or the report says they weren't
- Every Material input is in exactly one bucket
- Every must-have has a non-breaking shape (or ⚠️ BREAKING with a reason), a route and an open question
- `docs/component-status.md` shows ✅ under Material gap for this component
- Nothing else outside `docs/plans/` changed

## Next

Take the must-haves into `mattpocock-skills:grilling`, then the `ds-spec`, `ds-fix` or `ds-feature` playbook.
