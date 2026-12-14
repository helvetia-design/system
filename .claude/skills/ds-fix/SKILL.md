---
name: ds-fix
description: Use for a bug in a shipped ds-* component — a report, an issue or a findings file. Red test, root-cause fix, validate, ship.
argument-hint: <issue #, findings file, or description>
allowed-tools: Bash(cat:*)
---

# ds-fix

Run this playbook in the main session for: $ARGUMENTS. Each step loads its skill; the skill
holds the how. The `## Steps` list is also the status board.

## Run it

`node scripts/playbook-board/board.mjs start ds-fix ds-<name>` prints the steps. Then start the
dev server once, in the background with `timeout: 7200000`: `pnpm start:test` (port 4000, `DS_PORT` overrides); it
stays up for the whole run.

!`cat "${CLAUDE_PROJECT_DIR}/docs/agents/playbook-run.md"`

## Steps

### Build

1. review: a11y — `ds-a11y-audit` · if: the report is an a11y defect
2. fix (red → green) — `ds-component-modify`
3. a11y tests — `ds-a11y-test` · if: the a11y review ran, or an a11y decision changed

### Review

4. stories — `ds-docs-stories` · if: public API or visible behavior changed
5. validate — `ds-component-validate`

### Ship

6. isolate: figma drift — `ds-figma-review` · if: `<name>.figma.md` exists and its surface changed ∥ changeset — `ds-github-changeset`
7. pr — `ds-github-pr` ∥ reply — `ds-github-reply` · if: started from an issue
8. gate: approve the run and its drafts, then post

## Notes

- **A breaking API change is not a fix.** Stop and name `ds-deprecate` instead.
- **An a11y defect starts with the a11y review**: which keys or roles are wrong comes from the
  APG pattern, not the current code. **fix** then works that findings file, and
  `ds-a11y-verify` follows **a11y tests** — axe cannot check keyboard operability of a custom
  widget.
- **An a11y decision** (native `disabled` vs `aria-disabled`, which APG pattern) gets the a11y
  review; a symptom that merely touches a11y (a click handler ignoring `disabled`) does not.
- **Research slug**: if `docs/plans/components/<slug>-research.md` exists with a
  `## Fix decisions` section (from `ds-design-research`), `<slug>` is the argument or the
  component name. Say it when you load `ds-component-modify`: "research slug: `<slug>`".
- **A findings file is one batch**: fix every finding in one pass, then mark each `RESOLVED` /
  `INVALID` / `BLOCKED` in that file. Tests and docs follow once, after the batch.
- **fix** includes a missing token (`ds-tokens-manage` when the SCSS needs it, never an inline
  value), and **ends with a look at it** when the fix is visible: screenshot the states it
  touches (`ds-component-modify` → Phase 4) and fix what you see.
- **New `visual.html` section** → `ds-test-visual` to regenerate `.variants.ts`; no visual test
  runs locally (CI only). Form value/event change → `ds-component-wrappers`.
- **Ship is two steps.** Figma drift: `<name>.figma.md` next to a changed `.tsx`, and
  a prop, enum value, slot, `@part`, Component token or `visual.html` changed; behavior-only
  fixes skip it. Dispatch `general-purpose` with the description `figma drift <name>`
  (`ds-figma-review` → Drift mode; a "needs figma build" item it returns is a later `/ds-figma` run). Figma MCP
  not authorized → name the drift as open in the final report. With it, one changeset file; then the PR
  draft (it reads the changeset) and, from an issue, the reply draft.
- **Gate approve the run**: show what changed since the last commit, the draft paths under
  `docs/plans/github/` and any "needs figma removal" item of the drift dispatch. After approval,
  commit, dispatch `figma drift <name>` again with `removals approved` if there was one, then
  post; no PR and no issue yet → end with the `gh pr create --body-file …` line.
