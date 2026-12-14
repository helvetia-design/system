---
name: ds-ci-visual-review
description: Walk the visual-test failures of the latest failing CI run component by component in the Playwright report — the user approves the new screenshot (baseline updated) or the component gets fixed to match the expected one. Also just opens the failing run's report. Use when CI visual tests fail on the PR.
---

# ds-ci-visual-review

Review first, act after: collect every decision, then apply them in one batch.

## 1. Report

Latest report lives in `.ci-reports/<runId>/`. Run `bash .claude/skills/ds-ci-visual-review/fetch.sh`; it reuses a
present download and stops (relay its reason, stop too) when there is nothing to review. Ensure the report is
served on `http://127.0.0.1:9324` and open (an Orca tab in Orca, else the default browser) — steps 2–3 of "Only open the report" below.

`python3 -I .claude/skills/ds-ci-visual-review/review.py list <REPORT_DIR>` → failing screenshots grouped by
component: `testId`, `test`, `project`, `ratio`, `expected`/`actual`/`diff` PNGs, repo `baseline`, `approvable`,
`resolvedByDesktop`. Show a one-line overview (components, snapshot count).

## 2. Review — one component at a time

- Point the existing tab at it with `orca goto --url '<url>'` (outside Orca: give the user the URL to open): one failure → `http://127.0.0.1:9324/#?testId=<testId>`,
  several → `http://127.0.0.1:9324/#?q=s:failed%20<component>`. The user compares Expected / Actual / Diff /
  Side by side there; never generate images or pages of your own.
- In chat, list the component's snapshots numbered: `<n>. <test> · <project> · ratio <r>`.
- SSR rows (`approvable: false`) — SSR compares against the 💻 Desktop baseline:
  - `resolvedByDesktop: true` → mark "follows desktop #<n>"; it needs no decision of its own.
  - otherwise → only `fix` or `skip` (the client render matches; approving would break the desktop test).
- Ask with the `AskUserQuestion` tool, never as chat text — one question per component, header `<n>/<total>` (e.g. `3/17`),
  question `🖼️ <component> — approve <what changed, one line>?`, options `Approve` (baseline updated), `Fix` (component
  matches expected; say what the fix would be), `Skip`. Splits (`approve 1,3 fix 2`) come through "Other". Record it,
  go to the next component.

## 3. Act — after the last component

Show the decision table and confirm once, then:

- **Approve:** `python3 -I .claude/skills/ds-ci-visual-review/review.py approve <REPORT_DIR> <testId>...` — copies the
  CI `actual` over the baseline. It skips SSR and stale baselines (repo baseline ≠ report's expected); relay skips.
  Pass the IDs as separate args (pipe them one per line into `xargs`; zsh doesn't word-split `$ids`).
- **Fix:** run `ds-component-modify` per component, one after another. Input: the
  snapshots to fix with their `expected`, `actual`, `diff` paths (it reads the PNGs) and test file; goal — render
  matches `expected`; find the regression in the branch diff (`git diff main...`); test-first where a behavior
  test can catch it; verify by eye on the dev server against `expected` (baselines are Linux-only, no local pixel
  check); never touch `*-snapshots/`; no changeset; leave changes unstaged.

## 4. Report

Per component: approved baselines, fixes with root cause, skips. Next CI run proves the fixes — check with `/ds-ci-visual-review` after pushing.

## Only open the report

When the user only wants to see the failing run's report, without reviewing it.

1. Run `bash .claude/skills/ds-ci-visual-review/fetch.sh`.
   - Exit 2: relay its one-line reason (green, still running, no Playwright failure, artifact expired) and stop.
   - Success: it prints the failed Playwright jobs and `REPORT_DIR=<path>` (`.ci-reports/<runId>/`, gitignored; reused if already downloaded).
2. Serve it — traces don't load over `file://`. Skip if port 9324 already answers. Run in the background
   with the max background timeout (7200000 ms):
   - **In Orca** (`$ORCA_CLI_COMMAND` is set): `python3 -I -m http.server 9324 --bind 127.0.0.1 -d <REPORT_DIR>`.
     Not `show-report` — it always opens the system browser too, with no flag to stop it.
   - **Outside Orca:** `npx playwright show-report <REPORT_DIR> --port 9324 --host 127.0.0.1` (from
     `packages/core`, so its Playwright version is used); it opens the report in the default browser.
3. In Orca only: `orca tab create --url http://127.0.0.1:9324 --split right --focus`.
4. Report: run URL, failed jobs, report URL.
