---
name: ds-component-validate
description: Validate a component against standards, spec and acceptance criteria — static checks, build, tests — with PASS/FAIL evidence. Use after implementing, modifying or repairing one.
---

# ds-component-validate

Validate a component against project standards, its specification and its acceptance criteria.

**Never report a check as passing without the command output that proves it.**

## Input

- Component name or changed files
- Requirements and acceptance criteria
- Architecture plan, if available

## Phase 1: Discover

- Inspect the changed files.
- Identify affected components and dependencies — a shared mixin, `Field` wrapper or util
  change reaches every consumer of it.

This repo uses **pnpm workspaces + Turbo** (no Nx). Lint, format and spell run on the changed
files only, unit tests on the component's spec files only:

```bash
files=$({ git diff --name-only main...HEAD; git diff --name-only HEAD; git ls-files --others --exclude-standard; } | sort -u | while read -r f; do [ -f "$f" ] && echo "$f"; done)
echo "$files" | grep -E '\.(ts|tsx|js|mjs)$' | xargs -r npx eslint              # lint
echo "$files" | xargs -r npx prettier --check --ignore-unknown                  # format
echo "$files" | xargs -r pnpm exec cspell --no-progress --no-must-find-files    # spell
```

| Check               | Command                                                                      |
| ------------------- | ---------------------------------------------------------------------------- |
| Lint, format, spell | the block above                                                              |
| Unit tests          | `pnpm --filter @helvetia-design/core test <name>` (file filter)              |
| Typecheck           | `pnpm --filter @helvetia-design/core exec tsc --noEmit -p tsconfig.lib.json` |
| Build (core)        | `pnpm --filter @helvetia-design/core build` — see Phase 3                    |
| Interaction tests   | `pnpm play:component <name>`                                                 |
| A11y tests          | `pnpm play:component <name> --suite a11y`                                    |
| SSR tests           | `pnpm play:component <name> --suite ssr`                                     |
| Single Playwright   | `pnpm play:component <name> "<test name>" [--suite …]`                       |
| No watching server  | `pnpm play:rebuild <name> [--suite …]` (builds once first)                   |
| Visual tests        | CI only. Never run locally; report as NOT_VERIFIED (CI)                      |

The typecheck needs the generated `src/global/constants/tags.constant.ts`; a fresh checkout
gets it from the core build. Do not invent commands. If a check you want doesn't exist, say so
and move on.

## Phase 2: Static validation

Run the mechanical checks through the skills that own them — don't eyeball what a script
already verifies:

```bash
node .claude/skills/ds-component-lint/index.js <component>
```

`ds-component-lint` covers divider comments and their order, JSDoc on every
`@Prop`/`@Event`/`@Method`, documented `@slot`/`@part`, and `@Type`/`@OneOf`/`@Required`
validator coverage with type matching. It takes `--fix` for the auto-correctable subset — if
you use it, re-run the typecheck, since fixing a prop's optionality can surface real type
errors (`hasValue()` is not a TS type guard under `strict`).

For design tokens, use the `ds-tokens-audit` skill — it reports findings without editing.
Acting on them is `ds-tokens-manage`'s. Neither skill's rules are
repeated here.

Then check by reading, what no script covers:

- Architecture compliance (`docs/ARCHITECTURE.md`, `packages/core/CONTEXT.md`).
- Public API consistency — `ds-` prefix, `ds<Name>` events, `listenTo*`/`*Changed`/`handle*`
  handler naming, `readonly` on every `@Prop()`.
- `packages/core/src/index.ts` exports a public interface type only when the plan names one; a
  new component needs no entry.
- No new dependencies that weren't approved.
- Migration docs are there (presence only, not their content):
  - `docs/plans/components/<name>-material-gap.md` exists → the component's `2-Usage.mdx` has its
    "Migrating from Angular Material" table. Missing → `FAIL`.
  - A breaking change in a `ds-new` run (the brief says so) → a page in
    `apps/storybook/src/development/01-migrations/` covers it. Missing → `FAIL`.
  - A `ds-remove` run → the component's docs page has the migration note (old → new markup) its
    stories step writes. Missing → `FAIL`.
- TypeScript and lint errors.

## Phase 3: Automated validation

Every check runs scoped (the table above); a package- or repo-wide run only on the human's
request.

**Build:** the run's one full core build is the wrappers step's. If no source changed after it,
cite its result line and when it ran. If a source edit came later (repair), build once with
`pnpm --filter @helvetia-design/core build` and revert its drift (`docs/agents/ds-rules.md` →
Every run, "Revert build drift"). Never `pnpm core` or `--force`.

Run Playwright only through `play:component` (it waits for the dev server's rebuild), one suite
per call, and only the suites the change can affect. Each whole file runs once; filter to one
test while iterating. No server → `BLOCKED`, never start one here. A suite that already ran
green in this run after the last source edit is not run again: cite that run's result line and
when it ran. Lint, typecheck, spell, unit and format always run.

**Always run the spell check** (it is cheap) alongside lint: spell failures live in comments
and JSDoc the lint scripts never read, and a late spell flag costs a whole extra round.

**Never run `pnpm play:update`.** Re-baselining visual snapshots goes through the
`ds-test-screenshots` skill, which posts a PR comment and is user-invoked only. If visual
tests fail, report the diff — do not accept the new snapshots.

## Phase 4: Requirements validation

Evaluate every acceptance criterion and assign exactly one status:

- `PASS` — verified, with the evidence that proves it
- `FAIL` — verified broken, with the failing output
- `NOT_VERIFIED` — no way to check it here; say why
- `NOT_APPLICABLE` — out of scope for this change; say why

## Phase 5: Report

Return:

- Commands executed, with their outcome
- Validation results per criterion
- Failed checks, with the relevant output
- Checks **not** executed, and why
- Remaining risks

Automated a11y tests (axe) catch a subset of WCAG 2.2 AA. Report what axe verified — never
claim full WCAG compliance on the basis of automated tests alone.
