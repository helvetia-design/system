# 44. The DS team runs playbooks, not role agents

Package: repository (`.claude/`, `docs/agents/`, `scripts/fellowship-board`)

Kind: process

Date: 2026-12-09

## Status

Accepted

## Context

The DS team was nine role agents (architect, component-engineer, test-engineer, a11y-expert,
token-engineer, documentation-engineer, ux-designer, issue-manager, magpie) with disjoint file
ownership. The main session was an orchestrator: it dispatched one agent per workflow step
(Workflows A–L in `docs/agents/workflows/`) and owned no files.

The status boards showed the cost. Every dispatch ended at 35–60k context, even for a PR body or
a changeset, because each agent cold-started and re-read the brief, plan and component the
previous one had just read. The planner re-read what the grilling session already knew. About
60 lines of `ds-team.md` existed only to manage dispatch cost, and role names were hardcoded
into 29 skills. Anthropic's guidance (Oct 2026) is that one agent with skills often beats a
subagent design on quality, cost and latency, and that a subagent earns its place only for
context bloat, parallel fresh contexts or conflicting instructions.

## Decision

- **A playbook is a skill.** One per request type: `ds-new`, `ds-fix`, `ds-feature`, `ds-figma`,
  `ds-deprecate`, `ds-remove`, `ds-recreate`, `ds-spec`, `ds-triage`, `ds-review-pr`, `ds-rescue-pr`, `ds-ci-triage`,
  `ds-audit-sweep`. The skill folder is the slash command. Its `## Steps` list names `ds-*` skills
  in order and is the single source for both the model and the status board. `AGENTS.md` keeps
  only the routing table.
- **The main session executes.** Every step runs in the session, loading its skill. Domain
  knowledge stays in the `ds-*` skills; what the agent files held beyond their skill tables moved
  to `docs/agents/ds-rules.md` (shared rules, which skill writes which files, principles by
  domain), worded by skill, not by owner.
- **A step leaves the session only when the playbook marks it.**
  - `review:` → `.claude/agents/reviewer.md`, the one remaining agent: read-only, zero context
    (paths and one skill, never a summary of what was built or why), findings to a file. With
    one writer, these steps are the only independent check, so a playbook never makes them
    optional for an API, color or interaction change. New skill `ds-component-plan-review` reviews a plan
    before its gate in three passes (comprehension, antagonistic, readiness), after EGM's
    isolated-review protocol.
  - `isolate:` → `general-purpose` with a named skill, for measured context bloat only: the
    Figma builds and the browser scout. A main step that keeps ending above ~100k context earns
    `isolate:` from board data, not upfront.
- **Gates are resume points.** State is on disk (brief, plans, findings, board), so the human may
  `/clear` at any gate; `board.mjs resume <component>` moves the board to the new session and
  prints the files to read.
- **The board follows steps, not agents.** `scripts/fellowship-board` parses `## Steps`; a
  `Skill` hook starts a main step, an `Agent` dispatch whose description starts with the step
  label starts a review/isolate item, `SubagentStop` finishes it. Cards show the context size
  each step ended at. Plugin 0.2.0.
- **Hard rules live in the harness.** `permissions.deny` blocks `git commit`, `git push` and
  `pnpm play:update`.
- Dropped: the orchestrator budget, model routing per agent, the kickoff banner, the Fellowship
  display names, the markdown status board, and the parallel test ∥ a11y ∥ docs build-out.

## Consequences

- Fewer cold starts: tests, a11y tests and docs reuse the context the build step already holds.
  The cost moves to the main session's context instead — on `ds-new` it will not fit one session
  (implement alone ended at 264k), so gates double as `/clear` points.
- Mechanical steps run on the session model; per-agent model routing is gone. The reviewer
  inherits the session model.
- The build-out steps run in sequence, so a `ds-new` run is slower in wall time than the parallel
  fan-out was.
- Self-review risk: one writer means the `review:` steps and `mattpocock-skills:code-review` are
  the only second look.
- The playbooks were written from the workflows without a replay against past runs. The first
  real runs are the measurement; `/ds-retro <step>` retros one board step against its context
  size and time.
- Reverting means restoring the nine agent files, `docs/agents/workflows/` and `ds-team.md` from
  git history; the `ds-*` skills lost only their agent wording.
