---
name: ds-recreate
description: Use with a URL + CSS selector of an element on another site (often legacy Baloise). Scout it, decide name and ladder rung, then write the recipe or hand over to ds-feature or ds-new.
argument-hint: <url> "<selector>" [screenshot]
allowed-tools: Bash(cat:*)
---

# ds-recreate

Run this playbook in the main session for: $ARGUMENTS. The scout works out what the element is;
the gate decides what it becomes; rung 1 ends here, rungs 2–4 hand over to another playbook.
The `## Steps` list is also the status board.

## Run it

`node scripts/playbook-board/board.mjs start ds-recreate <kebab-slug>` prints the steps. Then
start the dev server once, in the background with `timeout: 7200000`: `pnpm start:test` (port
4000, `DS_PORT` overrides); it stays up for the whole run.

!`cat "${CLAUDE_PROJECT_DIR}/docs/agents/playbook-run.md"`

## Steps

1. isolate: scout — `ds-component-scout`
2. gate: decide name, rung and open questions
3. recipe — `ds-docs-guides` · if: rung 1
4. validate docs — `ds-docs-validate` · if: recipe ran
5. route · if: rung 2, 3 or 4

## Notes

- **scout** leaves the session: it drives a browser across breakpoints. Dispatch
  `general-purpose` with the description `scout <slug>`, the URL, the selector, the skill name
  and the optional screenshot path. It writes `docs/plans/components/<name>-brief.md` and
  `docs/plans/scout/<name>/`, nothing else.
- **The brief replaces grilling.** It carries model, delta, variants, responsive behavior,
  measurements and a render check of its own recipe.
- **Gate decide name and rung**: run `mattpocock-skills:grilling` scoped to the brief's
  **Decide** list only; show the **Defaulted** list, don't ask it. Every NO-TOKEN row and every
  value a component can't size or style yet is decided here — token gap, rung-2 delta, or a
  deliberate workaround. One Brand\* surface detected → decide whether all four ship; the
  scout's contrast table is a measurement, not a sign-off. Append the answers as
  `## Gate decisions`.
- **recipe (rung 1, composition)**: the brief's recipe as a simple page/story — Banner with its
  Lead inside, canvas, "When to use"; no "How it is built" or "Decisions"; no utility classes.
  No code, no changeset, no Figma.
- **route — hand over** (the new `start` replaces this board):

  | Rung                                       | Playbook     | Then                                         |
  | ------------------------------------------ | ------------ | -------------------------------------------- |
  | 2 variant: enum value or class, file named | `ds-feature` | `set phase:Plan skipped`, then **implement** |
  | 2 variant: new prop, event or slot         | `ds-feature` | skip **grill** only ("brief from recreate")  |
  | 3 HTML+CSS pattern (`packages/styles`)     | `ds-feature` | skip **grill** only ("brief from recreate")  |
  | 4 new web component                        | `ds-new`     | skip **grill** only ("brief from recreate")  |

- **A composite runs its delta first**: rung 1 + a rung-2 delta goes to `ds-feature`, and the
  recipe page is written in that playbook's **stories** step — one docs pass over the same
  sources.
- NO-TOKEN rows reach `ds-tokens-manage` inside the routed playbook's implement step; the scout
  never proposes a hardcoded value.
