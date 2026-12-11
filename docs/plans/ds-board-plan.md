# Design System Board

The playbook board Orca plugin (`scripts/playbook-board`) is now the Design System panel: a notebook for the worktree, live playbook status, a playbook launcher, project tools and the graphify graph. This document records what was planned and what was built. The plugin README (`scripts/playbook-board/README.md`) has the detail of each tab.

The first plan had two tabs, Playbooks (live status) and Launch. The built panel has five, and those two are now called Active and Playbooks.

## Prerequisite (done)

The `fellowship-board` → `playbook-board` and `.ds-team` → `.playbook` renames landed on `main` in #577. The plugin lives in `scripts/playbook-board`.

## How Orca launches sessions

The host API has `agent.launch({ workspaceId, agent: 'claude', prompt })`. It starts Claude in a new terminal of a workspace and sends the prompt once the agent is ready. `agent.resume({ workspaceId, agent, sessionId })` reopens a past session. `terminal.focus({ terminalId })` reveals a terminal, and `terminal.create` runs a shell command in a new one.

The API has no image attachment. The worker writes pasted screenshots to `.playbook/inbox/<timestamp>/` and the prompt lists their paths. Claude reads images from paths.

## What was built

### Manifest (`orca-plugin.json`)

- Name "Design System Board", panel title "Design System", icon `blocks`.
- The plugin id stays `playbook-board`. A new id would mean another uninstall and reinstall in Orca.
- Runs as a trusted worker (`src/worker.ts`) with the panel `src/panel.html`.
- Capabilities: `workspace:read`, `workspace:write`, `agent:launch`, `agent:read`, `terminal:send`.
- Events: `workspace.changed`, `agent.status.changed`.

### Tabs (`src/panel.html`)

| Tab | What it does | Code |
| --- | --- | --- |
| Worktree | Summary of the worktree's work (headless Claude, Haiku, on a button) and a to-do list with descriptions and screenshots. Start runs a to-do in a new Claude session. A second view lists the to-dos of every worktree of the project. | `src/worktree.ts` |
| Active | Every board of the focused workspace, redrawn on each write. Open session, Resume and Clear per board. A launch shows as "Starting" until its board file exists. The tab carries a count badge. | `src/worker.ts` |
| Playbooks | Starts a playbook in a new Claude session: pick a tile, then fill its form. | `src/actions.ts` (`ACTIONS`) |
| Tools | Runs root scripts in a new terminal and review or audit skills in a new Claude session. A running script can be shown or stopped. | `src/actions.ts` (`SCRIPTS`) |
| Graph | What the graphify graph holds, how fresh it is, what it saves and how often Claude uses it. Open graph and Update graph. | `src/graph.ts` |

The gear opens **Setup**: the installed plugin version and a checklist of what `CONTRIBUTING.md` asks of a machine, with Fix, Fix all and Update all (`src/setup.ts`).

### Playbook tiles (`ACTIONS`)

| Tile | Skill | Form fields |
| --- | --- | --- |
| New component | `ds-new` | name, notes, screenshots |
| Feature | `ds-feature` | name, issue, notes, screenshots |
| Bug fix | `ds-fix` | name, issue, notes, screenshots |
| Figma | `ds-figma` | name, notes |
| Design research | `ds-design-research` | name, notes, screenshots |
| Recreate from another site | `ds-recreate` | notes, screenshots |
| Review PR (review, rescue, fix CI) | `ds-review-pr`, `ds-rescue-pr`, `ds-ci-triage` | PR number, notes |
| Audit sweep | `ds-audit-sweep` | name, notes |

The name is free text: a component, package, foundation or URL. Component names from `packages/core/src/components` are only suggested. The first plan also listed tiles for Spec, Triage and Deprecate / Remove; they were not built.

### Tools (`SCRIPTS`)

| Group | Entries |
| --- | --- |
| Run | Dev server, Storybook, Toky |
| Review | CI visual review (`ds-ci-visual-review`), Retro (`ds-retro`, on a past run) |
| Build | Build all, Tokens, Styles |
| Audit | Accessibility audit, Token audit, Ponytail audit |
| Check | Lint, unit tests, format check and spell check in one run |

Commands are fixed in the catalog. The panel sends ids, never a command.

### Worker (`src/worker.ts`, `src/protocol.ts`)

