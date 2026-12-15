# new — reference

## Grill

**grill is never skipped**, except when `ds-recreate` handed over a brief — that brief is the
grilling result. Work the design tree to an empty frontier and write
`docs/plans/components/<name>-brief.md` in the human's words, with the always-ask checklist and
the leftovers check below. Repo facts: look them up, don't ask.

- **From a spec issue**: write the brief from the issue, grill only what it leaves open; the
  plan's first line is `Spec: #N`.
- **Handed over by `ds-design-research`**: if `docs/plans/components/<name>-research.md` and
  `<name>-plan.md` exist, the research file is the brief: skip grill, reuse the plan.
- **Material verdicts**: every Missing row of `<name>-material-gap.md` is a grill question —
  `ds-component-material-gap` → Verdicts. Other external prior art (shadcn/ui): `ds-component-plan`.

## Always-ask checklist

These recur on every component and otherwise come back as gate decisions or silent deviations.

| Applies to         | Question                                                                     |
| ------------------ | ---------------------------------------------------------------------------- |
| every component    | Which shipped component is the model? What's the delta from it?              |
| every component    | New user-facing strings (incl. visually hidden labels, live-region text)?    |
| form controls      | Value type and `dsChange` detail shape (plain value like `ds-select`?)       |
| form controls      | Unknown / disallowed value: clear, fall back, or keep?                       |
| form controls      | `required` default and native validity (`setValidity`) — follow `CONTEXT.md` |
| form controls      | `readonly` vs `disabled` semantics                                           |
| overlays / popups  | Placement and flip; open state in `visual.html`                              |
| mirrors of a model | Fix the model's known defects now, or file them as issues?                   |

## Use the human's words

Write only what was said. Anything you add (a match rule, a default) is a question first. Name
the term each concept gets when two could collide — on `ds-country-select` "filter" meant the
popup search to one side and the `countries` allow-list to the other, and cost a gate round.

## Leftovers of a discarded run

Before grilling, look for an existing `packages/core/src/components/<category>/<name>/` folder,
`--ds-<name>-*` variables in `packages/tokens/dist`, stale `docs/plans/components/<name>-*.md`.
Name them in the brief so **implement** removes or reuses them.

## Feature complete

A component is complete when it is in code, documented, migratable and in Figma.

- **figma plan** runs beside the reviews, code-side only: no Figma access, nothing built. It is
  here for what it finds in the code, so `ds-figma` later starts on clean code:
  - Its code findings (`@part` text, missing `visual.html` cases) and its blocking handoffs (a
    styled value with no token, a responsive token with no `device` id) go to **repair** with the
    review findings. Hand that list to `ds-component-modify` yourself: it does not read the plan
    file. A missing token is `ds-tokens-manage`'s, in the same pass.
  - Its open questions wait for the `ds-figma` run's gate.
  - `ds-figma-plan` asks for `ds-tokens-audit` to run first: here `review: tokens` runs beside
    it, so skip that line.
  - **docs** are not written yet, so no `doc-config` marks the family owner: the owner is the
    component the brief names.
  - The plan file is gitignored and older than **repair** and **docs**. `ds-figma` plans again
    from the merged code; nobody reuses this file.
- **migration guide**: a breaking change gets a page in `development/01-migrations/` (old → new,
  per prop, event, slot and token). A new component has none; its Angular Material table is in
  `2-Usage.mdx`, written by **docs**.
- **validate** fails when `<name>-material-gap.md` exists and `2-Usage.mdx` has no migration
  table, or when a breaking change has no migration guide (`ds-component-validate` → Phase 2).
  Back to **docs**.
- **figma check** instead of **figma issue** when the component is already in Figma (a breaking
  change to a mapped component): `ds-figma-check` lists what changed as **build** and
  **removal** gaps in its own issue draft. Never both.
- **figma issue**: Figma mirrors merged code, so the Figma component is the next run, not a step
  here, and the issue is what keeps it from being forgotten. Draft it with `ds-github-issue`:
  template `chore_report.yml`, title `:wrench: chore(<name>): Figma component missing`, labels
  `🔧 chore` and `🎨 design`. Body: the component is merged and not in Figma; acceptance criteria
  are the Figma cell in `docs/component-status.md` set and
  `check-mapping-coverage.mjs <name> --drift` passing; it ends with the command that closes it,
  `/ds-figma ds-<name>`, to run once the PR is merged. The last gate posts it with the PR.
