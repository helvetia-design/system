---
name: ds-spec
description: Use when a component or feature decision should be recorded as a GitHub spec issue before, or instead of, a build. Grill, plan, gate; nothing is built.
argument-hint: <component or feature>
allowed-tools: Bash(cat:*)
---

# ds-spec

Run this playbook in the main session for: $ARGUMENTS. **Nothing is built**: only the brief
and the plan files are written. To build later, run `ds-new` or `ds-feature` with the spec issue. The
`## Steps` list is also the status board.

## Run it

`node scripts/playbook-board/board.mjs start ds-spec ds-<name>` prints the steps. No dev server.

!`cat "${CLAUDE_PROJECT_DIR}/docs/agents/playbook-run.md"`

## Steps

1. grill — `mattpocock-skills:grilling`
2. plan — `ds-component-plan`
3. a11y plan — `ds-a11y-plan` · if: the component is interactive
4. review: plan — `ds-component-plan-review`
5. gate: approve the plan, then type /to-spec
6. link the spec

## Notes

- **grill, plan, a11y plan, the plan review and the plan half of the gate are the `ds-new`
  playbook's** (brief, plans, review, gate decisions, out-of-scope findings filed as issues on
  the human's OK). Read its notes for them.
- **Gate approve the plan**: `to-spec` is user-invoked only. Show the plan's decisions, each rejected
  alternative with its reason, and the revisit trigger (the observation that reopens the spec), so
  `to-spec` carries them into the issue. Then print one line:
  "Approve the plan, then type `/to-spec` to publish the spec." It synthesizes from the conversation
  and the brief, confirms the test seams, publishes the issue and applies `ready-for-agent`.
- **link the spec**: add `Spec: #N` as the plan file's first line and report the issue number. The
  spec holds the behavioral what and why; paths, tokens and wrapper lists stay in the plan.
- No `to-tickets`, no build. This playbook ends at the spec.
