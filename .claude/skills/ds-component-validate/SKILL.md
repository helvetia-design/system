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

This repo uses **pnpm workspaces + Turbo** (no Nx). Available checks:

| Check              | Command                                                    |
| ------------------ | ---------------------------------------------------------- |
| Unit tests         | `pnpm --filter @helvetia-design/core test`                 |
| Single unit file   | `pnpm --filter @helvetia-design/core test -- <path>`       |
| Lint               | `pnpm --filter @helvetia-design/core lint`                 |
| Build (core)       | `pnpm core`                                                |
| Interaction tests  | `pnpm play:component <name>`                               |
| A11y tests         | `pnpm play:component <name> --suite a11y`                  |
| SSR tests          | `pnpm play:component <name> --suite ssr`                   |
| Single Playwright  | `pnpm play:component <name> "<test name>" [--suite …]`     |
| No watching server | `pnpm play:rebuild <name> [--suite …]` (builds once first) |
| Visual tests       | CI only. Never run locally; report as NOT_VERIFIED (CI)    |
| Spell check        | `pnpm spell`                                               |
| Format check       | `pnpm format:check`                                        |

Do not invent commands. If a check you want doesn't exist, say so and move on.

## Phase 2: Static validation

Run the mechanical checks through the skills that own them — don't eyeball what a script
already verifies:

```bash
node .claude/skills/ds-component-lint/index.js <component>
```

`ds-component-lint` covers divider comments and their order, JSDoc on every
`@Prop`/`@Event`/`@Method`, documented `@slot`/`@part`, and `@Type`/`@OneOf`/`@Required`
validator coverage with type matching. It takes `--fix` for the auto-correctable subset — if
you use it, re-run `tsc --noEmit`, since fixing a prop's optionality can surface real type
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
- TypeScript and lint errors.

## Phase 3: Automated validation

Run targeted checks before repository-wide ones — a single test file before the suite, the
core package before `pnpm build`.

Run Playwright only through `play:component` (it waits for the dev server's rebuild), one suite
per call, and only the suites the change can affect. Each whole file runs once; filter to one
test while iterating. No server → `BLOCKED`, never start one here. A suite that already ran
green in this run after the last source edit is not run again: cite that run's result line and
when it ran. Lint, `tsc`, spell, unit and format always run.

**Always run `pnpm spell`** (it is cheap) alongside lint: spell failures live in comments and
JSDoc the lint scripts never read, and a late spell flag costs a whole extra round.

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
