---
name: ds-new
description: New component playbook — grill, plan, review and gate, implement test-first, visual gate, tests and docs, isolated review, verify, changeset, PR draft. Use for a new ds-* component, or a breaking change that cannot be deprecated first.
argument-hint: <component name or issue/spec #>
---

# ds-new

Run this playbook in the main session for: $ARGUMENTS. Each step loads its skill; the skill
holds the how. The `## Steps` list is also the status board.

## Run it

1. `node scripts/fellowship-board/board.mjs start ds-new ds-<name>` — prints the steps.
   Then start the dev server once, in the background: `pnpm start:test` (port 4000). It stays
   up for the whole run and is stopped at the end; every step tests and measures against it.
2. Work the steps in order. A step whose skill you load moves on the board by itself; a
   `review:` dispatch too, when its `description` starts with the step label. A step with no
   skill or a gate: `board.mjs next`. A step whose `if:` does not hold:
   `board.mjs set <n> skipped "<why>"`.
3. `review:` → dispatch the `reviewer` agent with the component, the paths and the skill —
   nothing about what you did or why. Parallel items go out in one message. Verify each finding
   before acting on it (step 15).
4. At a `gate:` stop and wait for the human. **Gates are resume points**: the state is on disk,
   and this playbook outgrows one session (implement alone has ended at 264k). Offer `/clear`
   at gates 5 and 9; the next session runs `board.mjs resume ds-<name>` and reads the files it
   prints, brief → plan → a11y plan. The brief wins where they differ.

## Steps

1. grill — `mattpocock-skills:grilling`
2. plan — `ds-component-plan`
3. a11y plan — `ds-a11y-plan`
4. review: plan — `ds-component-plan-review`
5. gate: approve the plan
6. implement (tdd) — `ds-component-implement`
7. wrappers — `ds-component-wrappers`
8. tokens — `ds-tokens-manage` · if: step 6 referenced a token that does not exist
9. gate: approve test/<name>.visual.html
10. visual tests — `ds-test-visual`
11. a11y tests — `ds-a11y-test`
12. docs — `ds-docs-component`
13. code review — `mattpocock-skills:code-review`
14. review: a11y — `ds-a11y-audit` ∥ review: tokens — `ds-tokens-audit` ∥ review: polish — `ds-component-polish-audit` ∥ review: coverage — `ds-test-visual`
15. repair — `ds-component-modify`
16. a11y verify — `ds-a11y-verify`
17. validate — `ds-component-validate`
18. changeset — `ds-github-changeset`
19. pr — `ds-github-pr`
20. reply — `ds-github-reply` · if: started from an issue
21. gate: approve drafts, then post

## Notes

- **Step 1 is never skipped**, except when `ds-recreate` handed over a brief — that brief is the
  grilling result. Work the design tree to an empty frontier and write
  `docs/plans/components/<name>-brief.md` in the human's words; the always-ask checklist and
  the leftovers check are in [REFERENCE.md](REFERENCE.md). Repo facts: look them up, don't ask.
  From a spec (`spec #N`): read the issue, write the brief from it, grill only what it leaves
  open; the plan's first line is `Spec: #N`.
- **Steps 2–3 read the brief**, each writes its own plan file. A mirror of a shipped pattern:
  `ds-a11y-audit` the model first, plan only the delta.
- **Gate 5**: put the plan's blocking decisions to the human with the recommendations, beside
  `<name>-review-plan.md`. Write the answers to the brief's `## Gate decisions`; plan files are
  not patched. Out-of-scope findings → `ds-github-issue`, filed on the human's OK.
- **Step 6 references tokens, never creates them**: a missing one by the name it should have,
  no fallback, nothing hardcoded. Step 8 creates it, then `ds-tokens-manage`; a corrected name
  flows back into the SCSS.
- **Gate 9**: on the run's dev server, open `/components/<category>/<name>/test/<name>.visual.html`. A
  baseline over an unreviewed component bakes the bug in, so no test is written before this.
- **Step 14 is not optional.** It is the only check by someone other than the author. Step 13's
  findings join step 15 with the review findings — one repair pass. Step 16 or 17 failing goes
  back to step 15.
- **Steps 10–12 run in sequence, in this session**: they need what step 6 knows. Step 12 is
  the one to watch — as an agent it ended at 197k. If the board shows it near that again, change
  it to `isolate: docs` here; that step only, not 10 and 11.
- **Step 18 is the run's only changeset** (minor), covering every package touched.
- **Gate 21**: show the draft paths under `docs/plans/github/`. After approval, post; no PR yet
  → give the human the `gh pr create --body-file …` line.
- Shared rules: `docs/agents/ds-rules.md`. External prior
  art (Angular Material, shadcn/ui): `ds-component-plan`.
