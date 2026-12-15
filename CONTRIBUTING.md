# 📖 Contributing to Helvetia Design System

Thank you for your interest in contributing! This document covers the contribution workflow — git, PRs, and community guidelines.

For setup, architecture, and code standards, see the dedicated documentation files linked at the bottom.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Git Workflow](#git-workflow)
- [Reporting Issues](#reporting-issues)
- [Fixing a Bug](#fixing-a-bug)
- [Creating a Feature](#creating-a-feature)
- [Adding a New Component](#adding-a-new-component)
- [Adding Icons](#adding-icons)
- [Code Standards](#code-standards)
- [Testing](#testing)
- [Security](#security)
- [Further Reading](#further-reading)
- [License](#license)

## Code of Conduct

Please read and follow our [Code of Conduct](CODE_OF_CONDUCT.md). We are committed to providing a welcoming and inclusive environment for all contributors.

## Getting Started

### Prerequisites

- **Node.js**: >=24 <25
- **pnpm**: 11.x
- **Claude Code** (for the DS playbooks): see [Claude Code Setup](#claude-code-setup).

### Setup

```bash
git clone https://github.com/helvetia-design/system.git
cd system
nvm use
corepack enable
pnpm install --frozen-lockfile
```

For full setup instructions, troubleshooting, and dev server details, see [DEVELOPMENT.md](docs/DEVELOPMENT.md).

### Claude Code Setup

The DS playbooks (`.claude/skills/ds-*`) lean on a few plugins and tools. Do this once per machine; a session without a required plugin prints a warning.

**Plugins.** `.claude/settings.json` declares the marketplaces and enables the plugins below. Claude Code offers to install them when you trust the repo; accept. If it doesn't, run in a Claude Code session:

```
/plugin marketplace add forrestchang/andrej-karpathy-skills
/plugin marketplace add DietrichGebert/ponytail
/plugin marketplace add akramsystems/caveman
/plugin marketplace add blader/humanizer
/plugin marketplace add thedotmack/claude-mem
/plugin install mattpocock-skills@claude-plugins-official
/plugin install andrej-karpathy-skills@karpathy-skills
/plugin install ponytail@ponytail
/plugin install caveman@akramsystems-plugins
/plugin install humanizer@humanizer
/plugin install claude-mem@thedotmack
```

| Plugin / tool            | Why                                                                                                           |
| ------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `mattpocock-skills`      | Playbooks use `grilling`, `/to-spec`, `code-review`, `/retro`.                                                |
| `caveman`                | `CLAUDE.md` requires terse replies for routine developer communication.                                       |
| `humanizer`              | `CLAUDE.md` requires it for public docs, Storybook docs, READMEs, release notes.                              |
| `ponytail`               | Smallest-change coding mode.                                                                                  |
| `andrej-karpathy-skills` | Karpathy-inspired coding principles: think first, keep changes simple and surgical.                           |
| `claude-mem`             | Session memory across Claude Code runs.                                                                       |
| `graphify` CLI           | Knowledge graph for code research; hooks in `.claude/settings.json` call it. The skill itself is in the repo. |

Install the graphify CLI, then build the graph once (it is gitignored; git hooks refresh it after commits):

```bash
uv tool install graphifyy   # or: pipx install graphifyy
graphify --version
```

Then run `/graphify` in Claude Code once.

**Optional MCP servers** (via plugins, install as needed):

- `figma@claude-plugins-official` — needed for `/ds-figma` and the `ds-figma-*` skills.
- `github@claude-plugins-official` — issue and PR work (`ds-github-*`); the [GitHub CLI](https://cli.github.com) works too.
- `playwright@claude-plugins-official` — browser checks.

The playbook status board needs [Orca](#orca-plugin-playbook-board). Once its Design System panel is installed, the gear at its top right checks everything in this section and installs what is missing.

## Git Workflow

### Branch Naming

Use descriptive prefixes for branch names:

- `feat/<name>` — new features or components
- `fix/<name>` — bug fixes
- `chore/<name>` — maintenance tasks
- `docs/<name>` — documentation updates

### Commit Messages

Write a plain sentence in the imperative, as `git log` shows them. No `feat:` / `fix:` prefix:

```
Add button component with primary and secondary variants
Resolve focus state contrast issue on tag component
Update contribution guidelines
```

### Creating a Pull Request

1. **Create a changeset** if your changes affect end users:

   ```bash
   pnpm changeset
   ```

   - `patch` — bug fixes, non-breaking style tweaks
   - `minor` — new features, new components
   - `major` — breaking changes (prop renames, removed elements, behavior changes)

   See [ARCHITECTURE.md — Changesets and Versioning](docs/ARCHITECTURE.md#release-and-versioning) for how changesets flow into the release pipeline.

2. **Open a PR against the `main` branch**
   - Include a descriptive title
   - Reference related issues if applicable
   - Ensure all checks pass (`pnpm lint && pnpm format`)

3. **Address review feedback** before merging

### Bot Commands

Post these as a PR comment to trigger automation:

| Command               | Effect                                                                                                                                                                                                                                                                                                |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/update-screenshots` | Regenerates visual regression snapshots and commits them to your branch. Use after intentional visual changes. Only failing screenshots are saved; add `--all` with a component (`/update-screenshots button --all`) to rewrite all of its screenshots, e.g. for changes under the 5% diff threshold. |
| `/preview`            | Deploys the PR's current head to Vercel (core and docs only) for manual testing and comments the URLs. OWNER and MEMBER only, no fork PRs. Vercel no longer builds PRs on push; comment again after new commits.                                                                                      |
| `/snapshot`           | Publishes a snapshot npm version from your branch so you can test it in a real project before merging. See [Snapshot Versions](docs/ARCHITECTURE.md#snapshot-versions-testing-before-merge) for details.                                                                                              |
| `/cib`                | Post on an **issue** to auto-create a correctly named branch. The issue must have a type label (`✨ feature`, `🐛 bug`, `🔧 chore`, …); other labels such as `ready-for-agent` are skipped.                                                                                                           |

`/cib` is an issue comment, not a PR comment. The type label chooses the branch prefix: `✨ feature` → `feat/…`, `🐛 bug` → `fix/…`, `🔧 chore` → `chore/…` (also `♻️ refactor`, `🧪 test`, `💥 breaking change`, `⚡️ perf`, `🚀 release`, `🛡️ lts`). Without one of those labels the workflow runs but creates nothing.

### Claude Code Commands

Type these in a Claude Code session in this repo (defined in `.claude/commands/`):

| Command               | Effect                                                                                                                                                                                                                                                                 |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/dev`                | Starts the dev server for test runs (`pnpm start:test`, port 4000) in the background.                                                                                                                                                                                  |
| `/docs`               | Starts Storybook (`pnpm run docs`) in the background.                                                                                                                                                                                                                  |
| `/stop`               | Stops the background servers Claude started.                                                                                                                                                                                                                           |
| `/check`              | Runs lint, format check and spell check; reports failures only.                                                                                                                                                                                                        |
| `/test <filter>`      | Runs a single Vitest file in core.                                                                                                                                                                                                                                     |
| `/play <component>`   | Runs one component's Playwright tests in core (`pnpm play:component`).                                                                                                                                                                                                 |
| `/tokens`             | Rebuilds tokens and styles.                                                                                                                                                                                                                                            |
| `/ds-new <name>`      | Runs the playbook for a new component.                                                                                                                                                                                                                                 |
| `/ds-fix <issue>`     | Runs the playbook for a bug fix.                                                                                                                                                                                                                                       |
| `/ds-feature <issue>` | Runs the playbook for an additive change to a shipped component.                                                                                                                                                                                                       |
| `/ds-figma <name>`    | Runs the playbook for mirroring a component into Figma.                                                                                                                                                                                                                |
| `/ds-ci-fix [run]`    | Takes the current PR's latest finished CI run (or the given run), lists every failure with its fix and fixes the ones the branch caused. Visual failures are walked one component at a time in the Playwright report: approve the new screenshot or fix the component. |

Every DS playbook is a skill — the full list is in the Playbooks section of [CLAUDE.md](CLAUDE.md); shared rules in [docs/agents/ds-rules.md](docs/agents/ds-rules.md).

`/ds-ci-fix` needs the [GitHub CLI](https://cli.github.com) (`gh auth login`). In Orca the report opens in Orca's browser, elsewhere in the default browser.

### Orca Plugin: Playbook Board

A playbook run shows its progress live in the Design System panel in Orca's right sidebar, with one card per playbook step on its Active tab. The Playbooks tab starts a playbook in a new Claude session, and the Scripts tab runs common `package.json` scripts such as the dev server or Storybook. To install it, run this from the repo root:

```bash
pnpm orca:install   # installs and approves this checkout's copy; also runs on `pnpm install`
orca plugin open local.playbook-board
```

Orca keeps one `local.playbook-board` slot for all worktrees: the last install wins. When the plugin changes, or the panel disappears, run `pnpm orca:install` again. For local plugin work, use `orca plugin dev load` (see [scripts/playbook-board/README.md](scripts/playbook-board/README.md)).

## Reporting Issues

Start any contribution (bug fix or feature) by creating a GitHub issue:

1. Go to [github.com/helvetia-design/system/issues](https://github.com/helvetia-design/system/issues)
2. Click **New Issue**
3. Choose **Bug Report** or **Feature Request**
4. Provide a clear title and description
5. Add labels and assign to a milestone if applicable

Once the issue is created, add a type label (`✨ feature`, `🐛 bug`, `🔧 chore`, `♻️ refactor`, `🧪 test`, `💥 breaking change`, `⚡️ perf`, `🚀 release`, or `🛡️ lts`) and comment `/cib` on that issue to auto-generate a branch:

```
/cib
```

This creates a properly named branch (e.g., `feat/button-hover-state`) and opens a PR automatically. Without a type label the workflow runs but skips the issue.

## Fixing a Bug

1. **Create an issue** describing the bug (see [Reporting Issues](#reporting-issues))
2. **Create a branch** via the `/cib` comment on the issue
3. **Write a failing test** that reproduces the bug:
   - Add a test case in the component's test file
   - Verify it fails with the current code
4. **Fix the bug** to make the test pass
5. **Add a changeset**:

   ```bash
   pnpm changeset
   ```

   - Choose `patch` for this bug fix

6. **Finalize your PR**:
   - Ensure all checks pass: `pnpm lint && pnpm format && pnpm test`
   - Get approval from a core team member
   - Merge to `main`

## Creating a Feature

1. **Create an issue** describing the feature (see [Reporting Issues](#reporting-issues))
2. **Create a branch** via the `/cib` comment on the issue
3. **Implement the feature** following [STYLE_GUIDE.md](docs/STYLE_GUIDE.md)
4. **Add visual tests**:
   - Identify which parts of the UI your feature affects
   - Create or update visual regression tests in the component's `.visual.play.ts` file
   - These automated screenshots verify the feature looks correct
5. **Add component tests**:
   - Write tests covering all critical functionality
   - Include both positive scenarios (expected use) and negative scenarios (edge cases, error handling)
   - Use Page Objects for component interactions
   - See [ARCHITECTURE.md — Testing Strategy](docs/ARCHITECTURE.md#testing-strategy) for patterns
6. **Add a changeset**:

   ```bash
   pnpm changeset
   ```

   - Choose `minor` for new features or `major` for breaking changes

7. **Finalize your PR**:
   - Ensure all checks pass: `pnpm lint && pnpm format && pnpm test`
   - Get approval from a core team member
   - Merge to `main`

## Adding a New Component

See [ARCHITECTURE.md — New Component Checklist](docs/ARCHITECTURE.md#new-component-checklist) for the full step-by-step checklist.

Key requirements:

- Use `ds-` prefix and Shadow DOM
- Implement `ComponentInterface` and `Loggable`
- Write unit, interaction, visual, and accessibility tests
- Add Storybook documentation

## Adding Icons

Icons are stored in two packages depending on their source and usage:

### UI Icons

**Source:** [Streamline Icons](https://www.streamlinehq.com/icons/core-solid) (16×16 SVG)

**Location:** `packages/icons/src/assets`

### Brand Icons

**Source:** TBD

**Location:** `packages/brand-icons/src/assets`

### Adding a New Icon

1. Download the icon(s) from the appropriate source
2. Place the SVG file(s) in the correct `src/assets` directory
3. Optimize SVG files for web:

   ```bash
   pnpm optimize
   ```

4. Create a changeset documenting the icon addition:

   ```bash
   pnpm changeset
   ```

5. Open a PR with a descriptive title (e.g., `feat: add copy and download UI icons`)

## Code Standards

See [STYLE_GUIDE.md](docs/STYLE_GUIDE.md) for naming conventions, prop patterns, CSS variable cascade, and what to avoid.

Run these before every PR:

```bash
pnpm lint      # Check for violations
pnpm format    # Auto-fix formatting
pnpm spell     # Spell check
```

## Testing

See [ARCHITECTURE.md — Testing Strategy](docs/ARCHITECTURE.md#testing-strategy) for required test types, Page Object patterns, and test file locations.

```bash
pnpm test                         # Unit tests
pnpm play                     # Playwright UI explorer
pnpm play:component <name> ["<test>"] [--suite component|a11y|ssr]   # One component, needs `pnpm start:test`
```

## Security

Please review our [Security Policy](SECURITY.md) before reporting vulnerabilities. Do not open public issues for security bugs — use the private advisory process described there.

## Further Reading

- **[DEVELOPMENT.md](docs/DEVELOPMENT.md)** — Setup, dev servers, building, testing commands
- **[ARCHITECTURE.md](docs/ARCHITECTURE.md)** — Workspace structure, component patterns, CSS variables, testing strategy
- **[STYLE_GUIDE.md](docs/STYLE_GUIDE.md)** — Code standards and naming conventions
- **[SECURITY.md](SECURITY.md)** — Security policy and vulnerability reporting
- **[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)** — Community standards

## License

By contributing, you agree that your contributions will be licensed under the same license as this project.
