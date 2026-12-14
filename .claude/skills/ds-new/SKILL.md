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

1. material — `ds-component-material-gap` · if: Angular Material has a counterpart
2. grill — `mattpocock-skills:grilling`
3. plan — `ds-component-plan`
4. a11y plan — `ds-a11y-plan`
5. review: plan — `ds-component-plan-review`
6. gate: approve the plan

### Build

7. implement (tdd) — `ds-component-implement`
8. gate: approve test/<name>.visual.html
9. wrappers — `ds-component-wrappers`
10. visual tests — `ds-test-visual`
11. a11y tests — `ds-a11y-test`

### Review

12. review: spec — `ds-spec-review` ∥ review: a11y — `ds-a11y-audit` ∥ review: tokens — `ds-tokens-audit` ∥ review: polish — `ds-component-polish-audit` ∥ review: coverage — `ds-test-visual`
13. repair — `ds-component-modify`
14. a11y verify — `ds-a11y-verify`
15. docs — `ds-docs-component`
16. validate — `ds-component-validate`

### Ship

17. changeset — `ds-github-changeset`
18. pr — `ds-github-pr` ∥ reply — `ds-github-reply` · if: started from an issue
19. gate: approve the run and its drafts, then post

## Notes

- **material** runs `ds-component-material-gap` with scope `new` and writes
  `docs/plans/components/<name>-material-gap.md`: Material's features and examples, each with a
  proposed verdict. **grill** settles every row as `adopt`, `later` or `never`
  (`ds-component-material-gap` → Verdicts); grill skipped → the rows go to the plan gate. An
  `adopt` row is a requirement from here on: **plan** names its shape, **implement** builds it
  (an adopted example is a `visual.html` section), **docs** adds its story and the migration table.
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
- **changeset** is the run's only one (minor, every package touched); the PR draft reads it.
- **Gate approve the run**: show the changes since the last commit and the drafts under
  `docs/plans/github/`. Approved: commit, post; no PR or issue yet → `gh pr create --body-file …`.
