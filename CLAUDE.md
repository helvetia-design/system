# CLAUDE.md

Helvetia Design System: a pnpm + turbo monorepo of Stencil web components (`ds-*`) with design
tokens, styles, and React/Angular wrappers. Priorities: accessibility (WCAG 2.2 AA), then
HTML → CSS → JavaScript, responsive 320px–2560px.

Packages and apps have their own `CLAUDE.md`.

## Rules

- Leave every change unstaged — the user reviews and commits. Commit only when the user asks, or in a playbook right after the human approves a gate; never push.
- Every commit goes through the `git-commit` skill. The message is a plain sentence in the imperative, like `git log` shows — no `feat:` / `fix:` prefix, whatever the skill or `CONTRIBUTING.md` suggests.
- Report to the user in Caveman style (see Communication and writing).
- Follow-up work you notice but leave for later goes on the worktree's to-do list: `node scripts/playbook-board/board.mjs todo add "<short title>" --notes "<details>" --kind <a11y|bug|test|docs|tokens|figma|tooling> --prio <high|normal|low>` (Worktree tab of the Orca panel). The title is at most 80 characters and scannable; the detail goes in `--notes`.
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

## Playbooks

Every DS request runs as a playbook skill, worked in this session: post a kickoff banner
listing its `## Steps`, then run one skill per step (`ds-rules.md` → Playbooks). No role
agents. Only `review:` steps (read-only `reviewer` subagent) and `isolate:` steps
(`general-purpose` subagent) leave the session. Rules every run holds to, which skill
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

Each playbook starts the status board (`scripts/playbook-board/board.mjs start`; its Orca panel also launches playbooks and runs root scripts); a gate is a
resume point (`board.mjs resume <component>` after `/clear`).

## Communication and writing

### Caveman

Use the caveman skill for:

- Routine developer communication
- Progress updates
- Exploration summaries
- Implementation summaries

### Humanizer

Use the humanizer skill when creating or updating:

- Public documentation
- Storybook documentation
- README files
- Release announcements
- Migration guides
- User-facing descriptions

### Writing rules

- Write all documentation in English, whatever language the user chats in: Storybook, README, `docs/`, `CLAUDE.md` / `CONTEXT.md`, skills, changesets and code comments.
- Never apply Caveman to public documentation.
- Never apply Humanizer to source code.
- Preserve technical accuracy and terminology.
- Preserve accessibility requirements.
- Avoid unnecessary marketing language.
- Follow the existing design system writing style.

## Research strategy

- Use Graphify for internal codebase research (see below).
- Use web search and fetch for external documentation, technical research and design system benchmarks.
- Prefer official documentation and primary sources.
- Use lightweight subagents for extensive research.
- Return concise findings with source URLs.
- Never send internal code, credentials or confidential URLs to external research services.
- Avoid crawling entire websites unless necessary.

### Graphify

This project has a knowledge graph at `graphify-out/` with god nodes, community structure, and cross-file relationships.

- When `graphify-out/graph.json` exists, use the graph before your first grep, search or source-file read for a codebase question. Put this rule in every subagent prompt that explores code.
- Precise lookups, terse `file:line` output: `graphify def NAME`, `callers NAME` / `callees NAME` (add `--depth 3` for callers of callers), `chain FROM TO`, `importers FILE`, `tests NAME`, `outline FILE`. `callers` already cross-checks with rg, so do not grep again to confirm.
- Broad questions on how a feature spans files: `graphify query "<question>"`. Relationships: `graphify path "<A>" "<B>"`. Focused concepts: `graphify explain "<concept>"`. Text under a Markdown heading: `graphify section "<heading>"`, no need to open the .md.
- Everything about one component — tests, stories, MDX docs, SCSS, figma docs, changesets: `graphify explain <Component> --all` (an ambiguous name lists node ids; pass the `packages_core_…` one). Its tests only: `graphify tests <Component>`.
- Design tokens are nodes named like their CSS variable without the leading `--`. Definition line in `Base.tokens.json`, alias target and the SCSS files using it: `graphify explain ds-button-color-primary-base-text`. Alias chain down to the global token: `graphify path <token> <token>`. What breaks when a token changes: `graphify affected <token>`. Tokens a component uses: `graphify explain <name>.style.scss` (or `.host.scss`). All tokens of a group, without opening the JSON: `graphify explain "ds-global-font-weight-*"` (groups end in `-*`, the root is `Base.tokens.json`).
- Read raw files only for the lines these commands point to.
- If `graphify-out/wiki/index.md` exists, use it for broad navigation instead of raw source browsing.
- Read `graphify-out/GRAPH_REPORT.md` only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `pnpm graph` to keep the graph current (AST-only, no API cost). It runs `graphify update .`, then `scripts/graphify-link.mjs`, which adds what the AST pass misses: stories, MDX docs, tests and changesets linked to their `ds-*` component, plus SCSS files and design tokens as nodes.
