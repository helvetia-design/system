---
name: ds-feature
description: Use for an additive change to a shipped ds-* component — new prop, variant, behavior, an issue or a spec issue. Plan if the API grows, build test-first, review, ship.
argument-hint: <ds-component + feature, or issue/spec #>
allowed-tools: Bash(cat:*)
---

# ds-feature

Run this playbook in the main session for: $ARGUMENTS. Each step loads its skill; the skill
holds the how. The `## Steps` list is also the status board.

## Run it

`node scripts/playbook-board/board.mjs start ds-feature ds-<name>` prints the steps. Then start
the dev server once, in the background with `timeout: 7200000`: `pnpm start:test` (port 4000, `DS_PORT` overrides);
it stays up for the whole run. A plan that already exists (ADR, plan file, research handover):
`board.mjs set phase:Plan skipped "<why>"`.

!`cat "${CLAUDE_PROJECT_DIR}/docs/agents/playbook-run.md"`

## Steps

### Plan

1. material — `ds-component-material-gap` · if: new prop, event, method or slot, and Angular Material has a counterpart
2. grill — `mattpocock-skills:grilling` · if: new prop, event, method or slot
3. plan — `ds-component-plan` · if: grill ran, or `ds-recreate` handed over a brief
4. review: plan — `ds-component-plan-review` · if: plan ran
5. gate: approve the plan · if: plan ran

### Build

6. implement (tdd) — `ds-component-modify`
7. visual tests — `ds-test-visual` · if: a new `visual.html` section, or a form value or event change
8. a11y tests — `ds-a11y-test` · if: new interaction, color or state

### Review

9. review: spec — `ds-spec-review` ∥ review: a11y — `ds-a11y-audit` ∥ review: tokens — `ds-tokens-audit` · if: tokens or SCSS custom properties changed ∥ review: polish — `ds-component-polish-audit` ∥ review: coverage — `ds-test-visual` · if: tests changed
10. repair — `ds-component-modify` · if: a review found anything
11. stories — `ds-docs-stories` · if: the public API changed or a docs page needs a section
12. validate — `ds-component-validate`

### Ship

13. isolate: figma drift — `ds-figma-review` · if: `<name>.figma.md` exists and its surface changed ∥ changeset — `ds-github-changeset`
14. pr — `ds-github-pr` ∥ reply — `ds-github-reply` · if: started from an issue
15. gate: approve the run and its drafts, then post

## Notes

- **Handed over by `ds-design-research`**: if `docs/plans/components/<name>-research.md` and
  `<name>-plan.md` exist, the research file is the brief and its grilled decisions are the
  grilling result: skip **grill** and **plan**, go on from the plan review. Do not reread the deck.
- **material** runs `ds-component-material-gap` with scope `feature <what>`: only the Material
  rows the feature touches, each with a proposed verdict. **grill** settles every row as `adopt`,
  `later` or `never` (`ds-component-material-gap` → Verdicts). An `adopt` row is a requirement
  from here on: **implement** builds it (an adopted example is a `visual.html` section),
  **stories** adds its story and the migration table row.
- **grill** writes `docs/plans/components/<name>-brief.md` with the settled decisions under
  `## Gate decisions`. From a spec issue (`spec #N`): read the issue and write the brief from it.
- **A new enum value is not an API change**: no material, no grill, no plan, no gate. It still fans out —
  variant class, Component tokens, the `visual.html` swatch, the a11y `COLORS` array, the story.
- **implement** includes a missing token (`ds-tokens-manage` the moment the SCSS needs it, never
  an inline value) and, for a form value, event or disabled/validity change,
  `ds-component-wrappers` plus the Angular/React integration tests in **visual tests**.
- **implement ends with a look at it**: screenshot every state the change renders
  (`ds-component-implement` → Look at it) and fix what you see. A touch or drawer change: every
  open state at 375 and 320 px (long list, long label, searchable, multiple, other views), and
  with an input in the drawer, the on-screen keyboard on the iOS simulator (`orca emulator`).
- **visual tests** run nothing locally (CI only): they generate `.visual.play.ts` /
  `.variants.ts` for new fixture sections. Stale baselines go to the PR.
- **The reviews are one fan-out, one message**, and not optional for an API, color or
  interaction change: the only check by someone other than the author. A behavior-only change may
  skip an item with nothing to read (`set "review: tokens" skipped "no token change"`). All
  findings go to **repair** — one pass.
- **A new color always gets a11y tests and `ds-a11y-verify`** after **repair**: a color pair is a
  contrast claim (text ≥ 4.5:1, UI ≥ 3:1, normal and inverted) the audit cannot resolve to a ratio.
- **stories** come after **repair** so the docs show the repaired behavior.
- **Ship is two steps**: figma drift (dispatch `general-purpose` with the description
  `figma drift <name>`; a "needs figma build" item it returns is a later `/ds-figma` run) with one changeset file; then the PR draft, which reads the changeset, and the issue reply draft.
- **Gate approve the run**: show what changed since the last commit, the draft paths under
  `docs/plans/github/` and any "needs figma removal" item of the drift dispatch. After approval,
  commit, dispatch `figma drift <name>` again with `removals approved` if there was one, then
  post; no PR and no issue yet → end with the `gh pr create --body-file …` line.
