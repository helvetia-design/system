---
name: ds-component-plan
description: Turn a spec or GitHub issue into a component implementation plan — API, slots, tokens, a11y, files, steps. Use for new components, reworks or breaking changes. Writes no code.
---

# ds-component-plan

Transform a component specification into an actionable technical implementation plan.

**This skill produces a plan. It does not implement production code.**

## Phase 0: Gate — contradictions and scale

**Cheap, and before any exploration.** A handful of targeted `grep`s at most — do not read a
precedent component yet. Phase 2 is the expensive phase; this gate exists so you don't pay for
it twice.

Two checks, both on the request itself:

**1. Does the request contradict itself?** Read the user's own examples literally and confirm
they all describe the same thing. An example list that straddles two categories means the
component's identity is unsettled, not that one example is sloppy.

> Real case: _"each country shown in their native language like Schweiz, Deutschland, Espana,
> English"_ — the first three are country endonyms, "English" is a language name. A country
> picker and a language picker are different components with different data sources. This
> surfaced only after a full plan had been written, whose first open question was then "is this
> even the right component?"

**2. Is the scale requested, or assumed?** When the request implies a data set, state its size
and ask whether that size was actually asked for. Default to the business's real footprint, not
the complete domain.

> Real case: "country selection" silently became all ~250 ISO countries — a hand-maintained
> endonym table, a bootstrap script and a sync-guard spec — when the existing allow-list prop
> meant the ~10–40 markets Helvetia sells in would have shipped the same feature for a fraction
> of the work.

**If either check fails, stop and put the question to the human with your recommended answer
— nothing else.** A plan whose first line is "Q1, blocking: is this the right component?" is a
plan that should not have been written yet. One question costs a turn; a hedged plan costs a
full planning run that may be thrown away.

**If `docs/plans/components/<component>-brief.md` exists, read it first** — it is the settled
output of the grilling step, and both checks above are already answered in it.
Treat its decisions as given, including what it puts out of scope. A plan that re-opens a
settled decision wastes the round that settled it.

If there is no brief and the requirements are too unsettled to plan against, stop and run the
`mattpocock-skills:grilling` skill with the user first — guessing the decisions produces a plan nobody agreed to.

## Phase 1: Understand

- Read the provided specification or GitHub issue.
- Extract requirements and acceptance criteria.
- Identify missing or conflicting requirements — name them, never fill them in.
- Separate mandatory from optional requirements.

For each open question, give your **recommended answer** and order them by dependency —
questions whose answer depends on another open question come later. Finding facts is your
job; only genuine decisions go to the human.

## Phase 2: Explore

Read, in this order:

1. The relevant package `CONTEXT.md`, plus the per-component `CONTEXT.md` next to the closest
   existing component if one exists (see the "Per-Component Deep Dives" list in
   `packages/core/CONTEXT.md`). For a component, read only these sections of
   `packages/core/CONTEXT.md`, and cite in the plan the ones you used, so the build step
   doesn't read them again:

   ```bash
   for s in 'Component Types' 'Naming Conventions' 'CSS Variable Cascade and Naming' 'Common Component Variables' 'Shadow DOM Encapsulation' 'Component Relationships — Language' 'Usage-Category Taxonomy' 'Per-Component Deep Dives' 'Key Constraints'; do graphify section "packages/core/CONTEXT.md::$s" --max-chars 20000; done
   ```

   The `<file>::` prefix is needed: "Key Constraints" and "Naming Conventions" are headings in
   several `CONTEXT.md` files. A section that prints "No node": read it from the file (`grep -n '^#' packages/core/CONTEXT.md`).

2. The nearest precedent component's actual source in
   `packages/core/src/components/<category>/<name>/` — its `.tsx`, `.interfaces.ts`, and
   `.host.scss`.

   **When the brief names a model component to mirror, plan the delta.** Read the model once
   for the parts the brief changes, and write "as `<model>`" with a `file:line` for everything
   else (props, events, form association, popup structure, token set). Re-deriving a shipped
   component's design in full is where most of a mirror plan's cost goes — `ds-country-select`'s
   plan took 70 tool calls, mostly re-documenting `ds-phone-input`.

3. `docs/STYLE_GUIDE.md` sections "Props", "Events", "Methods", "Styling", "Responsive Design &
   Mobile-First Styling" ("Element Internals (Form-Associated Components)" for a form
   component); `docs/ARCHITECTURE.md` sections "CSS Variable Cascade", "Hybrid Component Model"
   and "Semantic Versioning Policy". `graphify section "<file>::<heading>"`, e.g.
   `"docs/STYLE_GUIDE.md::Props"`: a bare "Props", "Events", "Methods" or "Styling" is a heading
   in many files and prints "Ambiguous".
4. `docs/adr/` for decisions that already bind this area.
5. **External references** — which one answers which question, and how to cite one:
   [REFERENCE.md](REFERENCE.md) → External references. Look up the counterpart in Angular
   Material, Ionic, Swiss Post and Porsche for every plan, scoped to what the plan changes; the
   result is the plan's `## References` table.

Establish:

- Which component is the nearest precedent, and what its API, slots and SCSS actually do.
- Which utilities, nested components and design tokens are already available.

**Docs give you the conventions; code gives you the behavior.** Where a doc and the source
disagree, the source wins — `CONTEXT.md` files and ADRs can drift. Verify every claim about an
existing component's API, slots, or behavior against a file you read in this session.

## Phase 3: Design

Define only the sections the component actually needs:

