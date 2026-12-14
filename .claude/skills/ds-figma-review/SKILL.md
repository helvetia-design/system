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

## Two reasons to run

1. **After a build** — did `ds-figma-build` produce what the plan specified?
2. **After the code changed** — a new prop, a new enum value, a renamed token or a removed part
   silently makes the Figma component a lie. Nothing else catches this: Figma has no test suite.

The second case is the one worth scheduling. A Figma library that drifts is worse than no
library, because designers trust it.

## Phase 1: Read both sides

Read-only. The code (`<name>.tsx`, `.interfaces.ts`, `.host.scss`), the mapping file
(`<name>.figma.md`), and the live Figma nodes — **as data first**: one `use_figma` call that
returns every variant's properties, size, bound variable ids and instance sources as JSON.
Screenshot each set once at most, only for checks data cannot answer (layout, labels).

## Phase 2: Check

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

## Phase 3: Verdict

Write `<name>.figma-validation.md` with `pass` / `fail` / `blocked` per check and overall.

- `fail` — verified wrong, with what Figma has and what the code says
- `blocked` — could not verify; say why. Never report an unverified check as `pass`.

## Phase 4: Repair

Fix every `fail` **in place**, append a repair log, then re-run Phase 2. **Maximum 3
iterations**, then hard stop and report what is unresolved — a check that fails the same way
three times is not going to be fixed by a fourth attempt, and the loop is burning a human's
Figma file.

**Repair Figma, not code.** If the review shows the _code_ is wrong — a token-layer violation, a
missing `@part`, an enum value that shouldn't exist — that is a finding for the
build step or `ds-tokens-manage`. Report it; do not "fix" Figma to match a bug.

## Deliver

- `<name>.figma-validation.md` with the verdict and repair log
- Code-side findings, routed by owner
- Unresolved failures after 3 iterations
