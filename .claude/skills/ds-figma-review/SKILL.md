---
name: ds-figma-review
description: Check a built Figma component against its code — variants, token bindings, nesting, layout — write a verdict and repair failures. Use after a Figma build or when its code changed.
---

# ds-figma-review

Verify the Figma component still tells the truth about the code.

**Mechanics live in [`PHASE-4-VALIDATE.md`](../ds-figma-build/PHASE-4-VALIDATE.md) (the check
list and report format) and [`PHASE-5-REPAIR.md`](../ds-figma-build/PHASE-5-REPAIR.md) (the
repair loop).** Read those; this skill is the contract.

Load `figma-use` once, before the first `use_figma` call (skip if already loaded this run).

**Isolated run:** dispatched by `ds-figma` (`figma review`) or as a `figma drift` dispatch, this
skill has no human to ask. Every stop follows `ds-figma-build/SKILL.md` → "Isolated run"; a
`blocked` verdict or failures left after 3 repairs end the dispatch with the blocker.

## Two reasons to run

1. **After a build** — did `ds-figma-build` produce what the plan specified?
2. **After the code changed** — a new prop, a new enum value, a renamed token or a removed part
   silently makes the Figma component a lie. Nothing else catches this: Figma has no test suite.

The second case is the one worth scheduling. A Figma library that drifts is worse than no
library, because designers trust it. It runs in [Drift mode](#drift-mode).

## Read both sides

Read-only. The code (`<name>.tsx`, `.interfaces.ts`, `.host.scss`), the mapping file
(`<name>.figma.md`), and the live Figma nodes — **as data first**, through the check scripts of
`PHASE-4-VALIDATE.md` step 0: `check-mapping-coverage.mjs` (code against mapping file) and
`figma-check-set.mjs` (one `use_figma` call that returns rows for every set's axes, options,
combinations, text properties, reactions, paint and numeric bindings and conditional layers).
No separate dump of every variant. Read further Figma data only for the checks the script rows do
not cover — glyph colors (4c), header (2), layout (5), Variations and drawings (5e, 6f) — each a
targeted read of those nodes. Screenshot each set once at most, only for checks data cannot answer
(layout, labels).

## Check

Per `PHASE-4-VALIDATE.md`. The checks that matter most, and what each catches:

| Check                                                       | Catches                                                 |
| ----------------------------------------------------------- | ------------------------------------------------------- |
| Every enum value in `.interfaces.ts` is a variant value¹    | a value added in code, missing in Figma                 |
| Every Figma variant value exists in `.interfaces.ts`        | a value removed in code, stale in Figma                 |
| Every styled value binds to a variable, none hardcoded      | a hardcode that will not follow a token change          |
| Each bound variable is the one the SCSS cascade resolves to | bound to the wrong layer, or another component's token  |
| Nested/sub-components are instances of their own sets       | a forked copy that won't follow its master              |
| Each icon slot has exactly one `INSTANCE_SWAP`              | a baked-in icon                                         |
| `@part` tags match the Anatomy legend                       | a part renamed in code                                  |
| Header fields and set layout match the template             | drift from the library's own conventions                |
| Property panel order equals `propertyOrder:`³               | a property added later, stuck at the end of the panel   |
| Set layout holds in every Device mode (Mobile → Desktop)²   | a grid laid out at Mobile size that overlaps at Desktop |

¹ A value or prop marked `@deprecated` in code is **expected absent** from Figma — the `ds-deprecate` playbook
removes it there at deprecation so new designs stop using it. Its presence is the finding.

² Only for a component bound to a Device variable. Switch the doc frame's Device mode to Desktop
and screenshot the set once: cells must not overlap. Fix with auto-layout gaps or a grid sized to
the largest mode, not by pinning the set to one mode.

³ A manual check: the Plugin API can neither read the panel order (`componentPropertyDefinitions`
comes back in creation order) nor change it, and deleting and re-adding properties drops every
instance override. Name each set and its target order; the human confirms or drags them in the
panel. Until they confirm, the check is `blocked`, not `pass`.

**Comparing the two enum directions separately is the point.** "Figma has every code value" and
"code has every Figma value" fail on different changes — an addition versus a removal — and a
single bidirectional check reports neither clearly.

## Verdict

Write `<name>.figma-validation.md` with `pass` / `fail` / `blocked` per check and overall.

- `fail` — verified wrong, with what Figma has and what the code says
- `blocked` — could not verify; say why. Never report an unverified check as `pass`.
- `n/a` — the check has nothing to check yet: a variation with no snapshot (6c, 6e), or the
  Anatomy and Measurements drawings (6f) before `ds-figma-docs` built them. `n/a` never blocks
  the verdict. `ds-figma-docs` re-runs 6f once the drawings exist.

## Repair

Fix every `fail` **in place**, append a repair log, then re-run [Check](#check) for the failed
rows and the script rows (`PHASE-5-REPAIR.md` step 5). **Maximum 3
iterations**, then hard stop and report what is unresolved — a check that fails the same way
three times is not going to be fixed by a fourth attempt, and the loop is burning a human's
Figma file.

**Repair Figma, not code.** If the review shows the _code_ is wrong — a token-layer violation, a
missing `@part`, an enum value that shouldn't exist — that is a finding for the
build step or `ds-tokens-manage`. Report it; do not "fix" Figma to match a bug.

## Drift mode

A `figma drift` dispatch (`ds-fix`, `ds-feature`, `ds-deprecate`) comes after a code change to a
component that is already in Figma. Run [Read both sides](#read-both-sides) and [Check](#check),
then classify every finding by what changed in code, and handle each class as below — not with
the plain [Repair](#repair) loop.

| Drift                                               | Handling                                                                                                                                                                    |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Option or prop **removed**, or marked `@deprecated` | Delete nothing yet. Hand back "needs figma removal" with the variants and mapping rows it would drop. Only a dispatch that says `removals approved` deletes them: see below |
| Option or prop **added**                            | Build nothing. Hand back "needs figma build" with the new values and their tokens; `ds-figma-map` updates the mapping file in that run                                      |
| Token **renamed**                                   | Repair in place: rebind to the new variable (imported by key per `ds-figma-map` → "Resolve tokens"), update the `tokens:` row                                               |
| Anything else                                       | The normal [Repair](#repair) loop                                                                                                                                           |

**Removing needs the human's approval.** A deleted variant breaks every instance designers placed,
and the value may still ship in code. The first drift dispatch runs before the playbook's last
gate, so it only reports. After the gate the playbook dispatches `figma drift <name>` again with
`removals approved`; that dispatch deletes the listed variants and re-lays out the grid, labels and
dividers (`PHASE-3-BUILD-SET.md` → "Labeled component set").

**It is the one exception to `PHASE-5-REPAIR.md`'s "never delete nodes, never edit the
mapping file" rule**, and it holds only in an approved drift dispatch, only for a removed or `@deprecated`
option or prop: a deprecated value leaves Figma at deprecation, so new designs stop using it. Change
the mapping file through `ds-figma-map`'s rules: drop the value from `figmaOptions`, keep it in
`options` with a `note: '@deprecated <version>, removed from Figma'`, and mark a deprecated prop
`figmaPropertyType: deprecated`. Then the check scripts expect it absent:
`check-mapping-coverage.mjs` passes a `@deprecated` prop that has no mapping row, a `deprecated`
or an `excluded` row (any other row fails `@deprecated props absent`), and `figma-check-set.mjs` checks options against `figmaOptions`. Re-run the
Variations, Anatomy and Measurements checks (5e, 6f): a deleted variant can leave an instance there
without its main component — fix it on the doc frame, or hand it to `ds-figma-docs`.

## Deliver

- `<name>.figma-validation.md` with the verdict and repair log
- Code-side findings, routed by owner
- Unresolved failures after 3 iterations
- Drift mode: every drift with its class and what was done; "needs figma removal" and "needs figma build" items for the
  playbook