- Anatomy and composition — which existing components it is built from.
- `@Prop()` / `@Event()` / `@Method()`, including defaults and prop validation.
- Named and default slots, and what belongs in a slot rather than a prop.
- Internal state and the Stencil lifecycle hooks it depends on.
- CSS variable cascade (`--_` → `--` → `--mod-` → `--ds-`) and the Component-layer tokens
  behind it.
- **Inverted surface** (ADR 0056, STYLE_GUIDE "Inverted look"): an `inverted` prop means its
  look is written with the `surface` mixins and gets a parity seam (inside a dark surface ==
  `inverted`). A component with a dark background sets `surface.dark`, one with a colored fill
  (not white, not primary) sets `surface.colored`, and one with an opaque white fill sets
  `surface.light`; name which one applies, or "none".
- Responsive behavior across 320px–2560px: what reflows, and at which boundaries.
- Keyboard interaction and WCAG 2.2 AA requirements.
- **Touch** (always — the DS must work on phones and tablets): what a tap does, every
  hover-only behavior (tooltip, hover reveal) and its touch alternative, any gesture (drag,
  swipe) and its single-pointer alternative. Each testable item becomes a test seam. Target
  sizes are the a11y plan's.
- Framework integration (React/Angular output targets), SSR and hydration compatibility.

## Phase 4: Plan

- Files to create or modify, **each with the skill that writes it** (`docs/agents/ds-rules.md`
  → Which skill writes what). A file with no named skill turns into an extra round after the
  tests are already green: the integration leftovers — per-component `CONTEXT.md`, the
  React/Angular barrels, the ADR, the changeset — are real work and belong in a step from the
  start.
- Ordered implementation steps, with dependencies between them called out.
- Required Storybook stories and documentation pages.
- Tests: unit (`.spec.ts`), interaction (`.component.play.ts`) and the Page Object in
  `packages/playwright/` — written test-first by the build step at the seams below;
  visual (`.visual.play.ts`) by `ds-test-visual`; a11y (`.a11y.play.ts`) by the a11y skills.
- **Test seams** — the public boundaries the build step's TDD cycles test at (see the
  `mattpocock-skills:tdd` skill). One line per seam: what it catches, what it misses. The first
  is always "renders with defaults". Pick the critical paths and complex logic, not every edge
  case. The human approves them at the plan gate; no test is written at an unlisted seam.
  **Group the seams** under `### <group>` headings (rendering, keyboard, form value, …): the
  build step works one group at a time. **Size rule:** a behavior test file stays at about 40
  tests or fewer (a full-file run of about a minute). A component with more seams gets one file
  per group, `test/<name>.<group>.component.play.ts`; name the files in the plan.
- Whether a changeset is needed, and at what bump level.

## Phase 5: Validate

Before delivering, re-check the plan against:

- The original acceptance criteria — every one is addressed or explicitly deferred.
- Existing architecture docs and component patterns.
- Public API conventions (`ds-` prefix, `ds<Name>` events, `listenTo*`/`*Changed`/`handle*`
  handlers, `readonly` props).
- Backward compatibility — is anything here a breaking change?

Resolve inconsistencies before returning the plan, or report them as blocking.

Then **review the plan against the brief**, section by section: would you have written this
exact decision for any similar component, without reading this brief? A `size` enum of
`sm | md | lg`, a `color` list copied from the model, a prop where the content wants a slot, a
variant nobody in the brief asked for — those are defaults, not decisions. Tie each one to a
line of the brief or a real data set, or cut it. Record what you changed and why under
`## Self-review` in the plan; an empty section means you checked and kept everything.

## Phase 6: Deliver

**Write** the plan to `docs/plans/components/<component>-plan.md`, then report a **summary,
not the plan body**. That directory is gitignored — the plan is a handoff, not a document, so
it never needs cleaning up and never becomes something later code cites. Planning writes
nothing else: no source, no `docs/plans/` project plans.

Anything from the plan that must outlive the task goes in the component's `CONTEXT.md` or an
ADR under `docs/adr/` — name those in the plan's file list, as usual. A `Status: Proposed` ADR from
`ds-design-research` that this plan builds goes in that list too: the implement step flips it to
`Accepted` and corrects the decision text where the team changed it.

Report, in under 30 lines:

- the plan's path
- the blocking decisions a human must approve, each with your recommended answer
- the token gaps `ds-tokens-manage` must fill
- the test seams, one line each — the human approves them with the plan
- **out-of-scope findings** — defects or debt you found outside the brief's scope (e.g. in the
  model component), one line each with `file:line`. They become issues at the plan gate; a
  finding left only in the plan is lost when the next run overwrites it
- nothing else — the file holds the detail

The file must contain:

1. Requirements summary, and open questions — each with a recommended answer, ordered so
   nothing depends on a question further down the list
2. Context — with file paths — and `## References`: one row per external reference
   (REFERENCE.md → In the plan)
3. Technical decisions
4. Component specification (API, slots, tokens, responsive, accessibility)
5. Files to create or modify
6. Implementation steps
7. `## Touch` — tap behavior, hover-only behaviors and their alternatives, gestures, and the
   on-screen keyboard over any drawer or sheet that holds an input
8. Testing strategy, ending in a `## Test seams` section (touch seams included)
9. Risks and open questions
10. `## Self-review` — defaults found and what replaced them (Phase 5)

Mark every statement as either a **decision** (backed by a file path you read) or an
**assumption**. Do not silently resolve ambiguous requirements — mark blocking decisions for
human approval.

## Done when

Whoever implements this can do so without making further architectural decisions on their own.
