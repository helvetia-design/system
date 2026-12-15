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

- Package domain language and patterns: its `CONTEXT.md`; see `docs/agents/domain.md`. Read the heading you need with `graphify section "<heading>"`, not the whole file — several are over 20k characters.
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
| APL component into the DS, plan in Jira ticket   | `ds-apl-transform`                               |
| Write a spec issue, build nothing                | `ds-spec`                                        |
| Triage `needs-triage` issues                     | `ds-triage`                                      |
| Review a PR / resolve its conflicts / fix its CI | `ds-review-pr` / `ds-rescue-pr` / `ds-ci-fix`    |
| Audit components against the DS guidelines       | `ds-audit-component`                             |

A design decision before a playbook (pain points, other design systems, options as a deck):
`/ds-design-research` — a skill of its own, no board.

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

Knowledge graph in `graphify-out/`. Use it before the first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for the lines it points to.

- Lookups, terse `file:line`: `graphify def NAME`, `callers NAME` / `callees NAME` (`--depth 3` for callers of callers; `callers` already cross-checks with rg, do not grep again), `chain FROM TO`, `importers FILE`, `tests NAME`, `outline FILE`.
- Broad: `graphify query "<question>"`, `path "<A>" "<B>"`, `explain "<concept>"`. Text under a Markdown heading: `graphify section "<heading>"`, no need to open the .md.
- One component's tests, stories, MDX docs, SCSS, figma docs, changesets: `graphify explain <Component> --all` (ambiguous name → pass the `packages_core_…` id). Tests only: `graphify tests <Component>`.
- Design tokens are nodes named like their CSS variable without `--`: `explain <token>` (definition in `Base.tokens.json`, alias target, SCSS users), `path <token> <token>` (alias chain to the global token), `affected <token>` (what breaks), `explain <name>.style.scss` / `.host.scss` (tokens a component uses), `explain "ds-global-font-weight-*"` (a whole group; groups end in `-*`).
- Navigation: `graphify-out/wiki/index.md` if it exists; `graphify-out/GRAPH_REPORT.md` only for architecture review or when the commands above fall short.
- After modifying code: `pnpm graph` (AST-only, no API cost). It also links stories, MDX docs, tests and changesets to their `ds-*` component and adds SCSS files and tokens as nodes.
