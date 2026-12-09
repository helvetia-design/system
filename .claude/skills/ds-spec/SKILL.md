---
name: ds-spec
description: Spec playbook — grill, plan, review and gate a component or feature, then the human publishes it as a spec issue with /to-spec. Nothing is built. Use when a decision should be recorded on GitHub before, or instead of, a build.
argument-hint: <component or feature>
---

# ds-spec

Run this playbook in the main session for: $ARGUMENTS. **Nothing is built**: only the brief
and the plan files are written. To build later, run `ds-new` or `ds-feature` with `spec #N`. The
`## Steps` list is also the status board.

## Run it

1. `node scripts/fellowship-board/board.mjs start ds-spec ds-<name>` — prints the steps.
2. Work the steps in order. A step whose skill you load moves on the board by itself; a
   `review:` dispatch too, when its `description` starts with the step label. A step with no
   skill or a gate: `board.mjs next`. A step whose `if:` does not hold:
   `board.mjs set <n> skipped "<why>"`.
3. At a `gate:` stop and wait for the human.
4. `review:` → dispatch the `reviewer` agent with the component, the paths and the skill —
   nothing about what you did or why.

## Steps

1. grill — `mattpocock-skills:grilling`
2. plan — `ds-component-plan`
3. a11y plan — `ds-a11y-plan` · if: the component is interactive
4. review: plan — `ds-component-plan-review`
5. gate: approve the plan
6. gate: human types /to-spec
7. link the spec

## Notes

- **Steps 1–5 are the `ds-new` playbook's** (brief, plans, review, gate decisions, out-of-scope
  findings filed as issues on the human's OK). Read its notes for them.
- **Gate 6**: `to-spec` is user-invoked only. Print one line and stop:
  "Plan approved. Type `/to-spec` to publish the spec." It synthesizes from the conversation
  and the brief, confirms the test seams, publishes the issue and applies `ready-for-agent`.
- **Step 7**: add `Spec: #N` as the plan file's first line and report the issue number. The
  spec holds the behavioral what and why; paths, tokens and wrapper lists stay in the plan.
- No `to-tickets`, no build. This playbook ends at the spec.
