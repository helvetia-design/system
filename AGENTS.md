# AGENTS.md

Helvetia Design System: a pnpm + turbo monorepo of Stencil web components (`ds-*`) with design
tokens, styles, and React/Angular wrappers. Priorities: accessibility (WCAG 2.2 AA), then
HTML → CSS → JavaScript, responsive 320px–2560px.

`CLAUDE.md` is a symlink to this file. Packages and apps have their own `AGENTS.md`.

## Rules

- Leave every change unstaged — the user reviews and commits.
- When reporting information to me, be extremly concise and sacrifice grammer for the sake of concision.
- Patches/fixes and minor/features get a changeset — the `ds-github-changeset` skill writes it, also left unstaged.

## Commands

Standard scripts (`build`, `test`, `lint`, `format`, `spell`) are in the root `package.json`. The non-obvious ones:

```bash
pnpm start                 # Core components dev server (IS_DS_DEVELOPMENT=true)
pnpm start:test            # Dev server for test runs: SSR bundle, no browser (port 4000)
pnpm run docs              # Storybook (`pnpm docs` is a pnpm v11 built-in)
pnpm tokens | pnpm styles  # Build tokens / styles only
pnpm --filter <package> test <file-filter>   # Single Vitest file
pnpm play                  # Playwright UI explorer (core)
pnpm play:component <name> ["<test>"] [--suite component|a11y|ssr]   # One component's tests
```

## Where to look

- Package domain language and patterns: its `CONTEXT.md`; see `docs/agents/domain.md`.
- Component code standards: `docs/STYLE_GUIDE.md`. Architecture, CSS variable cascade, deprecation policy: `docs/ARCHITECTURE.md`.
- Setup and troubleshooting: `docs/DEVELOPMENT.md`. Contribution and release flow: `CONTRIBUTING.md`. Security: `SECURITY.md`, `docs/SECRETS.md`.
- Issues: GitHub Issues — `docs/agents/issue-tracker.md`, labels in `docs/agents/triage-labels.md`.

## DS team

Every DS request runs as a **playbook**: load the skill and work its `## Steps` in this
session, one skill per step, after a kickoff banner that lists those steps (`ds-rules.md` →
Playbooks). Only `review:` steps (the read-only `reviewer` agent) and
`isolate:` steps (`general-purpose`) leave the session. Rules every run holds to, which skill
writes which files, and domain principles: `docs/agents/ds-rules.md`.

| Request                                          | Playbook                                         |
| ------------------------------------------------ | ------------------------------------------------ |
| New component, or a breaking change              | `ds-new`                                         |
| Bug in a shipped component, a findings file      | `ds-fix`                                         |
| Additive change, new variant, `spec #N`          | `ds-feature`                                     |
| Push a component into Figma, resume a paused one | `ds-figma`                                       |
| Retire public API (minor) / remove it (major)    | `ds-deprecate` / `ds-remove`                     |
| Element marked on another site                   | `ds-recreate`                                    |
| Write a spec issue, build nothing                | `ds-spec`                                        |
| Triage `needs-triage` issues                     | `ds-triage`                                      |
| Review a PR / resolve its conflicts / fix its CI | `ds-review-pr` / `ds-rescue-pr` / `ds-ci-triage` |
| Audit many components                            | `ds-audit-sweep`                                 |

Each playbook starts the status board (`scripts/fellowship-board/board.mjs start`); a gate is a
resume point (`board.mjs resume <component>` after `/clear`).
