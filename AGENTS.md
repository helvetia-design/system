# AGENTS.md

Helvetia Design System: a pnpm + turbo monorepo of Stencil web components (`ds-*`) with design
tokens, styles, and React/Angular wrappers. Priorities: accessibility (WCAG 2.2 AA), then
HTML → CSS → JavaScript, responsive 320px–2560px.

`CLAUDE.md` is a symlink to this file. Packages and apps have their own `AGENTS.md`.

## Rules

- Leave every change unstaged — the user reviews and commits.
- When reporting information to me, be extremly concise and sacrifice grammer for the sake of concision.
- Patches/fixes and minor/features get a changeset — the `ds-changeset` skill writes it, also left unstaged.

## Commands

Standard scripts (`build`, `test`, `lint`, `format`, `spell`) are in the root `package.json`. The non-obvious ones:

```bash
pnpm start                 # Core components dev server (IS_DS_DEVELOPMENT=true)
pnpm run docs              # Storybook (`pnpm docs` is a pnpm v11 built-in)
pnpm tokens | pnpm styles  # Build tokens / styles only
pnpm --filter <package> test <file-filter>   # Single Vitest file
pnpm play                  # Playwright UI explorer (core)
pnpm play:component <name> ["<test>"] [--suite a11y|ssr]   # One component, line reporter, 4-min cap
pnpm start:test            # Dev server for agent and test runs: SSR test bundle, no browser window
pnpm play:rebuild <name> …                   # For a server that does not watch: dev build once, then play:component
```

## Where to look

- Package domain language and patterns: its `CONTEXT.md`; see `docs/agents/domain.md`.
- Component code standards: `docs/STYLE_GUIDE.md`. Architecture, CSS variable cascade, deprecation policy: `docs/ARCHITECTURE.md`.
- Setup and troubleshooting: `docs/DEVELOPMENT.md`. Contribution and release flow: `CONTRIBUTING.md`. Security: `SECURITY.md`, `docs/SECRETS.md`.
- Issues: GitHub Issues — `docs/agents/issue-tracker.md`, labels in `docs/agents/triage-labels.md`.

## DS team

Specialist agents with disjoint file ownership, `ds-*` skills, and workflows for a new
component, a bug fix, a feature, a Figma mirror and a deprecation. **You are the orchestrator** —
dispatch them, don't do their work. See `docs/agents/ds-team.md`, then only the workflow file
the run needs (`docs/agents/workflows/`). A bug fix is one agent (`component-engineer`), not the
full pipeline.

**Kickoff:** a DS-team run opens with the kickoff banner, then `board.mjs start`. Format and step lines:
`docs/agents/ds-team.md` → Kickoff banner; `/new`, `/fix`, `/feature` and `/figma` carry their own.
