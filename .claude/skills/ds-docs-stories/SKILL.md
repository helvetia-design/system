---
name: ds-docs-stories
description: Add, change or remove stories, controls and args for an already-documented component without regenerating its docs, and write its usage guidance (when to use, do's and don'ts). Use when a prop or variant is added, a story/control is wrong, or usage guidance is missing.
---

# ds-docs-stories

Maintain the stories of an already-documented component.

Creating a component's full documentation set from scratch is `ds-docs-component`. This
skill is the modify half — one story, one control, one variant at a time.

**Conventions are not repeated here.** `ds-docs-component` owns the structure of
`<component>.stories.ts` and `<component>.doc-config.ts` (meta title literals, `withRender`,
`${props(args)}`, the `🧩`/`🌍` pairs, storyId naming). Read those sections before writing.

## Phase 1: Read the component, then the stories

1. The component's `.tsx` — its current `@Prop()`, `@Event()` and slots. This is the truth;
   the stories may have drifted from it.
2. `<component>.stories.ts` and `<component>.doc-config.ts`.
3. `3-Variants.mdx`, which renders these stories — a new story usually needs a canvas there.

## Phase 2: Change the stories

**Every variant difference goes in `args`, never hardcoded into the template string.** A story
whose template hardcodes `variant="primary"` breaks controls for everyone who opens it.

- A new `@Prop()` → add it to the meta `args` so it appears as a control.
- A new enum value → one story per meaningful variant, not one story showing all of them,
  unless the existing component already uses a combined section.
- A new state (disabled, invalid, loading) → its own story; states are what consumers come to
  check.
- A removed or renamed prop → fix every story that passes it, and the `doc-config` storyIds
  that point at a story you renamed.

Match the component's own existing stories in style. Where this component and the `tag`
reference disagree, follow `tag`.

## Phase 3: Keep the pages in sync

A story that no page renders is invisible. After adding one, check:

- `3-Variants.mdx` has a canvas for it.
- `doc-config.ts` storyIds still resolve — a renamed export silently breaks the page.
- `1-Overview.mdx` still points at a story that exists.

## Phase 4: Validate

Follow `ds-docs-validate`. A story that throws takes the whole Storybook page with
it, so a visual check of the rendered page is part of the job, not an extra.

## Constraints

- Do not invent props, slots or events. Everything a story passes must exist in the `.tsx`
  you read this session.
- Do not edit the component to make a story work — that's a finding for the
  build step.
- Stories are documentation, not test fixtures. Playwright in this repo mounts
  `.visual.html` fixtures and Page Objects, never Storybook — so never reshape a story to
  serve a test, and never delete one believing a test depends on it.

## Report

Stories added, changed or removed; the props/variants now covered; pages updated; anything
the component's API prevented you from documenting.

## Migrating from Angular Material

Applies when the brief (`docs/plans/components/<name>-brief.md`) has a `### Material` list or
`<name>-material-gap.md` exists; a component with no Material counterpart gets no section.

- Every `adopt` example gets a story, named for its use case, in the normal variants — Material
  is the source of the use case, never part of the story's name or look.
- `2-Usage.mdx` ends with `## Migrating from Angular Material`: one line naming the Material
  component and the model difference, then one table, `Angular Material | ds-<name> | Note`.
  Rows: every **Even** mapping with a different name, every `adopt` row once built, every
  `never` row with what to use instead. `later` rows stay out. Update the rows this run
  touched; keep the others.
- Every `ds-*` name in the table exists in the `.tsx` read this session.

## Usage guidance — when to use, do's and don'ts

Write the design guidance for a component: when to use it, when not to, and the do's and don'ts.

**Write the guidance and place it in the same pass** (this skill for an existing
page, `ds-docs-component` for a new one). A separate author-then-place handoff cost two
cold starts over the same sources (~50k tokens) for one page.

### What Storybook will render it with

Match these shapes exactly, or the placing step has to rewrite your work.

**Do's and don'ts** → the `UsageExamples` block in `2-Usage.mdx`, under `## Do's and Don'ts`,
grouped by `###` theme headings. One item per example:

```tsx
{
  type: 'correct' | 'incorrect',
  title: 'Correct: Short, clear label',
  content: (<ds-tag>JavaScript</ds-tag>),   // real markup, rendered live
  description: 'Quick to scan and understand at a glance',
}
```

**Accessibility guidance** → the `A11yGuidelines` block in `5-Accessibility.mdx`, with
`type: 'do' | 'dont'`. Scope yourself to _usage_ guidance here; the a11y skills owns the
accessibility criteria themselves, so coordinate rather than inventing a11y claims.

**Anatomy** → the `ComponentParts` block, which binds to `components.json` `@part` data, i.e.
the `@part` JSDoc text. Nothing to write: a description that reads wrong is a finding for the
build step, never copy written here.

The canonical worked example is `apps/storybook/src/components/indicators/tag/2-Usage.mdx`.

### Phase 1: Ground the guidance

Read the component's props and `@part` tags, the Figma component you built, and the existing
stories. Guidance must describe the component that _exists_ — not a better one you'd like.

If a do/don't you want to write is really a feature request or a defect ("don't use `color` for
emphasis because it looks wrong"), that is a finding for the plan or build step,
not a guideline. Report it.

### Phase 2: When to use / when not to

Two short lists. "When NOT to use" is the more valuable one and the more often skipped — it
should name the _other_ component to reach for instead, by tag name. A "when not to" with no
alternative just leaves the reader stuck.

### Phase 3: Do's and don'ts

Group by theme (content and length, color and semantic meaning, placement, …) with a `###`
heading and one sentence of context per group, then the correct/incorrect pair.

Rules that keep these useful:

- **Pair them.** An `incorrect` with no matching `correct` tells a reader what to avoid but not
  what to do.
- **Show, don't assert.** `content` is live markup; make the problem _visible_. A too-long tag
  label has to actually overflow on screen.
- **One idea per pair.** A pair demonstrating three things at once teaches none of them.
- **No invented props.** Every attribute in your markup must exist — the docs step's
  `ds-docs-validate` checks exactly this, and an invented prop fails the build.
- **Copy by the rules.** Titles, descriptions and the markup's own text follow
  [`docs/STYLE_GUIDE.md` → Copy](../../../docs/STYLE_GUIDE.md#copy) — a do/don't with
  "Submit" or lorem ipsum in its `correct` example teaches the opposite of the page.
- **Earn each one.** Three sharp pairs beat ten obvious ones. "Don't put a paragraph in a badge"
  is not guidance.

### Phase 4: Deliver

Return, ready to paste:

1. When to use — short list
2. When NOT to use — each with the alternative component to use instead
3. Do's and don'ts — grouped, each item as a complete `ExampleItem` object with real markup
4. Findings routed elsewhere: defects, missing features, a11y claims for the a11y skills

Place it now, then `ds-docs-validate`.
