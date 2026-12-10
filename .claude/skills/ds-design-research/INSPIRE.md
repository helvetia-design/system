# A component from somewhere else

The subject is a component we do not have, seen on another website or in another library:
"the stepper on porsche.com", "Carbon's inline notification", a URL plus a CSS selector. The
goal is to decide how it becomes ours — an existing `ds-*` component, an extension of one, a
CSS pattern, or a new component — drawn with our tokens and the brand DNA, never copied. The
eight steps of `SKILL.md` stay; this file says what each does differently.

Input: a URL (+ selector from DevTools → Copy selector or an Orca annotation), or a library and
component name from the step 2 table. Slug: what the thing _is_ (`stepper`), not where it was
seen.

## 1. Today

- Measure the source instead of our component:

  ```bash
  node .claude/skills/ds-component-scout/scripts/scout.mjs <url> "<selector>" --name <slug>
  ```

  It writes `docs/plans/scout/<slug>/scout.json` and one screenshot per width; read its
  printed summary and `summary.*` only (the file is hundreds of KB). A library's live example
  is captured as [`CAPTURE.md`](CAPTURE.md) step 2 says. Record anatomy, states, behaviour
  (keyboard, screen reader, touch), and what the source does at 320px.

- **Find what we already have.** `ls packages/core/src/components/*/` and the Storybook
  overview pages (`apps/storybook/src/components/**/1-Overview.mdx`): every `ds-*` component
  whose purpose overlaps, plus the `packages/styles` patterns. For each candidate read its
  real API (`grep -n "@Prop\|@Event\|@slot" <name>.tsx`) and write the **gap**: what the
  source does that the candidate cannot. This replaces the reading of "our component".
- Our side is the brand: read the foundation pages and the DNA as `SKILL.md` step 1 says, and
  score the **source** against the DNA (trait · follows / breaks / does not apply · evidence).
  What it breaks is what our version must change; what it follows may be kept.
- Real pages: the two or three of our pages where the component would live, captured as usual.
  They are the backgrounds for every option.
- Pain points are the gaps between the source and our four lenses: its a11y failures (measure
  them), its complexity, the DNA traits it breaks, its 320px behaviour. Plus the gap of every
  candidate `ds-*` component, tagged `gap`.

## 2. Research

As `SKILL.md`: how the other libraries do the same thing. The source library is one of them.

## 3. Options — the ladder

The three options are **rungs**, from the ladder in `ds-component-scout` step 3, lowest first:

1. **Composition** of existing `ds-*` components and `packages/styles` layout classes
2. **Variant**: a prop, value or slot on one existing `ds-*` component
3. **HTML+CSS pattern** in `packages/styles`, no behaviour
4. **New `ds-*` component**

Take the three lowest rungs that genuinely work; skip a rung only when the gap proves it
cannot carry the behaviour or state ("it looks custom" does not). Each option is drawn from
our tokens: start from the source's measurements, snap each to the nearest token
(`scout.json` `snap` already did; `scripts/tokens.py` for the rest), then apply the DNA
traits the source broke (D5 type, D6 radii and borders, D11 one action, D13 motion …). Each
option scores every DNA trait and every pain point, and says what it takes: nothing · a
variant on `<component>` · a pattern · a new component, with its proposed name (2–3,
`ds-<noun>`, none existing).

## 4. Proposal

The lowest rung that fixes the pain points, ties by the lens order. "Breaking changes" becomes
**what it takes**: the component, prop or pattern to add, who builds it, and which playbook
follows the decision — `ds-feature` for a variant, `ds-new` for a component, `ds-docs-guides`
for a composition recipe.

## 6. The deck

Same deck, with these changes:

- **What it is**: the source, captured, with what it does for the user and where we would use
  it. One slide.
- **Today** becomes "What we have": the nearest `ds-*` candidates on our real page, their gap
  in plain words.
- The **DNA scorecard** slide from `PAGES.md`, for the source.
- **Options**: each rung drawn as real HTML with our tokens on our real page, next to the
  source. The source is the only screenshot; ours are mocks.
- **Breaking changes** becomes "What it takes".

## Done when, in addition

- The source was measured, not eyeballed: anatomy, states, keyboard, 320px
- Every `ds-*` candidate was checked against its real API and its gap written
- The source has a DNA scorecard; every option says which broken traits it fixes
- Each option names its rung and what it takes; the proposal names the follow-up playbook
