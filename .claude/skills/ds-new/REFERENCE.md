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
- **material** always runs: it finds the Angular Material equivalent, asks the human when the
  match is not certain, and lists every Material feature and example with a proposed verdict
  (`adopt`, `later`, `never`). No equivalent → the step ends there.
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

A component is complete when it is in code, documented and migratable. Figma is a run of its
own, after the merge (`docs/agents/playbook-run.md` → Figma).

- **migration guide**: a breaking change gets a page in `development/01-migrations/` (old → new,
  per prop, event, slot and token). A new component has none; its Angular Material table is in
  `2-Usage.mdx`, written by **docs**.
- **validate** fails when `<name>-material-gap.md` exists and `2-Usage.mdx` has no migration
  table, or when a breaking change has no migration guide (`ds-component-validate` → Phase 2).
  Back to **docs**.
