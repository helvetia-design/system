---
name: ds-audit-component
description: Use to check that components meet the DS guidelines — one, a family or all. Audit a11y, tokens, lint, polish and docs in isolated reviewers, draft issues, gate, post. Find, don't fix.
argument-hint: <component family, list, or "all">
allowed-tools: Bash(cat:*)
---

# ds-audit-component

Run this playbook in the main session for: $ARGUMENTS. **Find, don't fix**: no code, test or
doc is edited. Findings become issues; fixes run later as `ds-fix` per issue. The `## Steps`
list is also the status board.

## Run it

`node scripts/playbook-board/board.mjs start ds-audit-component audit-<scope>` prints the steps. No
dev server. One `reviewer` per audit type per batch, with the batch's component paths, the
skill and its findings file.

!`cat "${CLAUDE_PROJECT_DIR}/docs/agents/playbook-run.md"`

## Steps

1. scope
2. review: a11y — `ds-a11y-audit` ∥ review: tokens — `ds-tokens-audit` ∥ review: lint — `ds-component-lint` ∥ review: polish — `ds-component-polish-audit` ∥ review: docs — `ds-docs-validate`
3. merge and draft — `ds-github-issue`
4. gate: pick and approve the drafts
5. post

## Notes

- **scope**: list the components and batch them by family (button + button-group; form
  controls) to bound each reviewer's context — one reviewer per audit type per batch, never per
  component. Layout-only components skip a11y. Name every skip, and
  the number of reviewer dispatches (batches × audit types) before the first one goes out.
  The reviewer runs on Opus: above 10 dispatches, ask first
  (`board.mjs set scope human "<n> reviewer dispatches — go?"`) and wait for the answer.
- **The reviews**: each reviewer writes `docs/plans/components/audit-<scope>-<type>.md`
  (`file:line`, criterion or rule, severity). Lint is report-only — never `--fix`. With
  several batches, run the reviews once per batch; the board shows the latest round.
- **merge and draft**: merge into `docs/plans/components/audit-<scope>.md` — never re-investigate.
  Dedupe against open issues (`gh issue list`) first.
  Then draft one issue per blocking or major finding (or per component) under
  `docs/plans/github/`; minor findings stay in the merged file as a list.
- **Gate pick and approve the drafts**: the human picks drafts, merges duplicates and promotes minor findings. A
  trivially fixable finding is still an issue. Unpicked drafts are deleted.
- Human-only checks (visual pass, monkey testing, LTS parity) from
  `docs/agents/component-audit.md` are not done here.
- Report: counts per type and severity, issues drafted, components skipped and why.
