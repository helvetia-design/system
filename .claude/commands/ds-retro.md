---
description: Retro of one playbook step — speed and token usage
argument-hint: <step>[.<item>] from the Playbook board, e.g. 4 or 11.2
---

Run a retrospective on step $ARGUMENTS of a playbook run. Report only: change no
file but the report.

Run it in a fresh session (`/clear` first, or a new one): the retro reads the run from disk, not
from memory, and must not carry the run's context. The board then belongs to the old session:
find it by component in `.playbook/boards/*.json` and use its file name wherever `$CLAUDE_CODE_SESSION_ID` appears below.

1. Read Matt Pocock's retro skill and follow its steps, categories and reference:
   `ls -d ~/.claude/plugins/cache/*/mattpocock-skills/*/skills/engineering/retro/SKILL.md | sort -V | tail -1`.
   If none is installed, use its categories as you know them: navigation, automated checks, coding
   standards, CLAUDE.md, tool economy, no-ops, information access.
2. Scope it to that one step, not the whole session. Find it on the board
   `.playbook/boards/$CLAUDE_CODE_SESSION_ID.json` (step and item numbers as in `board.mjs set`): its
   `kind`, `label`, `skill` (legacy boards: `agent`, `action`), `startedAt` → `at` (time) and `tokens`
   (context size when it finished).
3. Primary sources, by kind:
   - `main` or `gate`: your own turns in this chat between the step's `startedAt` and `at`.
   - `review` or `isolate`: the dispatch prompt you gave, its result, and its transcript under
     `~/.claude/projects/<project>/$CLAUDE_CODE_SESSION_ID/subagents/` (match `description`, which is
     the card's info, in the `.meta.json` files).
4. Challenge the step: was it needed at all, was its skill or dispatch prompt too vague or too long,
   which reads, searches and commands were redundant or repeated, what context was missing so it had
   to explore, did a `main` step bloat the session enough to deserve `isolate:` (~100k+).
5. Answer with candidates ordered by impact on time and tokens. Each names the file to change (the
   playbook skill in `.claude/skills/<playbook>/`, a `ds-*` skill, `.claude/agents/reviewer.md`, or a
   check/script) and the concrete edit. End with the step's time and tokens.
6. Write the answer to `docs/plans/retro-<playbook>-<component>.md` as well, so the human can
   `/clear` and have a fresh session implement it from the file.
