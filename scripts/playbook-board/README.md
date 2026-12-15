# Design System Board

Playbook status board and launcher as an Orca sidebar panel: the playbook's steps as a flow, one card
per step (▶ main session, 🔍 isolated reviewer, 📦 isolated build, ⛔ human gate) that turns
green when done.

- `board.mjs` writes one board per Claude session to `<repo>/.playbook/boards/<session id>.json`
  (gitignored), so parallel sessions never clash. The CLI takes the id from
  `CLAUDE_CODE_SESSION_ID`, the hook from its input's `session_id`. `start` drops boards
  untouched for 24 h. Steps come from the playbook skill's `## Steps` list
  (`.claude/skills/<playbook>/SKILL.md`; grammar in `docs/agents/ds-rules.md` → Playbooks).
  - `start <playbook> <component>`: new board, prints the steps, e.g. `start fix ds-progress-bar`.
  - `next [info]`: finishes the working main step or waiting gate (stamping the session's context
    size), starts the next step.
  - `set <step>[.<item>]|<from>-<to>|<label> <todo|working|waiting|human|done|blocked|skipped> [info]`:
    skips and blocks, e.g. `set 3 skipped "no token needed"`, `set 1-4 skipped "plan exists"`.
  - `resume <component>`: moves the component's board to this session (after `/clear` at a gate
    or a context checkpoint) and prints the steps, the handoff files to read (brief, plans,
    findings, `<component>-review-*.md`) and the playbook to go on with.
  - Context checkpoint: when `start` or `next` finds the session above 150k (`CLEAR_AT`), or
    above 100k at the first step of a new `### Phase` (`CLEAR_AT_PHASE`), it prints
    `context …k at a checkpoint`, leaves the next step unstarted and lets the `Stop` hook end the
    turn, so the human can `/clear` and `/<playbook> resume <component>`.
  - `clear`.
  - `hook`, from `.claude/settings.json`: a `Skill` call starts the open main step with that
    skill and finishes the working one, stamping the main session's context size; an `Agent`
    dispatch whose description starts with a `review:` / `isolate:` label starts that item;
    `SubagentStop` finishes it (matched via the transcript's `.meta.json`) with the subagent's
    context size. A step `next` started gets its clock reset when its skill loads. `Stop` blocks the
    end of a turn while the next open step is not a gate, so a run goes on without "continue"; it
    lets the turn end at a gate, a `human`/`blocked` item, running reviewers, the end of the
    playbook, or a second stop with no progress since the last block.
- The Orca plugin (`orca-plugin.json`, `src/`) has five tabs.
  - **Worktree** (the first tab) is the focused worktree's notebook, kept in
    `.playbook/worktree.json` (gitignored). **Refresh** writes a short summary of the work so far:
    the worker collects the commits, changed files and diff against `main` (uncommitted work
    included) and asks headless Claude (`claude -p --model haiku`) for a goal line and up to five
    bullets. It runs only on the button, and the tab says how many commits landed since. Below
    it sits the to-do list, one card per to-do: add, tick off, remove. A to-do can carry a
    description and screenshots (drop, paste or choose); the screenshots are saved to
    `.playbook/inbox/<timestamp>/`. **Start** opens a new Claude session of the worktree with the to-do, its description
    and screenshot paths, so no earlier session's context rides along.
    Summary and to-dos follow focus: switching to another worktree shows that worktree's
    (or nothing, when it has none). **All worktrees** lists the to-dos of every worktree of the
    project, grouped per worktree; there a new to-do can go to any of them, and **Start** runs a
    to-do in its own worktree. **Issue** starts a new Claude session that files the to-do as a
    GitHub issue (`ds-github-issue`) and ticks it off. **This worktree** narrows the list back.
    Claude adds and finishes to-dos with `board.mjs todo add "<short title>" --notes "<details>"
--kind <kind> --prio <high|normal|low>`, `todo done <id>` and `todo list`; the tab redraws on
    each change. A card shows its number, a priority and a category chip, the title and the
    notes below it; open to-dos sort high priority first. The form picks both under the title. Code: `src/worktree.ts`.
  - **Active** reads every board of the focused workspace and redraws on every write. With
    more than one, a switcher lists them with their most urgent status (🙋 needs you first).
    **Clear** in a board's header deletes its file. **Open session ↗** reveals the run's
    terminal; **Resume** restarts its Claude session (the board id is the session id) when no
    terminal runs it. A launch shows as "Starting" until its board file exists.
  - **Playbooks** starts a playbook in a new Claude session of the focused workspace: pick a
    tile (`src/actions.ts`), then a free-text subject (a component, package or foundation; component
    names from `packages/core/src/components` are only suggested), issue or PR, notes and
    screenshots (drop, paste or choose). The worker saves the screenshots to
    `.playbook/inbox/<timestamp>/` (gitignored) and sends `/<skill> <component>`, the issue,
    notes and the screenshot paths as the prompt.
  - **Tools** lists what you run around a playbook, in six groups (Run, Review, GitHub, Build, Audit, Check;
    the list is `SCRIPTS` in `src/actions.ts`). A shell entry (dev server, Storybook, Toky, the
    builds, and Check: lint, unit tests, format check and spell check in one run) starts its
    fixed command in a new terminal of the focused workspace. Dev server, Storybook and Toky run through
    `serve.mjs`: it keeps the system browser shut (`BROWSER=none`, `DS_SILENT=true`) and opens the
    server's URL in an Orca browser tab of the worktree, split to the right (`orca tab create --split right`), once the server prints it. A skill entry (Fix CI, the
    Ponytail audit, Material gap) starts `/<skill> <input>` in a new Claude
    session. A GitHub entry (Snapshot, Preview, Update screenshots) posts its workflow's PR comment
    on the current branch's PR with `gh pr comment`, after a second click; Update screenshots
    takes component names, checked against a whitelist. A running entry can be shown or stopped,
    which closes its terminal. Each workspace's running entries are saved to
    `.playbook/scripts.json` (gitignored), so they survive a plugin restart; an entry whose
    terminal is gone drops out.
  - **Graph** shows people new to graphify what the graph is and whether it pays off. The top
    card explains the graph in one line, with its size, when it was built and how many commits
    behind it is. **Open graph** opens `graphify-out/graph.html`, the interactive map, in an Orca
    browser tab of the worktree (through `orca tab create`, since plugins have no browser API).
    **Update graph** runs `pnpm graph` in a terminal. **What it saves** compares each
    graphify answer with the repo files it names: tokens in the answer against tokens if Claude
    read those files whole (capped at 100k characters each). It is an upper bound, since Claude may
    read less. **How often Claude uses it** shows graphify lookups against the code searches the
    graph could have answered, how many sessions started with graphify, and the last 7 days. A grep
    on another command's output, on one named file, or on docs, data or generated paths is not
    counted, nor is `graphify update`. On the second search for a name (`readGraph`,
    `ds-button`) in a session with no lookup yet, the hook tells Claude, once per session, the exact
    `graphify def`/`callers` command (on top of graphify's own `hook-guard` hint). **Files the repo depends on most** ranks files by how many
    other files they link to (generated `.d.ts`/JSON excluded); **Files Claude looked up most**
    counts the files graphify answers named. **How the graph works** explains it in a few lines.
    The numbers come from `.playbook/graphify-usage.jsonl` (gitignored, per workspace), which
    `board.mjs hook` appends to (registered in `.claude/settings.json`): raw searches and reads
    before the call, graphify answers after it. Lines logged before this classifier (no `v: 2`) are skipped. Past 2 MB the log drops its older half, so the totals cover what is kept. Code:
    `src/graph.ts`.
- The gear at the top right opens **Setup**: the installed plugin version and a checklist of what
  [CONTRIBUTING.md](../../CONTRIBUTING.md#claude-code-setup) asks for (Node 24, pnpm 11,
  dependencies, Claude Code, the required Claude Code plugins, the graphify CLI and graph, and
  whether the installed panel matches the repo: its version, and its content hash from
  `orca plugin inspect`, so an edit without a version bump shows too). The gear shows a dot while
  something is missing. **Fix** runs that item's install command in a new terminal (the graph is built
  with `pnpm graph`, code only, no model call); **Fix all** runs every missing one. **Update all** updates the Claude Code
  plugins (each in the scope it is installed in; synced claude.ai skills update themselves),
  graphify and dependencies, then reinstalls the panel. The checks and commands are in
  `src/setup.ts`.
- The plugin needs the `workspace:read`, `workspace:write`, `agent:launch`, `agent:read` and
  `terminal:send` capabilities. Reinstall it after a manifest change.

```bash
orca plugin dev load ./scripts/playbook-board --approve <fingerprint>  # Orca prints it
orca plugin test ./scripts/playbook-board
```
