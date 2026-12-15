---
name: ds-remove
description: Use when a deprecation's removal major has come — delete the deprecated prop, enum value, event, slot, @part, token or component. Major changeset, PR draft.
argument-hint: <ds-component + what to remove, or issue number>
allowed-tools: Bash(cat:*)
---

# ds-remove

Run this playbook in the main session for: $ARGUMENTS. Each step loads its skill; the skill
holds the how. The `## Steps` list is also the status board.

## Run it

`node scripts/playbook-board/board.mjs start ds-remove ds-<name>` prints the steps. Then start
the dev server once, in the background with `timeout: 7200000`: `pnpm start:test` (port 4000, `DS_PORT` overrides);
it stays up for the whole run.

!`cat "${CLAUDE_PROJECT_DIR}/docs/agents/playbook-run.md"`

## Steps

1. gate: confirm the deprecation window has passed

### Build

2. remove — `ds-component-modify`
3. wrappers — `ds-component-wrappers` · if: a wrapper input or output goes
4. visual tests — `ds-test-visual` · if: a `visual.html` section goes

### Review

5. review: spec — `ds-spec-review` ∥ review: coverage — `ds-test-visual` ∥ review: tokens — `ds-tokens-audit` · if: a deprecated token goes
6. repair — `ds-component-modify` · if: a review found anything
7. stories — `ds-docs-stories`
8. validate — `ds-component-validate`

### Ship

9. figma check — `ds-figma-check` · if: `<name>.figma.md` exists ∥ changeset — `ds-github-changeset`
10. pr — `ds-github-pr` ∥ reply — `ds-github-reply` · if: started from an issue
11. gate: approve the run and its drafts, then post

## Notes

- **No grill, no plan.** The decisions were made when it was deprecated. The record is the
  `@deprecated … Removed in <major>.` JSDoc and the deprecation's CHANGELOG entry — the brief
  may be gone (plans are gitignored). That record is the spec for `review: spec`.
- **Gate confirm the window**: show the human the `@deprecated` lines, the removal major they
  name and the package's current version. Proceed only on their OK. Nothing marked
  `@deprecated` → stop: it was never deprecated, so this is `ds-deprecate` first.
- **remove** deletes everything the deprecation added: the member, its mapping onto the
  replacement, the `Loggable` warning, internal leftovers, a deprecated token
  (`ds-tokens-manage`, every reference moves to its replacement), and the tests that cover only
  the removed API. Deleting those tests is the change itself, not weakening the suite — name each
  deleted test in the report. Tests of the replacement stay.
- **visual tests** run nothing locally (CI only).
- **The reviews are one fan-out**; all findings go to **repair** — one pass.
- **stories**, after **repair**: the deprecation note becomes a migration note (old → new
  markup) on the page.
- **Ship is two steps.** The deprecation's Figma issue dropped the value; figma check confirms
  Figma no longer shows it and nothing else drifted (a gap → issue draft). With it, one
  changeset file (major; its line names what was removed and what replaces it); then the PR
  draft and, from an issue, the reply.
- **Gate approve the run**: show what changed since the last commit and the draft paths under
  `docs/plans/github/`, any Figma issue among them (the changeset is written first; the PR draft
  reads it). After approval, commit, then post; no PR and no issue yet → end with the
  `gh pr create --body-file …` line.
