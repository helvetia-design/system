---
name: ds-recreate
description: Recreate playbook — scout an element marked on another site (often legacy Baloise), gate name and ladder rung, then write the composition recipe or hand over to ds-feature or ds-new. Use with a URL + CSS selector.
argument-hint: <url> "<selector>" [screenshot]
---

# ds-recreate

Run this playbook in the main session for: $ARGUMENTS. The scout works out what the element is;
the gate decides what it becomes; rung 1 ends here, rungs 2–4 hand over to another playbook.
The `## Steps` list is also the status board.

## Run it

1. `node scripts/fellowship-board/board.mjs start ds-recreate <kebab-slug>` — prints the steps.
   Then start the dev server once, in the background: `pnpm start:test` (port 4000). It stays
   up for the whole run and is stopped at the end; every step tests and measures against it.
2. Work the steps in order. A step whose skill you load moves on the board by itself; an
   `isolate:` dispatch too, when its `description` starts with the step label. A step with no
   skill or a gate: `board.mjs next`. A step whose `if:` does not hold:
   `board.mjs set <n> skipped "<why>"`.
3. At the `gate:` stop and wait for the human.

## Steps

1. isolate: scout — `ds-component-scout`
2. gate: decide name, rung and open questions
3. recipe — `ds-docs-guides` · if: rung 1
4. validate docs — `ds-docs-validate` · if: step 3 ran
5. route · if: rung 2, 3 or 4

## Notes

- **Step 1** leaves the session: it drives a browser across breakpoints. Dispatch
  `general-purpose` with the description `scout <slug>`, the URL, the selector, the skill name
  and the optional screenshot path. It writes `docs/plans/components/<name>-brief.md` and
  `docs/plans/scout/<name>/`, nothing else.
- **The brief replaces grilling.** It carries model, delta, variants, responsive behavior,
  measurements and a render check of its own recipe.
- **Gate 2**: run `mattpocock-skills:grilling` scoped to the brief's **Decide** list only;
  show the **Defaulted** list, don't ask it. Every NO-TOKEN row and every value a component
  can't size or style yet is decided here — token gap, rung-2 delta, or a deliberate
  workaround. One Brand\* surface detected → decide whether all four ship; the scout's contrast
  table is a measurement, not a sign-off. Append the answers as `## Gate decisions`.
- **Step 3 (rung 1, composition)**: the brief's recipe as a simple page/story — Banner with its
  Lead inside, canvas, "When to use"; no "How it is built" or "Decisions"; no utility classes.
  No code, no changeset, no Figma.
- **Step 5 — hand over** (the new `start` replaces this board):

  | Rung                                       | Playbook     | Then                                     |
  | ------------------------------------------ | ------------ | ---------------------------------------- |
  | 2 variant: enum value or class, file named | `ds-feature` | skip steps 1–4, start at 5               |
  | 2 variant: new prop, event or slot         | `ds-feature` | skip step 1 only ("brief from recreate") |
  | 3 HTML+CSS pattern (`packages/styles`)     | `ds-feature` | skip step 1 only ("brief from recreate") |
  | 4 new web component                        | `ds-new`     | skip step 1 only ("brief from recreate") |

- **A composite runs its delta first**: rung 1 + a rung-2 delta goes to `ds-feature`, and the
  recipe page is written in that playbook's stories step — one docs pass over the same sources.
- NO-TOKEN rows reach `ds-tokens-manage` at the routed playbook's tokens step; the scout never
  proposes a hardcoded value.
- Shared rules: `docs/agents/ds-rules.md`.
