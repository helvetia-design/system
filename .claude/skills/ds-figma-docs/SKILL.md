---
name: ds-figma-docs
description: Build a component's Figma doc frame — 👉 Copy me (always), 📐 Anatomy (labeled @part diagram), 📏 Measurements (from the triage ds-figma-map recorded, token-bound). Run after ds-figma-review, sections in this order.
---

# ds-figma-docs

The three sections of the documentation frame, in order. Each keeps its own checkpoint line in
`<name>.figma.md`; stop for the human at each.

**Isolated run:** dispatched by `ds-figma` (`figma build`, after `ds-figma-review`), this skill has
no human to ask. Every stop follows `ds-figma-build/SKILL.md` → "Isolated run": the checkpoint
line stays, the "Confirm" steps below go on, and the playbook gate **approve the Figma sections**
approves all three.

## Copy me

Fill "👉 Copy me" — the first section of the documentation frame's left column.

**Mechanics live in
[`PHASE-6-DOCUMENT-COPY-ME.md`](../ds-figma-build/PHASE-6-DOCUMENT-COPY-ME.md)** and
[`conventions/document-sections.md`](../ds-figma-build/conventions/document-sections.md).
Read those; this skill is the contract.

Load `figma-use` once, before the first `use_figma` call (skip if already loaded this run).

### When

After `ds-figma-review` returns `pass`, before Anatomy.

**Copy me is never skipped.** Unlike Anatomy — which is conditional on the component having
`@part` tags — Copy me is always the first child of the `Documentation` column. A frame shipped
without it has an empty bordered placeholder where the one thing a designer actually drags out
should be.

### Find the placeholder

Fill the existing `Section` whose `Title` is `kind=copy-me` (`Default` variant) in the cloned
frame's `body` › `Documentation` column. **Do not create a new `Section`.**

No `kind=copy-me` placeholder ⇒ hard stop and ask. The Variations section directly below it was
filled by `ds-figma-build`'s fan-out (`PHASE-3-BUILD-SET.md` → "Variations") — leave it where
it is.

### Insert the instance

One `variant.createInstance()` of the finished component set's **default variant**, inserted
directly into the `Preview`'s slot — no further nesting.

Two rules that are easy to get wrong:

- **An `INSTANCE`, never the variant node itself.** Dropping the variant in moves it out of the
  set and breaks the set.
- **Override nothing.** Every property keeps the set's default — `show <name>` booleans and text
  properties included, so they display their sentence-case defaults. Copy me must show exactly
  what the component renders with no props set, i.e. the set's top-left cell. An override here
  quietly teaches designers a non-default starting point.

For a **family**, this is the **owner's** default variant only, slots keeping their default
fill. Sub-components get no Copy me of their own
([`conventions/families.md`](../ds-figma-build/conventions/families.md) §2).

### Confirm

Iterate with the human in Figma before moving on — same discipline as every other section.

### Deliver

- The filled `kind=copy-me` `Section`, by node name
- Confirmation that no property was overridden
- Next: Anatomy (skipped if the component has no `@part` tags), then Measurements

## Anatomy

Document what a component is **made of**, as a labeled diagram in Figma.

**Mechanics live in [`PHASE-7-DOCUMENT-ANATOMY.md`](../ds-figma-build/PHASE-7-DOCUMENT-ANATOMY.md)**
and [`conventions/document-sections.md`](../ds-figma-build/conventions/document-sections.md)
(the `Section`/`Preview`/`Title` masters and how to insert into a `SLOT`). Read those; this skill
is the contract.

Load `figma-use` once, before the first `use_figma` call (skip if already loaded this run).

### Input

- A built component set (`ds-figma-build` done and approved)
- The anatomy list from the plan — every `@part`, described

### The source of truth is `@part`

Anatomy is **not** a visual opinion. It is the component's `@part` tags, which are its public
styling surface — a consumer can target each one. So:

- One legend entry per `@part` tag. No more, no less.
- A part the plan didn't list is a gap: check the source, and if the tag is really missing report
  it to the build step rather than inventing a label for it.
- **A component with no `@part` tags has no anatomy.** Delete the template's Anatomy placeholder
  rather than leaving an empty bordered box, and say you did.

### Structure

`Section` `Flat`, with one nested `Default` `Preview` inside the outer slot holding both the
diagram and the legend. Never resize the `Preview` itself — it hugs its content.

### Diagram

A default-variant **instance** (never a detached copy) with numbered callouts pointing at each
part. Point at what the part actually is: if `part="label"` is the text node, the callout lands
on the text, not near it.

