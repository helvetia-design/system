---
name: ds-audit-sweep
description: Audit sweep playbook — audit a component family or all components across a11y, tokens, lint, UI polish and docs in isolated reviewers, merge findings, gate, draft and post issues. Find, don't fix. Use for a health check of many components.
argument-hint: <component family, list, or "all">
---

# ds-audit-sweep

Run this playbook in the main session for: $ARGUMENTS. **Find, don't fix**: no code, test or
doc is edited. Findings become issues; fixes run later as `ds-fix` per issue. The `## Steps`
list is also the status board.

## Run it

1. `node scripts/fellowship-board/board.mjs start ds-audit-sweep audit-<scope>` — prints the steps.
2. Work the steps in order. A step whose skill you load moves on the board by itself; a
   `review:` dispatch too, when its `description` starts with the step label. A step with no
   skill or a gate: `board.mjs next`. A step whose `if:` does not hold:
   `board.mjs set <n> skipped "<why>"`.
3. At a `gate:` stop and wait for the human.
4. `review:` → dispatch the `reviewer` agent per audit type with the batch's component paths,
   the skill and its findings file — nothing else. Parallel items go out in one message.

## Steps

1. scope
2. review: a11y — `ds-a11y-audit` ∥ review: tokens — `ds-tokens-audit` ∥ review: lint — `ds-component-lint` ∥ review: polish — `ds-component-polish-audit` ∥ review: docs — `ds-docs-validate`
3. merge findings
4. gate: pick the findings that become issues
5. issue drafts — `ds-github-issue`
6. gate: approve the drafts
7. post

## Notes

- **Step 1**: list the components and batch them by family (button + button-group; form
  controls) to bound each reviewer's context — one reviewer per audit type per batch, never per
  component. Layout-only components skip a11y. Name every skip.
- **Step 2**: each reviewer writes `docs/plans/components/audit-<scope>-<type>.md`
  (`file:line`, criterion or rule, severity). Lint is report-only — never `--fix`. With
  several batches, run step 2 once per batch; the board shows the latest round.
- **Step 3**: merge into `docs/plans/components/audit-<scope>.md` — never re-investigate.
  Dedupe against open issues (`gh issue list`) first.
- **Gate 4**: the human picks and merges duplicates. A trivially fixable finding is still an
  issue.
- **Step 5**: one issue per finding or per component, drafts under `docs/plans/github/`.
- Human-only checks (visual pass, monkey testing, LTS parity) from
  `docs/agents/component-audit.md` are not done here.
- Report: counts per type and severity, issues drafted, components skipped and why.
