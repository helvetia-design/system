---
name: ds-deprecate
description: Use when a public prop, enum value, event, slot, @part, token or whole ds-* component should go away. Deprecate without breaking consumers, minor changeset, Figma removal.
argument-hint: <ds-component + what to deprecate, or issue number>
allowed-tools: Bash(cat:*)
---

# ds-deprecate

Run this playbook in the main session for: $ARGUMENTS. Each step loads its skill; the skill
holds the how. The `## Steps` list is also the status board.

## Run it

`node scripts/playbook-board/board.mjs start ds-deprecate ds-<name>` prints the steps. Then
start the dev server once, in the background with `timeout: 7200000`: `pnpm start:test` (port
4000, `DS_PORT` overrides); it stays up for the whole run.

!`cat "${CLAUDE_PROJECT_DIR}/docs/agents/playbook-run.md"`

## Steps

### Plan

1. grill — `mattpocock-skills:grilling`
2. plan — `ds-component-plan` · if: more than one member goes, or other components use it
3. review: plan — `ds-component-plan-review` · if: plan ran
4. gate: approve the brief or plan

### Build

5. deprecate (tdd) — `ds-component-modify`
6. wrappers — `ds-component-wrappers` · if: a wrapper input or output is deprecated
7. visual tests — `ds-test-visual` · if: the replacement adds a `visual.html` section

### Review

8. review: spec — `ds-spec-review` ∥ review: coverage — `ds-test-visual` ∥ review: tokens — `ds-tokens-audit` · if: a token is deprecated
9. repair — `ds-component-modify` · if: a review found anything
10. stories — `ds-docs-stories`
11. validate — `ds-component-validate`

### Ship

12. isolate: figma drift — `ds-figma-review` · if: `<name>.figma.md` exists ∥ changeset — `ds-github-changeset` ∥ pr — `ds-github-pr` ∥ reply — `ds-github-reply` · if: started from an issue
13. gate: approve the run and its drafts, then post

## Notes

- **grill settles four things** in `docs/plans/components/<name>-brief.md`: what exactly is
  deprecated, its replacement (or "nothing — drop it"), the major that removes it, and who uses
  it (internal uses counted; consumers from the human, or "unknown"). No replacement decision
  and no removal major → no deprecation yet; stop.
- **plan lists every surface it reaches** (without a plan, the brief does): the member,
  `--ds-<name>-*` tokens and public `--` variables, Angular/React wrapper inputs and outputs,
  stories and controls, internal use in other components. Internal use migrates in this run;
  consumers migrate on their own.
- **deprecate**: one red → green cycle per seam — the old API still works and warns, the
  replacement works. No existing test is deleted.
  - `@deprecated Use <replacement> instead. Removed in <major>.` JSDoc on the member.
  - The old API maps onto the replacement. A deprecation that changes behavior is breaking →
    stop and name `ds-new` instead.
  - One console warning per instance via the `Loggable` logger — component, old API,
    replacement, removal major — also for an initial attribute value, not only on `@Watch`.
  - A deprecated token: `ds-tokens-manage` Phase 5 — the old token stays, resolves to the new
    one, `$description` marks it deprecated.
- **visual tests** run nothing locally (CI only).
- **The reviews are one fan-out**; all findings go to **repair** — one pass.
- **stories**, after **repair**: the deprecated member leaves controls and examples; its page
  gets a deprecation note with old → new markup.
- **The ship step is one fan-out.** Figma drift is not a drift check here: the deprecated value
  is removed from Figma **now**, so new designs stop using it while code still renders it.
  Dispatch `general-purpose` with the description `figma drift <name>`; `ds-figma-review` treats
  a `@deprecated` value as expected-absent. Plus one changeset file (minor; its line names the
  member, its replacement, the removal major and a search-and-replace recipe consumers can
  run), the PR draft and, from an issue, the reply.
- **Gate approve the run**: show what changed since the last commit and the draft paths under
  `docs/plans/github/` (the changeset is written first; the PR draft reads it). After approval,
  commit, then post; no PR and no issue yet → end with the `gh pr create --body-file …` line.
