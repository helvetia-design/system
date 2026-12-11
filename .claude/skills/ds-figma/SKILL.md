---
name: ds-figma
description: Figma playbook — mirror a shipped ds-* component into the Figma library: plan, tokens and variables, gated default variant, isolated build of the full set and doc frame, guidelines. Use to push a component into Figma, or to resume a paused Figma run.
argument-hint: <ds-component>
---

# ds-figma

Run this playbook in the main session for: $ARGUMENTS. Figma mirrors code; it never leads.
Each step loads its skill; the skill holds the how. The `## Steps` list is also the status board.

## Run it

1. **Resume?** If `docs/plans/components/<name>-brief.md` has a `## Paused` block, see Notes →
   Resume. Otherwise `node scripts/playbook-board/board.mjs start ds-figma ds-<name>`.
   Then start the dev server once, in the background: `pnpm start:test` (port 4000). It stays
   up for the whole run and is stopped at the end; every step tests and measures against it.
2. Work the steps in order. A step whose skill you load moves on the board by itself; an
   `isolate:` dispatch too, when its `description` starts with the step label. A step with no
   skill or a gate: `board.mjs next`. A step whose `if:` does not hold:
   `board.mjs set <n> skipped "<why>"`.
3. `isolate:` → dispatch `general-purpose` with the skills to run in order, `<name>.figma.md`
   and `docs/plans/components/<name>-figma-plan.md` — never the plan's decisions restated.
   Figma runs pass 100k context; that is why they leave the session.
4. At a `gate:` stop and wait for the human.

## Steps

1. plan — `ds-figma-plan`
2. gate: hand off code findings · if: the plan lists code findings
3. tokens — `ds-tokens-manage` · if: a styled value has no token
4. figma variables — `ds-figma-tokens-sync` · if: a token has no Figma variable
5. gate: approve variant grouping, count and open questions
6. isolate: figma default — `ds-figma-map`
7. gate: approve the default variant
8. isolate: figma build — `ds-figma-build`
9. guidelines and stories — `ds-docs-stories`
10. gate: approve the Figma sections

## Notes

- **Step 1 needs no Figma access**: variable ids are already in `Base.tokens.json`.
- **Gate 2 — pause.** Figma built on a known defect builds it twice. Batch every code finding
  (`file:line`, defect, recommendation; proposed `@part` text verbatim) and ask the human:
  **local** → `docs/plans/components/<name>-findings.md`, or **GitHub** → `ds-github-issue`,
  posted on OK. Append `## Paused` to the brief (`blocked by:`, plan path, resume at step 5) and
  mark the gate `board.mjs set 2 blocked "paused: fix findings first"` — never `next`, so no later
  step shows as working — and end the run with two fenced blocks to paste into new sessions, fix first:
  `/ds-fix docs/plans/components/<name>-findings.md` (or `/ds-fix #N`), then `/ds-figma ds-<name>`.
- **Resume**: confirm the fix landed (findings resolved in the diff, or the issue closed),
  delete `## Paused`, then `board.mjs resume ds-<name>` — or `start` and `set 1` / `set 2`
  `done` if the board expired — `board.mjs set 2 done`, and continue at step 3 (`next`). The fix session updated the plan rows it
  changed; re-run step 1 only if a variant axis changed or the fix reports a row it could not
  update.
- **Step 3 is a hard stop**: Figma never gets a hardcoded value. After step 4 the human
  publishes the library before step 6.
- **Gate 5**: one round-trip for grouping, count (≤ 500 per set) and every open question in
  the plan (numeric props, responsive values in Measurements).
- **Step 6** runs `ds-figma-map`, then `ds-figma-build` for the **default variant
  only**. A wrong binding replicated over 200 variants is 200 fixes.
- **Step 8** runs `ds-figma-build` (fan-out) → `ds-figma-review` → `ds-figma-docs` (copy me,
  anatomy, measurements), each section with its checkpoint line in
  `<name>.figma.md`. Review still failing after 3 repairs → hard stop, report. A code-side
  defect is a finding, never a Figma workaround. Dispatch it in the background and run step
  9 meanwhile — it never touches Figma.
- **Step 9**: write the guidance and place it in the same pass. Part descriptions come
  from the `@part` JSDoc; Figma's legend and `ComponentParts` both copy it.
- **Figma MCP not authorized** → stop and say so; never skip silently.
- Shared rules: `docs/agents/ds-rules.md`.
