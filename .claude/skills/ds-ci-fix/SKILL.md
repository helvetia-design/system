---
name: ds-ci-fix
description: Use when CI fails on the current branch's PR. Takes the latest finished Continuous run (or a given run), lists every failure with its fix, fixes what belongs to the branch, asks about the rest, and walks visual diffs component by component. Also just opens the run's Playwright report.
argument-hint: '[run id | run URL] · report [run id]'
allowed-tools: Bash(cat:*)
---

# ds-ci-fix

Run this playbook in the main session for: $ARGUMENTS. **The PR's CI ends green.** Every failure
gets a fix: the branch's own are fixed here, anything else is the human's call. The `## Steps`
list is also the status board.

Always the current branch and its PR. No argument → the PR's latest **finished** `👷 Continuous`
run; a run id or run URL → that run (it must belong to this branch and be finished).
`report` first → only open the report (last section).

## Run it

`node scripts/playbook-board/board.mjs start ds-ci-fix pr-<N>` prints the steps (`gh pr view --json number`).
Then start the dev server once, in the background with `timeout: 7200000`: `pnpm start:test`
(port 4000, `DS_PORT` overrides); it stays up for the whole run.

!`cat "${CLAUDE_PROJECT_DIR}/docs/agents/playbook-run.md"`

## Steps

1. collect
2. classify
3. gate: decide on unrelated failures · if: a failure does not belong to the branch
4. checks fix · if: lint, format, spell, types or build failed
5. fix — `ds-component-modify` · if: a failure in source, spec, play test or PO
6. test fix — `ds-test-visual` · if: SSR, variants or integration tests broke
7. visual review · if: the run has visual diffs
8. issue drafts — `ds-github-issue` · if: the human chose an issue at the gate
9. validate — `ds-component-validate`
10. gate: approve the fixes

## Notes

- **collect**: `bash .claude/skills/ds-ci-fix/fetch.sh [run]`. Exit 2 → relay its one-line
  reason (no PR, run green, still running, wrong branch) and stop the run. Otherwise it prints
  `PR`, `RUN_ID`, `RUN_URL`, `FAILED` (failed jobs), `LOG` (failed-job log, saved) and, when a
  Playwright job failed, `REPORT_DIR` (`.ci-reports/<runId>/`, gitignored, reused). Relay its
  `NOTE:` lines: a newer run still running; the run tested an older commit than local HEAD.
  Read `LOG` by grepping for errors (`##[error]`, `✘`, `Error:`) and its tail — never whole.
  With `REPORT_DIR`: `python3 -I .claude/skills/ds-ci-fix/review.py list <REPORT_DIR>` lists
  the failing screenshots by component (one row each for classify).
- **classify**: one row per failure, every failed job covered:

  | Failure | Kind | Scope | Fix |
  | ------- | ---- | ----- | --- |
  - Kind: lint / format / spell / types / build / unit / play / a11y / ssr / visual.
  - Scope **branch**: the branch's topic (components and files it touches) or caused by its
    diff (`git diff origin/<base>...`). **main**: fails the same on the base's latest Continuous
    run — fixed there already when that run is green. **unrelated**: neither.
  - Run tested an older commit → rerun the row on local HEAD; green → Fix = "fixed in <sha>".
  - Fix: what the change is, one line. Every row gets one.

- **Gate decide on unrelated failures**: one `AskUserQuestion` per main/unrelated row:
  `Fix here`, `GitHub issue` (stays red until fixed outside), `Merge main` (main row with a green
  base run — `git merge origin/<base>`; conflicts → `ds-rescue-pr`). Branch rows need no OK.
- **Environment before code**: a server already on the port → follow the `preflight:` line of
  `board.mjs start`: reuse this checkout's, never stop another worktree's (`DS_PORT=<free port>`);
  stale `packages/styles` → `pnpm styles` first. Rerun with `pnpm play:component <name> [--suite …]`
  only — never the whole project. Known-broken setups: `packages/playwright/CONTEXT.md`,
  `packages/core/CONTEXT.md` — don't re-prove them.
- **checks fix**: rerun the failing check locally (`pnpm lint` / `format` / `spell`, `tsc`, the
  package build), fix the source; cspell dictionary only for real terms.
- **fix**, **test fix**: never weaken, skip or delete a test to go green.
- **visual review**: follow `.claude/skills/ds-ci-fix/visual-review.md` — open the report,
  one `AskUserQuestion` per component (Approve / Fix / Skip), then approve and fix in one batch.
- **issue drafts**: only the rows the human sent to an issue; posted after the human's OK.
- **Gate approve the fixes**: the table with each row's outcome (fixed / approved / merged main /
  issue / skipped), suite output tail, what was not run and why. Proof: after the push, `/ds-ci-fix`.

## Only open the report

`/ds-ci-fix report [run]`: no board, no review. `fetch.sh [run]`; exit 2 or no `REPORT_DIR` →
relay the reason and the `NOTE:` lines, stop. Otherwise "Open the report" in `visual-review.md`.
