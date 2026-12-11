---
name: ds-deprecate
description: Deprecation playbook — retire a prop, enum value, event, slot, @part, token or whole ds-* component without breaking consumers: grill, plan, gate, deprecate test-first, review, minor changeset, Figma removal. Use when something public should go away.
argument-hint: <ds-component + what to deprecate, or issue #>
---

# ds-deprecate

Run this playbook in the main session for: $ARGUMENTS. Policy: `docs/ARCHITECTURE.md` →
Deprecation Policy. This run deprecates (minor); removal is a later major run. Never both in one
run. Each step loads its skill; the `## Steps` list is also the status board.

## Run it

1. `node scripts/fellowship-board/board.mjs start ds-deprecate ds-<name>` — prints the steps.
   Then start the dev server once, in the background: `pnpm start:test` (port 4000). It stays
   up for the whole run and is stopped at the end; every step tests and measures against it.
2. Work the steps in order. A step whose skill you load moves on the board by itself; a
   `review:` / `isolate:` dispatch too, when its `description` starts with the step label. A
   step with no skill or a gate: `board.mjs next`. A step whose `if:` does not hold:
   `board.mjs set <n> skipped "<why>"`.
3. `review:` → dispatch the `reviewer` agent with the component, the paths and the skill —
   nothing about what you did or why. Verify each finding before acting on it (step 12).
4. At a `gate:` stop and wait for the human.

## Steps

1. grill — `mattpocock-skills:grilling`
2. plan — `ds-component-plan`
3. review: plan — `ds-component-plan-review`
4. gate: approve the plan
5. deprecate (tdd) — `ds-component-modify`
6. wrappers — `ds-component-wrappers` · if: a wrapper input or output is deprecated
7. tokens — `ds-tokens-manage` · if: a token is deprecated
8. visual tests — `ds-test-visual` · if: the replacement adds a visual state
9. stories — `ds-docs-stories`
10. code review — `mattpocock-skills:code-review`
11. review: coverage — `ds-test-visual` ∥ review: tokens — `ds-tokens-audit` · if: step 7 ran
12. repair — `ds-component-modify` · if: step 10 or 11 found anything
13. validate — `ds-component-validate`
14. changeset — `ds-github-changeset`
15. isolate: figma drift — `ds-figma-review` · if: `<name>.figma.md` exists
16. pr — `ds-github-pr`
17. reply — `ds-github-reply` · if: started from an issue
18. gate: approve drafts, then post

## Notes

- **Step 1 settles three things** in `docs/plans/components/<name>-brief.md`: what exactly is
  deprecated, its replacement (or "nothing — drop it"), and the major that removes it. No
  replacement decision and no removal major → no deprecation yet; stop.
- **Step 2 lists every surface it reaches**: the member, `--ds-<name>-*` tokens and public `--`
  variables, Angular/React wrapper inputs and outputs, stories and controls, internal use in
  other components. Internal use migrates in this run; consumers migrate on their own.
- **Step 5**, one red → green cycle per seam — the old API still works and warns, the
  replacement works. No existing test is deleted.
  - `@deprecated Use <replacement> instead. Removed in <major>.` JSDoc on the member.
  - The old API maps onto the replacement. A deprecation that changes behavior is breaking →
    stop and name `ds-new` instead.
  - One console warning per instance via the `Loggable` logger — component, old API,
    replacement, removal major — also for an initial attribute value, not only on `@Watch`.
- **Step 7**: `ds-tokens-manage` Phase 5 — the old token stays, resolves to the new one,
  `$description` marks it deprecated.
- **Step 9**: the deprecated member leaves controls and examples; its page gets a deprecation
  note with old → new markup.
- **Step 14**: minor; the summary names the member, its replacement and the removal major.
- **Step 15** is not a drift check here: the deprecated value is removed from Figma **now**, so
  new designs stop using it while code still renders it. Dispatch `general-purpose` with the
  description `figma drift <name>`; `ds-figma-review` treats a `@deprecated` value as
  expected-absent.
- **Gate 18**: show the draft paths under `docs/plans/github/`. After approval, post; no PR yet
  → give the human the `gh pr create --body-file …` line.
- Shared rules: `docs/agents/ds-rules.md`.
