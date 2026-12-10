---
name: ds-fix
description: Bug fix playbook for a shipped ds-* component — red test, root-cause fix, validate, changeset, PR draft. Use for a bug report, an issue, or a findings file.
argument-hint: <issue #, findings file, or description>
---

# ds-fix

Run this playbook in the main session for: $ARGUMENTS. Each step loads its skill; the skill
holds the how. The `## Steps` list is also the status board.

## Run it

1. `node scripts/fellowship-board/board.mjs start ds-fix ds-<name>` — prints the steps.
   Then start the dev server once, in the background: `pnpm start:test` (port 4000). It stays
   up for the whole run and is stopped at the end; every step tests and measures against it.
2. Work the steps in order. A step whose skill you load moves on the board by itself; a `review:`
   dispatch too, when its `description` starts with the step label. A step with no skill or a
   gate: `board.mjs next`. A step whose `if:` does not hold: `board.mjs set <n> skipped "<why>"`.
3. `review:` → dispatch the `reviewer` agent with the component, the paths and the skill —
   nothing about what you did or why. Then verify each finding before acting on it.
4. At a `gate:` stop and wait for the human.

## Steps

1. review: a11y — `ds-a11y-audit` · if: the report is an a11y defect
2. fix (red → green) — `ds-component-modify`
3. tokens — `ds-tokens-manage` · if: a needed token is missing
4. a11y tests — `ds-a11y-test` · if: step 1 ran, or an a11y decision changed
5. stories — `ds-docs-stories` · if: public API or visible behavior changed
6. validate — `ds-component-validate`
7. changeset — `ds-github-changeset`
8. isolate: figma drift — `ds-figma-review` · if: `<name>.figma.md` exists and its surface changed
9. pr — `ds-github-pr`
10. reply — `ds-github-reply` · if: started from an issue
11. gate: approve drafts, then post

## Notes

- **A breaking API change is not a fix.** Stop and name `ds-deprecate` instead.
- **An a11y defect starts with the audit** (step 1): which keys or roles are wrong comes from the
  APG pattern, not the current code. Then step 2 runs `ds-component-modify` on that findings
  file instead of `ds-component-modify`, and `ds-a11y-verify` follows step 4 — axe cannot check
  keyboard operability of a custom widget.
- **An a11y decision** (native `disabled` vs `aria-disabled`, which APG pattern) gets step 1;
  a symptom that merely touches a11y (a click handler ignoring `disabled`) does not.
- **A findings file is one batch**: fix every finding in one pass, then mark each
  `RESOLVED` / `INVALID` / `BLOCKED` in that file. Tests and docs follow once, after the batch.
- **New `visual.html` section** → `ds-test-visual` to regenerate `.variants.ts`. Form
  value/event change → `ds-component-wrappers`.
- **Figma drift** (step 8): `<name>.figma.md` next to a changed `.tsx`, and a prop, enum value,
  slot, `@part`, Component token or `visual.html` changed. Behavior-only fixes skip it. Dispatch
  `general-purpose` with the description `figma drift <name>` and the skill name. Figma MCP not
  authorized → name the drift as open in the final report.
- **Gate (step 11)**: show the draft paths under `docs/plans/github/`. After approval, post; no
  PR yet → give the human the `gh pr create --body-file …` line.
- Shared rules (no commits, no `play:update`, fresh builds, revert build drift):
  `docs/agents/ds-rules.md`.
