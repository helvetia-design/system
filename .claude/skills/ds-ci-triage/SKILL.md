---
name: ds-ci-triage
description: CI triage playbook — classify every failure of a PR's CI run as branch-caused, pre-existing or uncertain, fix only what the branch broke, validate narrowly, hand visual diffs to the human. Use when CI fails on a PR.
argument-hint: <PR number or run URL>
---

# ds-ci-triage

Run this playbook in the main session for: $ARGUMENTS. **Fix only what the branch broke.**
Everything else is reported; uncertain cases go to the human before any edit. The `## Steps`
list is also the status board.

## Run it

1. `node scripts/fellowship-board/board.mjs start ds-ci-triage pr-<N>` — prints the steps.
   Then start the dev server once, in the background: `pnpm start:test` (port 4000). It stays
   up for the whole run and is stopped at the end; every step tests and measures against it.
2. Work the steps in order. A step whose skill you load moves on the board by itself. A step with no
   skill or a gate: `board.mjs next`. A step whose `if:` does not hold:
   `board.mjs set <n> skipped "<why>"`.
3. At a `gate:` stop and wait for the human.

## Steps

1. classify
2. gate: approve the classification · if: a failure is uncertain or unrelated
3. fix — `ds-component-modify` · if: a branch-caused failure in source, spec, play test or PO
4. test fix — `ds-test-visual` · if: visual, SSR, variants or integration tests broke
5. issue drafts — `ds-github-issue` · if: an unrelated failure
6. validate — `ds-component-validate`
7. gate: approve visual diffs · if: the run has visual diffs

## Notes

- **Step 1**: `gh run view <id> --log-failed` (to a file; read the tail). One row per failure:

  | Failure | Class (branch-caused / pre-existing / uncertain) | Evidence | Action |

  Branch-caused only if it passes on the base commit or the diff plainly explains it.

- **Environment before code**: a stale server on port 4000 (maybe another worktree's) → kill
  it, then this run's `pnpm start:test`; stale `packages/styles` → `pnpm styles` first. Rerun
  with `pnpm play:component <name> [--suite …]` only — never the whole project. Known-broken setups:
  `packages/playwright/CONTEXT.md`, `packages/core/CONTEXT.md` — don't re-prove them.
- **Steps 3–4**: never weaken, skip or delete a test to go green.
- **Step 5**: unrelated failures become issue drafts, posted after the human's OK — never fixed
  in this PR.
- **Gate 7**: visual diffs are not fixed locally (no local visual suites). Open them with
  `ds-ci-visual-review`; new baselines come only from the human via
  `/ds-test-screenshots`. Never `pnpm play:update`.
- Report: the table, what was fixed, the suite output tail, what was not run and why.
- Shared rules: `docs/agents/ds-rules.md`.
