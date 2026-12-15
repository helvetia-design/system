---
name: ds-figma
description: Use to push a shipped ds-* component into the Figma library, to close a ds-figma-check issue, or to resume a paused Figma run. Plan, tokens and variables, gated default variant, isolated build, guidelines.
argument-hint: <ds-component>
allowed-tools: Bash(cat:*)
---

# ds-figma

Run this playbook in the main session for: $ARGUMENTS. Figma mirrors code; it never leads.
Each step loads its skill; the skill holds the how. The `## Steps` list is also the status board.

## Run it

**Paused before?** If `docs/plans/components/<name>-brief.md` has a `## Paused` block, see Notes
→ Resume. Otherwise `node scripts/playbook-board/board.mjs start ds-figma ds-<name>`. Then start
the dev server once, in the background with `timeout: 7200000`: `pnpm start:test` (port 4000, `DS_PORT` overrides);
it stays up for the whole run. `isolate:` → dispatch `general-purpose` with the skills to run in
order, `<name>.figma.md` and `docs/plans/components/<name>-figma-plan.md` — never the plan's
decisions restated. Figma runs pass 100k context; that is why they leave the session.

!`cat "${CLAUDE_PROJECT_DIR}/docs/agents/playbook-run.md"`

## Steps

1. plan — `ds-figma-plan`
2. gate: hand off code findings · if: the plan lists code findings
3. tokens — `ds-tokens-manage` · if: a styled value has no token
4. figma variables — `ds-figma-tokens-sync` · if: a token has no Figma variable
5. gate: approve variant grouping, count and open questions
6. isolate: figma default — `ds-figma-map`
7. gate: approve the default variant
8. isolate: figma build — `ds-figma-build`
9. isolate: figma review — `ds-figma-review`
10. isolate: figma docs — `ds-figma-docs`
11. guidelines and stories — `ds-docs-stories`
12. gate: approve the Figma sections

## Notes

- **plan needs no Figma access**: variable ids are already in `Base.tokens.json`.
- **Gate hand off code findings — pause.** Figma built on a known defect builds it twice. Batch
  every code finding (`file:line`, defect, recommendation; proposed `@part` text verbatim; missing
  `visual.html` cases) and
  ask the human: **local** → `docs/plans/components/<name>-findings.md`, or **GitHub** →
  `ds-github-issue`, posted on OK. Append `## Paused` to the brief (`blocked by:`, plan path,
  resume at the grouping gate) and mark the gate
  `board.mjs set "hand off code findings" blocked "paused: fix findings first"` — never `next`,
  so no later step shows as working — and end the run with two fenced blocks to paste into new
  sessions, fix first: `/ds-fix docs/plans/components/<name>-findings.md` (or `/ds-fix #N`),
  then `/ds-figma ds-<name>`.
- **Resume**: confirm the fix landed (findings resolved in the diff, or the issue closed),
  delete `## Paused`, then `board.mjs resume ds-<name>` — or `start` and `set plan done` if the
  board expired — `set "hand off code findings" done`, and continue at **tokens** (`next`). The
  fix session updated the plan rows it changed; re-run **plan** only if a variant axis changed
  or the fix reports a row it could not update.
- **tokens is a hard stop**: Figma never gets a hardcoded value. After **figma variables** the
  human publishes the library before **figma default**.
- **Gate approve variant grouping**: one round-trip for grouping, count (≤ 500 per set) and
  every open question in the plan (numeric props, responsive values in Measurements).
- **figma default** runs `ds-figma-map`, then `ds-figma-build` for the **default variant only**.
  A wrong binding replicated over 200 variants is 200 fixes.
- **figma build**, **figma review** and **figma docs** are three dispatches, one after the other:
  the full set (fan-out), the check against code, then copy me, anatomy and measurements, each
  with its checkpoint line in `<name>.figma.md`. Review still failing after 3 repairs → hard
  stop, report. A code-side defect is a finding, never a Figma workaround. Dispatch them in the
  background and run **guidelines and stories** meanwhile — it never touches Figma.
- **The gates after an isolate step** show the hand-back's `## Open questions` with the defaults
  the subagent took. After the last gate, set the component's Figma cell in
  `docs/component-status.md` as the hand-back names it. An open `Figma component` issue of the
  component (`ds-new`'s or a `ds-figma-check` one, first run or update run): draft the closing
  comment with `ds-github-reply`, post it with `gh issue close <N>` on the human's OK.
- **guidelines and stories**: write the guidance and place it in the same pass. Part
  descriptions come from the `@part` JSDoc; Figma's legend and `ComponentParts` both copy it.
- **Figma MCP not authorized** → stop and say so; never skip silently.
- **Update run** — the component is already in Figma and its code moved on, usually a
  `ds-figma-check` issue: the same steps on the existing set, each narrowed to the gaps. What
  every step does then, and the dispatch words: [REFERENCE.md](REFERENCE.md) → Update run.
