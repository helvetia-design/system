---
name: ds-new
description: Use for a new ds-* component, or a breaking change that cannot be deprecated first. Grill, plan, gate, build test-first, visual gate, review, docs, ship.
argument-hint: <component name or issue/spec #>
allowed-tools: Bash(cat:*)
---

# ds-new

Run this playbook in the main session for: $ARGUMENTS. Each step loads its skill; the skill
holds the how. The `## Steps` list is also the status board.

## Run it

`node scripts/playbook-board/board.mjs start ds-new ds-<name>` prints the steps. Then start the
dev server once, in the background with `timeout: 7200000`: `pnpm start:test` (port 4000, `DS_PORT` overrides); it
stays up for the whole run. This playbook outgrows one session (implement alone has ended at
264k): offer `/clear` at both gates of Plan and Build. Resumed, read brief → plan → a11y plan;
the brief wins where they differ.

!`cat "${CLAUDE_PROJECT_DIR}/docs/agents/playbook-run.md"`

## Steps

### Plan

1. grill — `mattpocock-skills:grilling`
2. plan — `ds-component-plan`
3. a11y plan — `ds-a11y-plan`
4. review: plan — `ds-component-plan-review`
5. gate: approve the plan

### Build

6. implement (tdd) — `ds-component-implement`
7. gate: approve test/<name>.visual.html
8. wrappers — `ds-component-wrappers`
9. visual tests — `ds-test-visual`
10. a11y tests — `ds-a11y-test`

### Review

11. review: spec — `ds-spec-review` ∥ review: a11y — `ds-a11y-audit` ∥ review: tokens — `ds-tokens-audit` ∥ review: polish — `ds-component-polish-audit` ∥ review: coverage — `ds-test-visual`
12. repair — `ds-component-modify`
13. a11y verify — `ds-a11y-verify`
14. docs — `ds-docs-component`
15. validate — `ds-component-validate`

### Ship

16. changeset — `ds-github-changeset` ∥ pr — `ds-github-pr` ∥ reply — `ds-github-reply` · if: started from an issue
17. gate: approve the run and its drafts, then post

## Notes

- **grill** writes `docs/plans/components/<name>-brief.md` — how, and when it is skipped
  (recreate brief, research handover, spec issue): [REFERENCE.md](REFERENCE.md) → Grill.
- **plan** and **a11y plan** read the brief; each writes its own plan file. A mirror of a shipped
  pattern: `ds-a11y-audit` the model first, plan only the delta.
- **Gate approve the plan**: put the plan's blocking decisions to the human with the
  recommendations, beside `<name>-review-plan.md`. Answers go to the brief's `## Gate decisions`;
  plan files are not patched. Out-of-scope findings → `ds-github-issue`, filed on the human's OK.
- **implement** includes a missing token: `ds-tokens-manage` the moment the SCSS needs it, so the
  fixture renders right at the visual gate. Never an inline value.
- **Before the visual gate, look at it yourself**: screenshot every state of the fixture
  (`ds-component-implement` → Look at it), at 375 and 320 px too, and fix what you see. Touch
  popups and drawers: every open state; an input in a drawer: the on-screen keyboard on the iOS
  simulator (`orca emulator`).
- **Gate approve visual.html**: on the run's dev server, open
  `/components/<category>/<name>/test/<name>.visual.html`. A baseline over an unreviewed
  component bakes the bug in, so no test is written before this. **wrappers** come after it, so
  they follow the approved API.
- **visual tests** run nothing locally (CI only); baselines come from `/update-screenshots`.
- **The reviews are one fan-out, one message, and not optional.** All findings go to **repair**
  — one pass. **a11y verify** or **validate** failing goes back to **repair**.
- **docs** come after **repair**. As an agent it ended at 197k; near that again → `isolate:`.
- **The ship step** writes the run's only changeset (minor, every package touched) first, then
  the PR draft, which reads it, and, from an issue, the reply draft.
- **Gate approve the run**: show the changes since the last commit and the drafts under
  `docs/plans/github/`. Approved: commit, post; no PR or issue yet → `gh pr create --body-file …`.
