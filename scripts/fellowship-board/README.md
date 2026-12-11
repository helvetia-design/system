# Fellowship board

Live DS-team status board as an Orca sidebar panel: the playbook's steps as a flow, one card
per step (▶ main session, 🔍 isolated reviewer, 📦 isolated build, ⛔ human gate) that turns
green when done.

- `board.mjs` writes one board per Claude session to `<repo>/.ds-team/boards/<session id>.json`
  (gitignored), so parallel sessions never clash. The CLI takes the id from
  `CLAUDE_CODE_SESSION_ID`, the hook from its input's `session_id`. `start` drops boards
  untouched for 24 h. Steps come from the playbook skill's `## Steps` list
  (`.claude/skills/<playbook>/SKILL.md`; grammar in `docs/agents/ds-rules.md` → Playbooks).
  - `start <playbook> <component>`: new board, prints the steps, e.g. `start fix ds-progress-bar`.
  - `next [info]`: finishes the working main step or waiting gate, starts the next step.
  - `set <step>[.<item>] <todo|working|waiting|human|done|blocked|skipped> [info]`: skips and
    blocks, e.g. `set 3 skipped "no token needed"`.
  - `resume <component>`: moves the component's board to this session (after `/clear` at a gate)
    and prints the steps plus the handoff files to read.
  - `clear`.
  - `hook`, from `.claude/settings.json`: a `Skill` call starts the open main step with that
    skill and finishes the working one, stamping the main session's context size; an `Agent`
    dispatch whose description starts with a `review:` / `isolate:` label starts that item;
    `SubagentStop` finishes it (matched via the transcript's `.meta.json`) with the subagent's
    context size.
- The Orca plugin (`orca-plugin.json`, `src/`) reads every board of the focused workspace and
  redraws on every write. With more than one, a switcher lists them with their most urgent
  status (🙋 needs you first). **Clear** in a board's header deletes its file.

```bash
orca plugin dev load ./scripts/fellowship-board --approve <fingerprint>  # Orca prints it
orca plugin test ./scripts/fellowship-board
```
