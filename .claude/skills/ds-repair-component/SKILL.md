---
name: ds-repair-component
description: Verify and fix component findings from a code, architecture, a11y, testing or token review, with per-finding status. Use when working through review feedback.
---

# ds-repair-component

Work through review findings on a component.

## Input

- Review findings — a review report, PR comments, an a11y audit's findings, or a
  `<family>.token-check.md` report
- Original requirements
- Approved architecture plan

## Phase 1: Analyze findings

For each finding:

- Understand what it claims.
- **Verify it against the current implementation** — read the file and line it refers to.
- Identify the root cause, not just the symptom.
- Decide whether it is actually valid.

**Do not blindly apply reviewer suggestions.** A reviewer asked to find problems will always
find something; some findings are wrong, already fixed, or would add abstraction for a case
that cannot happen. Say so and justify it.

## Phase 2: Prioritize

Classify each verified finding:

- **Critical** — broken behavior, accessibility failure, data loss, security
- **Major** — wrong public API, token-layer violation, missing test coverage for real logic
- **Minor** — naming, comment formatting, style guide details

Escalate findings that require an architecture change — those need `ds-plan-component`, not a
patch here.

## Phase 3: Repair

- Fix verified findings, most severe first.
- Preserve the approved architecture.
- Keep each fix focused on its finding; don't bundle in unrelated cleanups.
- Add regression coverage where the finding was a real defect.
- At most 5 findings per turn; more come by a later message to you. While iterating, run only
  the test a finding touches (`pnpm play:component <name> "<test name>"`; it waits for the dev
  server's rebuild of your edit).
- End every turn with this fixed check and report its output, pass or fail:

  ```bash
  pnpm play:component <name>        # add --suite a11y / --suite ssr if the turn touched that suite
  pnpm --filter @helvetia-design/core exec tsc --noEmit -p tsconfig.lib.json
  ```

## Phase 4: Validate

Only after the last turn, when no findings are left: follow the `ds-validate-component` skill.
Confirm the repairs introduced no regressions.

## Phase 5: Report

For every finding, return:

- Finding reference
- Resolution status — `RESOLVED` / `INVALID` / `BLOCKED` / `REQUIRES_APPROVAL`
- Changed files
- Validation evidence

For `INVALID`, give the reason it doesn't hold. For `BLOCKED` or `REQUIRES_APPROVAL`, state
what is needed to unblock it.

**Findings from a Figma plan** (`docs/plans/components/<name>-findings.md`, Workflow D pause):
tick each finding in that file with its status, then update the plan it names
(`<name>-figma-plan.md`) — only the rows your fix changed: anatomy (`@part` names and text),
token table, and drop its code-findings section. Report any row you could not update, e.g. a
changed variant axis. Resume then skips a re-plan.