- Boards: `board.get`, `board.clear`. A watcher on `.playbook/boards` pushes `board.changed`.
- Launch: `action.catalog`, and `action.launch`, which saves the screenshots, builds the prompt (`/<skill> <arg>`, the issue, the notes, then `Screenshots: <paths>`) and calls `agent.launch` in the focused workspace. It rejects an unknown action and a missing required field.
- Sessions: `agent.status.changed` maps a session id to its terminal. `session.focus` reveals it and `session.resume` reopens the session (the board id is the Claude session id).
- Tools: `script.list`, `script.run`, `script.focus`, `script.stop`. Running scripts are saved to `.playbook/scripts.json`.
- Setup: `setup.status`, `setup.fix`, `setup.update`.
- Graph: `graph.stats`, `graph.update`, `graph.open`.
- Worktree: `worktree.get`, `worktree.all`, `worktree.summarize`, and `todo.add`, `todo.set`, `todo.remove`, `todo.start`. A watcher on `.playbook/worktree.json` pushes `worktree.changed`.

### `board.mjs`

- Writes one board per Claude session to `.playbook/boards/<session id>.json`: `start`, `next`, `set`, `resume`, `clear`.
- `hook` (from `.claude/settings.json`) moves the board on Skill and Agent calls and logs graphify usage to `.playbook/graphify-usage.jsonl`.
- `todo add | done | list` is how Claude edits the Worktree tab's to-dos.

### Tests and docs

- `src/worker.test.ts` (run with `orca plugin test ./scripts/playbook-board`) and `board.test.mjs` (`node --test`, part of `pnpm test:scripts`).
- The plugin README and the board mentions in `CLAUDE.md` are updated.
- `.playbook` is gitignored, so boards, the inbox, the usage log and the to-dos stay local.
- Reinstall the plugin in Orca after a change: `orca plugin install ./scripts/playbook-board`.

## Open points, as settled

- **Target workspace**: the focused worktree. A to-do can also go to, and start in, another worktree of the same project. A new worktree per run was not built.
- **Resume**: built. The board file is named after the Claude session id, so `session.resume` needs nothing more.
- **Image paste**: built. The launch form and the to-do form take drop, paste or a file picker.
- **Still not verified by a test**: that a launched session picks up the repo's Claude settings and hooks. The Active tab depends on it, since the hook writes the board.

## Follow-up: token and performance pass (0.2.1)

A review of the built plugin for token use and performance. All of it is done, in plugin version 0.2.1.

### Token use

- **Worktree summary** (`src/worktree.ts`, `askClaude`): the headless `claude -p --model haiku` call now runs with `--tools "" --strict-mcp-config --setting-sources "" --no-session-persistence` and a short `--system-prompt`. Measured overhead per call fell from about 52k input tokens to about 1.4k. `--bare` is not used: it reads only `ANTHROPIC_API_KEY`, so subscription logins would fail.
- **To-do Start** (`src/worker.ts`, `todo.start`): always launches a new Claude session. It used to type the to-do into an idle session, which carried that session's whole context into every turn.
- **Graphify nudge** (`board.mjs`, `nudgeOf`): fires once per session, on the second name search with no graph lookup yet. It used to repeat on every later search.
- **Setup fix for a missing graph** (`src/setup.ts`): runs `graphify update .` in the Setup terminal instead of launching `/graphify` in a Claude session. No model call. The graph it builds covers code only; `/graphify` in a Claude session adds docs.

### Performance

- **Screenshot previews** (`worktree.get`, `worktree.all`): the panel sends the paths it already holds (`have`) and the worker skips them. Each image crosses once, not on every 30 s poll.
- **Shell calls** (`src/setup.ts`, `sh`): a `git …` command runs without the login shell. A login zsh costs about 0.7 s of CPU per call; the seven git calls of one summary now take under 0.1 s together. Other commands keep the login shell for the person's PATH.
- **Hidden panel** (`src/panel.html`): the 30 s poll does nothing while the panel is hidden and refreshes when it is shown again.
- **Boards watcher** (`src/worker.ts`): file events are debounced by 50 ms, so one board save causes one push.
- **Usage log** (`board.mjs` hook): `.playbook/graphify-usage.jsonl` drops its older half when it passes 2 MB. The Graph tab's all-time totals then cover only what is kept.

### Left as is

- `graphify hook-guard` (repo hooks in `.claude/settings.json`, not the plugin) adds a hint of roughly 150–300 tokens to every Bash, Grep, Read and Glob call.
- The `terminal:send` capability stays in the manifest, though `todo.start` no longer sends text to a terminal. Removing it may need a new approval in Orca, and it is not confirmed that `terminal.create` works without it.
- A git that is only on the login-shell PATH is not found by the non-login git calls; the summary then has no git facts.
