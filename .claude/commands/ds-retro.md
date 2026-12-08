---
description: Retro of one DS-team workflow phase — speed and token usage
argument-hint: <step>[.<item>] from the Fellowship board, e.g. 4 or 6.2
---

Run a retrospective on phase $ARGUMENTS of this session's DS-team workflow. Report only: change no file.

1. Read Matt Pocock's retro skill and follow its steps, categories and reference:
   `ls -d ~/.claude/plugins/cache/*/mattpocock-skills/*/skills/engineering/retro/SKILL.md | sort -V | tail -1`.
   If none is installed, use its categories as you know them: navigation, automated checks, coding
   standards, AGENTS.md, tool economy, no-ops, information access.
2. Scope it to that one phase, not the whole session. Find it on the board
   `.ds-team/boards/$CLAUDE_CODE_SESSION_ID.json` (step and item numbers as in `board.mjs set`): its agent, action,
   `startedAt` → `at` (time) and `tokens`. An item with a `group` was one dispatch over several steps:
   its time and tokens are in `groups.<group>` (once for all its `refs`), so retro the whole group.
3. Primary sources: the dispatch prompt you gave that agent, its result, and its transcript under
   `~/.claude/projects/<project>/$CLAUDE_CODE_SESSION_ID/subagents/` (match `agentType` and `description`,
   which is the card's info, in the `.meta.json` files). For a 👑 or ⛔ step, your own turns in this chat.
4. Challenge the phase: was it needed at all, was the prompt too vague or too long, which reads, searches
   and commands were redundant or repeated, what context was missing so the agent had to explore, what
   could run in parallel or merge with a neighbor step.
5. Answer with candidates ordered by impact on time and tokens. Each names the file to change (the
   workflow file in `docs/agents/workflows/`, `docs/agents/ds-team.md`, the agent in `.claude/agents/`,
   a `ds-*` skill, or a check/script) and the concrete edit. End with the phase's time and tokens.
