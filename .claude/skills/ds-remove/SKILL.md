---
name: ds-remove
description: Removal playbook — delete a deprecated prop, enum value, event, slot, @part, token or whole ds-* component in the major its deprecation named: confirm the window, remove, review, major changeset, PR draft. Use when a deprecation's removal major has come.
argument-hint: <ds-component + what to remove, or issue #>
---

# ds-remove

Run this playbook in the main session for: $ARGUMENTS. The second half of `ds-deprecate`, a later
major. Policy: `docs/ARCHITECTURE.md` → Deprecation Policy. Each step loads its skill; the
`## Steps` list is also the status board.

## Run it

1. `node scripts/fellowship-board/board.mjs start ds-remove ds-<name>` — prints the steps.
   Then start the dev server once, in the background: `pnpm start:test` (port 4000). It stays
   up for the whole run and is stopped at the end; every step tests and measures against it.
2. Work the steps in order. A step whose skill you load moves on the board by itself; a
   `review:` / `isolate:` dispatch too, when its `description` starts with the step label. A
   step with no skill or a gate: `board.mjs next`. A step whose `if:` does not hold:
   `board.mjs set <n> skipped "<why>"`.
3. `review:` → dispatch the `reviewer` agent with the component, the paths and the skill —
   nothing about what you did or why. Verify each finding before acting on it (step 9).
4. At a `gate:` stop and wait for the human.

## Steps

1. gate: confirm the deprecation window has passed
2. remove — `ds-component-modify`
3. wrappers — `ds-component-wrappers` · if: a wrapper input or output goes
4. tokens — `ds-tokens-manage` · if: a deprecated token goes
5. visual tests — `ds-test-visual` · if: a `visual.html` section goes
6. stories — `ds-docs-stories`
7. code review — `mattpocock-skills:code-review`
8. review: coverage — `ds-test-visual` ∥ review: tokens — `ds-tokens-audit` · if: step 4 ran
9. repair — `ds-component-modify` · if: step 7 or 8 found anything
10. validate — `ds-component-validate`
11. changeset — `ds-github-changeset`
12. isolate: figma drift — `ds-figma-review` · if: `<name>.figma.md` exists
13. pr — `ds-github-pr`
14. reply — `ds-github-reply` · if: started from an issue
15. gate: approve drafts, then post

## Notes

- **No grill, no plan.** The decisions were made when it was deprecated. The record is the
  `@deprecated … Removed in <major>.` JSDoc and the deprecation's CHANGELOG entry — the brief
  may be gone (plans are gitignored).
- **Gate 1**: show the human the `@deprecated` lines, the removal major they name and the
  package's current version. Proceed only on their OK. Nothing marked `@deprecated` → stop: it
  was never deprecated, so this is `ds-deprecate` first.
- **Step 2** removes everything the deprecation added: the member, its mapping onto the
  replacement, the `Loggable` warning, internal leftovers, and the tests that cover only the
  removed API. Deleting those tests is the change itself, not weakening the suite — name each
  deleted test in the report. Tests of the replacement stay.
- **Step 4**: the deprecated token goes, and every reference to it moves to its replacement.
- **Step 6**: the deprecation note becomes a migration note (old → new markup) on the page.
- **Step 11**: major; the summary names what was removed and what replaces it.
- **Step 12**: Figma already dropped the value at deprecation; this checks nothing else drifted.
  Dispatch `general-purpose` with the description `figma drift <name>`.
- **Gate 15**: show the draft paths under `docs/plans/github/`. After approval, post; no PR yet
  → give the human the `gh pr create --body-file …` line.
- Shared rules: `docs/agents/ds-rules.md`.