Pick the variant that shows the **most parts at once** — a conditional part (an icon slot, a
close button) needs a variant where it is present, or the diagram documents a part nobody can
see. State which variant you chose and why.

A part with no visible boundary of its own (a header row, a content region — `ds-steps`,
`ds-accordion`) gets a purple dashed `outline-<letter>` on its box, so it's clear what the marker
labels. Details in `PHASE-7-DOCUMENT-ANATOMY.md`, step 2.

### Legend

One entry per part: the number, the `part` name exactly as it appears in the tag, and one line
saying what it is and whether it is always present or conditional.

Copy each description verbatim from the `@part` JSDoc — Storybook's `ComponentParts` reads only
that, so both surfaces say the same thing. Do not reword it here; a description that needs
changing is a code finding for the build step.

### Confirm

Stop and let the human approve the Anatomy section in Figma before moving on.

### Deliver

- The built Anatomy section, by node name — or a note that the placeholder was deleted
- The part table: number, `part` name, description, always/conditional — **ready to hand to the
  docs step** for the Storybook page
- Any `@part` tag that appears in code but not in the plan, or vice versa

## Measurements

Document the sizes a designer must respect when building a screen.

**Mechanics live in
[`PHASE-8-DOCUMENT-MEASUREMENTS.md`](../ds-figma-build/PHASE-8-DOCUMENT-MEASUREMENTS.md) and
[`conventions/measurements.md`](../ds-figma-build/conventions/measurements.md)** — the groups
table, the visual vocabulary per kind, the section layout, and the behavior probe. This skill is
the contract. **Read by section** (`grep -n '^#'` first): steps `0`–`3` and `5` always; `4.
Behavior` only when the mapping file has `measurements.behavior`. In `conventions/measurements.md`
read only the kinds the confirmed triage uses — the triage is already decided in the mapping file;
don't re-derive it.

Load `figma-use` once, before the first `use_figma` call (skip if already loaded this run).

### The principle that decides everything

**Document what the code decides, not what the layout produces.** A fixed size, an inner
spacing, a limit or a behavior is worth showing. A value that _falls out_ of other values — a
height that is just padding + line-height — is noise, and it goes stale the moment one input
changes.

Developers already get every exact value from Dev Mode and the tokens. The reader here is a
**designer**, so limits and behavior matter more than exhaustive numbers.

### Read the triage

**No new measurement and no new triage.** `ds-figma-map` measured the rendered component once and
the triage was confirmed there; it is in `<name>.figma.md` → `measurements:` (value, group, token,
proposal per row). Draw exactly the rows with `show: drawn` or `table`. A row with no token behind
a shown value is a `ds-tokens-manage` handoff. A `measurements:` block that is missing or has a
row without a value is a blocker for `ds-figma-map`, not something to measure here.

### Build

`Section` `Flat` with up to three stacked nested `Default` `Preview`s — drawing, sizes table,
behavior. The template placeholder already holds a worked example (`drawn-spec`, `sizes-table`,
`behavior`); **edit it in place** rather than building fresh.

- **Drawing** — a default-variant instance with markers in the kind-specific vocabulary from the
  convention. One marker per shown value.
- **Sizes table** — one row per shown value, each naming its token. The token name is the point:
  it is what a designer binds to, and what survives a value change.
- **Behavior card** — content-driven components only (what happens when content grows, wraps,
  truncates, or hits a limit).

### Confirm

Stop and let the human approve the Measurements section in Figma.

Once approved, the component is in Figma: set its **Figma** cell in `docs/component-status.md`
to ✅ for every family member that has a row. Change no other cell or row. **An isolated run does
not write it** — nobody has approved yet. Name the write in the hand-back (file, rows, ✅) as the
main session's job after the gate **approve the Figma sections**.

### Re-check the drawings

Once Anatomy and Measurements exist, re-run `PHASE-4-VALIDATE.md` check 6f (drawings still fit
their instances), which the review marked `n/a` before the drawings existed. Write the result into
`<name>.figma-validation.md`; a `fail` is repaired in place on the drawing, at most 2 rounds, then
reported.

### Deliver

- The built Measurements section, by node name
- The shown-values table: value, group, token, and how it is drawn
- Values measured but **not** shown, with the group that excluded them — so the next run doesn't
  re-litigate the triage
- Handoffs: any shown value with no token behind it
- The `docs/component-status.md` row(s) set to Figma ✅ — or, in an isolated run, that write
  named for the main session after the gate
- The 6f result in `<name>.figma-validation.md`
