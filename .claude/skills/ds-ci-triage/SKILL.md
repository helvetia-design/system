---
name: ds-ci-triage
description: Use when CI fails on a PR. Classify each failure as branch-caused, pre-existing or uncertain, fix only what the branch broke, hand visual diffs to the human.
argument-hint: <PR number or run URL>
allowed-tools: Bash(cat:*)
---

# ds-ci-triage

Run this playbook in the main session for: $ARGUMENTS. **Fix only what the branch broke.**
Everything else is reported; uncertain cases go to the human before any edit. The `## Steps`
list is also the status board.

## Run it

`node scripts/playbook-board/board.mjs start ds-ci-triage pr-<N>` prints the steps. Then start the dev server once, in the background with `timeout: 7200000`: `pnpm start:test`
(port 4000, `DS_PORT` overrides); it stays up for the whole run.

!`cat "${CLAUDE_PROJECT_DIR}/docs/agents/playbook-run.md"`

## Steps

1. classify
2. gate: approve the classification · if: a failure is uncertain or unrelated
3. fix — `ds-component-modify` · if: a branch-caused failure in source, spec, play test or PO
4. test fix — `ds-test-visual` · if: visual, SSR, variants or integration tests broke
5. issue drafts — `ds-github-issue` · if: an unrelated failure
6. validate — `ds-component-validate`
7. gate: approve visual diffs · if: the run has visual diffs

## Notes

- **classify**: `gh run view <id> --log-failed` (to a file; read the tail). One row per failure:

  | Failure | Class (branch-caused / pre-existing / uncertain) | Evidence | Action |

  Branch-caused only if it passes on the base commit or the diff plainly explains it.

- **Environment before code**: a server already on the port → follow the `preflight:` line of
  `board.mjs start`: reuse this checkout's, never stop another worktree's (`DS_PORT=<free port>`); stale `packages/styles` → `pnpm styles` first. Rerun
  with `pnpm play:component <name> [--suite …]` only — never the whole project. Known-broken setups:
  `packages/playwright/CONTEXT.md`, `packages/core/CONTEXT.md` — don't re-prove them.
- **fix** and **test fix**: never weaken, skip or delete a test to go green.
- **issue drafts**: unrelated failures become issue drafts, posted after the human's OK — never fixed
  in this PR.
- **Gate approve visual diffs**: visual diffs are not fixed locally (no local visual suites). Open them with
  `ds-ci-visual-review`; new baselines come only from the human via
  `/ds-test-screenshots`. Never `pnpm play:update`.
- Report: the table, what was fixed, the suite output tail, what was not run and why.
