# ds-ci-fix: visual review and the report

Read by the **visual review** step and by `/ds-ci-fix report`. `REPORT_DIR` comes from `fetch.sh`.

## Open the report

1. Serve `REPORT_DIR` — traces don't load over `file://`. Skip if port 9324 already answers. Run in
   the background with the max background timeout (7200000 ms):
   - **In Orca** (`$ORCA_CLI_COMMAND` is set): `python3 -I -m http.server 9324 --bind 127.0.0.1 -d <REPORT_DIR>`.
     Not `show-report` — it always opens the system browser too, with no flag to stop it.
   - **Outside Orca:** `npx playwright show-report <REPORT_DIR> --port 9324 --host 127.0.0.1` (from
     `packages/core`, so its Playwright version is used); it opens the report in the default browser.
2. In Orca only: `orca tab create --url http://127.0.0.1:9324 --split right --focus`.

`/ds-ci-fix report` stops here and reports the run URL, the failed jobs and the report URL.

## Review — one component at a time

Decisions first, then one batch. `python3 -I .claude/skills/ds-ci-fix/review.py list <REPORT_DIR>` →
failing screenshots grouped by component: `testId`, `test`, `project`, `ratio`,
`expected`/`actual`/`diff` PNGs, repo `baseline`, `approvable`, `resolvedByDesktop`. Show a
one-line overview (components, snapshot count).

- Point the tab at the component with `orca goto --url '<url>'` (outside Orca: give the user the
  URL): one failure → `http://127.0.0.1:9324/#?testId=<testId>`, several →
  `http://127.0.0.1:9324/#?q=s:failed%20<component>`. The user compares Expected / Actual / Diff /
  Side by side there; never generate images or pages of your own.
- In chat, list the component's snapshots numbered: `<n>. <test> · <project> · ratio <r>`.
- SSR rows (`approvable: false`) compare against the 💻 Desktop baseline:
  - `resolvedByDesktop: true` → mark "follows desktop #<n>"; no decision of its own.
  - otherwise → only `Fix` or `Skip` (the client render matches; approving would break the desktop test).
- Ask with the `AskUserQuestion` tool, never as chat text — one question per component, header
  `<n>/<total>` (e.g. `3/17`), question `🖼️ <component> — approve <what changed, one line>?`,
  options `Approve` (baseline updated), `Fix` (component matches expected; say what the fix would
  be), `Skip`. Splits (`approve 1,3 fix 2`) come through "Other". Record it, go to the next.

## Act — after the last component

Show the decision table and confirm once, then:

- **Approve:** `python3 -I .claude/skills/ds-ci-fix/review.py approve <REPORT_DIR> <testId>...` —
  copies the CI `actual` over the baseline. It skips SSR and stale baselines (repo baseline ≠
  report's expected); relay skips. Pass the IDs as separate args (pipe them one per line into
  `xargs`; zsh doesn't word-split `$ids`).
- **Fix:** `ds-component-modify` per component, one after another. Input: the snapshots to fix
  with their `expected`, `actual`, `diff` paths (it reads the PNGs) and test file; goal — render
  matches `expected`; find the regression in the branch diff (`git diff origin/<base>...`);
  test-first where a behavior test can catch it; verify by eye on the dev server against
  `expected` (baselines are Linux-only, no local pixel check); never touch `*-snapshots/`.
- Never `pnpm play:update`, no local visual suites.
