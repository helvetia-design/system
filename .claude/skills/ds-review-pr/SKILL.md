---
name: ds-review-pr
description: Use when asked to review a PR by number. Classify it, run only the checks it needs in isolation, draft the review comment, gate, post. Read-only.
argument-hint: <PR number>
allowed-tools: Bash(cat:*)
---

# ds-review-pr

Run this playbook in the main session for PR $ARGUMENTS. **Read-only**: the author fixes,
nothing here is applied. The `## Steps` list is also the status board.

## Run it

`node scripts/playbook-board/board.mjs start ds-review-pr pr-<N>` prints the steps. A dev server
only when classify finds validate applies: in the PR worktree run `pnpm install --frozen-lockfile
&& pnpm --filter @helvetia-design/playwright build` (a fresh worktree has no `node_modules` and no
`packages/playwright/dist`; `start:test` builds tokens, assets and styles itself), then
`pnpm start:test` once, in the background with `timeout: 7200000` (port 4000, `DS_PORT` overrides). `review:` dispatches carry the PR worktree path, the
changed files and the skill — never the PR description's claims.

!`cat "${CLAUDE_PROJECT_DIR}/docs/agents/playbook-run.md"`

## Steps

1. classify
2. validate — `ds-component-validate` · if: component logic or markup changed ∥ review: code — `mattpocock-skills:code-review` ∥ review: a11y — `ds-a11y-audit` · if: interaction, semantics, ARIA, focus or color changed ∥ review: tokens — `ds-tokens-audit` · if: SCSS or tokens changed ∥ review: polish — `ds-component-polish-audit` · if: component SCSS, markup or default strings changed ∥ review: docs — `ds-docs-validate` · if: Storybook or a public API changed
3. findings and comment — `ds-github-reply`
4. gate: approve the review comment
5. post

## Notes

- **classify**: `gh pr view <N>` and `gh pr diff <N> --name-only`; decide which checks
  apply — no component file reads yet. Check out the PR head in its own worktree
  (`git worktree add <scratch>/pr-<N>` + `gh pr checkout <N>` inside it); never switch this
  checkout's branch. Docs, CI or tooling only → skip every check but `review: code`.
- **Always check in classify** (cheap, from `gh`): a changeset exists and its bump fits (a removed
  or renamed prop or token is not minor); `Closes #N` in the body; the linked issue meets
  `docs/agents/definition-of-ready.md`; no unrelated changes; wrappers touched when a form API
  changed.
- **The checks are one fan-out**: dispatch the reviewers in one message, then run validate in the
  PR worktree while they work, output piped to a file. A check that could not run is
  named with the reason.
- **`review: code`** runs both axes of `mattpocock-skills:code-review` inline (no sub-agents):
  Standards against `docs/STYLE_GUIDE.md`, Spec against the linked issue.
- **findings and comment** merges everything into `docs/plans/components/pr-<N>-review.md`: `file:line`,
  severity (blocking / should / nit), the check that found it. Verify each reviewer finding
  against the diff first; drop the invalid ones with the reason.
  Then it drafts the comment under `docs/plans/github/`.
- **post**: `gh pr review <N> --comment --body-file <draft>`. Never approve, request changes
  or merge on the human's behalf. Then stop the dev server, if any, and remove the PR worktree.
