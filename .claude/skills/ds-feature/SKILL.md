---
name: ds-feature
description: Feature playbook for a shipped ds-* component — grill, plan and gate when the API grows, then implement test-first, review in isolation, validate, changeset, PR draft. Use for an additive change, an issue, or a spec.
argument-hint: <ds-component + feature, or issue/spec #>
---

# ds-feature

Run this playbook in the main session for: $ARGUMENTS. Each step loads its skill; the skill
holds the how. The `## Steps` list is also the status board.

## Run it

1. `node scripts/fellowship-board/board.mjs start ds-feature ds-<name>` — prints the steps.
   Then start the dev server once, in the background: `pnpm start:test` (port 4000). It stays
   up for the whole run and is stopped at the end; every step tests and measures against it.
2. Work the steps in order. A step whose skill you load moves on the board by itself; a
   `review:` dispatch too, when its `description` starts with the step label. A step with no
   skill or a gate: `board.mjs next`. A step whose `if:` does not hold:
   `board.mjs set <n> skipped "<why>"`.
3. `review:` → dispatch the `reviewer` agent with the component, the paths and the skill —
   nothing about what you did or why. Parallel items go out in one message. Verify each finding
   before acting on it (step 12).
4. At a `gate:` stop and wait for the human. Every gate is a resume point: the state is on disk,
   so the human may `/clear`; the next session runs `board.mjs resume ds-<name>` and reads the
   files it prints in that order.

## Steps

1. grill — `mattpocock-skills:grilling` · if: new prop, event, method or slot
2. plan — `ds-component-plan` · if: step 1 ran, or `ds-recreate` handed over a brief
3. review: plan — `ds-component-plan-review` · if: step 2 ran
4. gate: approve the plan · if: step 2 ran
5. implement (tdd) — `ds-component-modify`
6. tokens — `ds-tokens-manage` · if: a needed token is missing
7. visual tests — `ds-test-visual` · if: new prop or state
8. a11y tests — `ds-a11y-test` · if: new interaction, color or state
9. stories — `ds-docs-stories`
10. code review — `mattpocock-skills:code-review`
11. review: a11y — `ds-a11y-audit` ∥ review: tokens — `ds-tokens-audit` ∥ review: polish — `ds-component-polish-audit` ∥ review: coverage — `ds-test-visual`
12. repair — `ds-component-modify`
13. validate — `ds-component-validate`
14. changeset — `ds-github-changeset`
15. isolate: figma drift — `ds-figma-review` · if: `<name>.figma.md` exists and its surface changed
16. pr — `ds-github-pr`
17. reply — `ds-github-reply` · if: started from an issue
18. gate: approve drafts, then post

## Notes

- **Step 1 writes `docs/plans/components/<name>-brief.md`** with the settled decisions under
  `## Gate decisions`. From a spec issue (`spec #N`): read the issue and write the brief from
  it instead of grilling.
- **A new enum value is not an API change**: no grill, no plan, no gate. It still fans out —
  variant class, Component tokens, the `visual.html` swatch, the a11y `COLORS` array, the story.
- **A new color always gets step 8 and `ds-a11y-verify`** after step 11: a color pair is a
  contrast claim (text ≥ 4.5:1, UI ≥ 3:1, normal and inverted), and the audit cannot resolve a
  token chain to a ratio.
- **Step 11 is not optional** for an API, color or interaction change: it is the only check by
  someone other than the author. A behavior-only change may skip a review item that has nothing
  to read (`set 11.2 skipped "no token change"`).
- **Step 10**: Standards against `docs/STYLE_GUIDE.md`, Spec against the brief and plan. Its
  findings join step 12 with the review findings — one repair pass.
- **Form value, event or disabled/validity change** → `ds-component-wrappers` in step 5, and the
  Angular/React integration tests in step 7.
- **Tokens only through `ds-tokens-manage`** (step 6), never inline in step 5.
- **Figma drift** (step 15): as in the `ds-fix` playbook — dispatch `general-purpose` with the
  description `figma drift <name>`.
- **Gate (step 18)**: show the draft paths under `docs/plans/github/`. After approval, post; no
  PR yet → give the human the `gh pr create --body-file …` line.
- Shared rules: `docs/agents/ds-rules.md`.
