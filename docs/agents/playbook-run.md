**How every playbook runs** (shared by all playbooks; edit here, not in a playbook):

- **Resume**: invoked as `/<playbook> resume <component>` (after a `/clear`) → `board.mjs resume
<component>` instead of `start`, read the files it prints in that order and go on from the first
  open step.
- **Work the steps in order.** A step whose skill you load moves on the board by itself; a
  `review:` / `isolate:` dispatch too, when its `description` starts with the step label. A step
  with no skill, or a gate: `board.mjs next`. A step whose `if:` does not hold:
  `board.mjs set <label> skipped "<why>"` (a number or a range works too: `set 1-4 …`).
- **`review:`** → dispatch the `reviewer` agent with the component, the paths, the skill and the
  findings file — nothing about what you did or why. Parallel items go out in one message.
  Verify each finding before acting on it.
- **`isolate:`** → dispatch `general-purpose` with `model: "sonnet"`: the session default for
  subagents is the smallest model, too small for a Figma build or a scout. Its hand-back may end
  with `## Open questions` (a subagent cannot ask the human): show them at the next gate.
- **Preflight**: `start` refuses a checkout without `node_modules` and prints a `preflight:` line
  when the dev-server port is taken. Do what the line says before the first step.
- **Do not end the turn between steps**: one status line, then the next step. The board's `Stop`
  hook blocks the end of a turn until a gate. To ask the human mid-step:
  `board.mjs set <label> human "<question>"`, then stop; after the answer, `set <label> working`.
- **At a `gate:` stop and wait for the human.** Every gate is a resume point: the state is on
  disk, so the human may `/clear`.
- **Commit after the approval.** Once the human approves a gate, commit what this run changed
  since the last commit with the `git-commit` skill: only this run's files, one logical change
  per commit, the message a plain sentence like `git log` shows (no `feat:` / `fix:` prefix).
  Nothing changed → no commit. Never before the approval, never a push.
- **Figma is a run of its own.** A code playbook never plans, builds or files an issue for
  Figma. When the last gate of a run that changed a component's code is approved, look once and
  end the report with the result:
  - no `<name>.figma.md` in the family → "not in Figma yet";
  - else `node .claude/skills/ds-figma-build/scripts/check-mapping-coverage.mjs <name> --drift`
    → the failing rows, plus what the script cannot see and the diff changed (a slot, a
    Component token, a deprecated or removed enum value or `@part`). Nothing → say nothing.

  With a result, add a fenced `/ds-figma ds-<name>` to paste into a new session once the PR is merged: it
  builds the component, or asks per change whether it goes into Figma and adds those.

- **Context checkpoint**: when `start` or `next` prints `context …k at a checkpoint`, end the
  turn and tell the human `/clear`, then `/<playbook> resume <component>`.
- Notes name steps by label (**repair**, gate **approve drafts**), never by number.
- **Earlier retros**: a `docs/plans/retro-<playbook>-*.md` whose candidates are not in this
  playbook yet → name them to the human in one line at kickoff.
- Rules every run holds to: `docs/agents/ds-rules.md` → Every run. Load it with
  `graphify section "Every run"`, not the whole file; another section (Which skill writes what,
  Tests, Principles by domain, Handoff files) the same way, only when a step needs it.
