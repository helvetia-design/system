---
name: ds-review-pr
description: PR review playbook — classify an incoming PR, run only the checks it needs in isolation, merge the findings and draft the review comment, gate, post. Read-only; fixes nothing. Use when asked to review a PR by number.
argument-hint: <PR number>
---

# ds-review-pr

Run this playbook in the main session for PR $ARGUMENTS. **Read-only**: the author fixes,
nothing here is applied. The `## Steps` list is also the status board.

## Run it

1. `node scripts/fellowship-board/board.mjs start ds-review-pr pr-<N>` — prints the steps.
   Then start the dev server once, in the background: `pnpm start:test` (port 4000) in the PR worktree. It stays
   up for the whole run and is stopped at the end; every step tests and measures against it.
2. Work the steps in order. A step whose skill you load moves on the board by itself; a
   `review:` dispatch too, when its `description` starts with the step label. A step with no
   skill or a gate: `board.mjs next`. A step whose `if:` does not hold:
   `board.mjs set <n> skipped "<why>"` (`set 3.2 …` for one parallel item).
3. `review:` → dispatch the `reviewer` agent with the PR worktree path, the changed files and
   the skill — never the PR description's claims. Parallel items go out in one message.
4. At the `gate:` stop and wait for the human.

## Steps

1. classify
2. validate — `ds-component-validate` · if: component logic or markup changed
3. review: a11y — `ds-a11y-audit` · if: interaction, semantics, ARIA, focus or color changed ∥ review: tokens — `ds-tokens-audit` · if: SCSS or tokens changed ∥ review: polish — `ds-component-polish-audit` · if: component SCSS, markup or default strings changed ∥ review: docs — `ds-docs-validate` · if: Storybook or a public API changed
4. code review — `mattpocock-skills:code-review`
5. findings
6. comment — `ds-github-reply`
7. gate: approve the review comment
8. post

## Notes

- **Step 1**: `gh pr view <N>` and `gh pr diff <N> --name-only`; decide which items of steps
  2–3 apply — no component file reads yet. Check out the PR head in its own worktree
  (`git worktree add <scratch>/pr-<N>` + `gh pr checkout <N>` inside it); never switch this
  checkout's branch. Docs, CI or tooling only → skip 2–3 and review by hand in step 4.
- **Always check in step 1** (cheap, from `gh`): a changeset exists and its bump fits (a removed
  or renamed prop or token is not minor); `Closes #N` in the body; the linked issue meets
  `docs/agents/definition-of-ready.md`; no unrelated changes; wrappers touched when a form API
  changed.
- **Step 2** runs in the PR worktree, output piped to a file. A check that could not run is
  named with the reason.
- **Step 4**: Standards against `docs/STYLE_GUIDE.md`, Spec against the linked issue.
- **Step 5** merges everything into `docs/plans/components/pr-<N>-review.md`: `file:line`,
  severity (blocking / should / nit), the check that found it. Verify each reviewer finding
  against the diff first; drop the invalid ones with the reason.
- **Step 6** drafts the comment under `docs/plans/github/`.
- **Step 8**: `gh pr review <N> --comment --body-file <draft>`. Never approve, request changes
  or merge on the human's behalf. Then remove the PR worktree.
