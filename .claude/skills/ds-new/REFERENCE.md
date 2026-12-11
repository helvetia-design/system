# new — grilling reference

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
Name them in the brief so step 6 removes or reuses them.
