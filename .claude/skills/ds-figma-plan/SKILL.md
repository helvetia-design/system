---
name: ds-figma-plan
description: Plan a component's Figma representation — variant axes, @part anatomy, token per styled value, variant grouping within budget. Writes only the plan file; the Figma steps build from it.
---

# ds-figma-plan

Turn a shipped component's code into a Figma build plan: what the variant axes are, what the
anatomy is, and which token every value resolves to.

**Code-side only, in the main session.** No Figma access and no dev server — you analyze the
source and _name_ what Figma must contain. The Figma steps verify the variables exist and
measure the rendered component. You write one file, the plan.

This is the analysis half of `ds-figma-build` Phases 1–2. Read only these sections, not the whole
files (`grep -n` the step numbers first):

| File                                                         | Read                                                                                                                                                                       |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`PHASE-1-ANALYZE.md`](../ds-figma-build/PHASE-1-ANALYZE.md) | `## Instructions` steps 1–5b (props and text, anatomy, states and text attributes, nested and slots, 4a variations, 5 / 5a / 5b tokens); not step 6 (measure) or 7 (write) |
| [`PHASE-2-PROPOSE.md`](../ds-figma-build/PHASE-2-PROPOSE.md) | `### 1. Map every prop and state` (Naming, Top-level splits, Mapping table), `### 2. Sketch the variant grid`, `### 3. Check the variant count`; not 4–6                   |

Those steps are written for a run that edits Figma. In this skill, wherever they say to write
`<name>.figma.md`, print a list and wait for the user, measure on the dev server, or edit
`test/<name>.visual.html`, write the result into the plan file instead and put the question under
Open questions or the change under code findings. The gate asks the human.

## Resolve the family

The unit of work is a **family**: the documentation owner (the component with a Storybook page)
plus its sub-components. Resolve it per
[`conventions/families.md`](../ds-figma-build/conventions/families.md) and state which member
is the owner. A sub-component is never planned alone.

## Read the code

For the owner and every sub-component:

- `<name>.tsx` — every `@Prop()` with its type and default, `@part` tags, slots, and the
  pseudo-states the render applies (`.is-*` classes).
- `<name>.interfaces.ts` — the `const` arrays behind each enum prop. These are the candidate
  variant values, and they are authoritative: a value not in the array does not exist.
- `<name>.host.scss` / `.style.scss` — every styled value and the CSS variable behind it.

## Resolve every value to a token

Walk the cascade (`--_` → `--` → `--mod-` → `--ds-`) to the Component-layer token each value
ultimately resolves to, per
[`conventions/tokens-and-props.md`](../ds-figma-build/conventions/tokens-and-props.md) and
`packages/tokens/CONTEXT.md`.

Figma binds to a variable **id**, not a token name, and those ids already live in this repo —
`packages/tokens/tokens/Base.tokens.json`, under `$extensions["com.figma.variableId"]`
(`docs/adr/0017-direct-commit-variableid-backfill.md`). So **no Figma access is needed for this
step**, and none should be attempted: enumerating Figma's 1,900+ variables is slow and a
truncated read gives a confidently wrong answer.

Resolve every CSS var in one local call — `scripts/figma-sync/lib/css-token-lookup.mjs` with the
`Base.tokens.json` path and one `--var` per name (the one-liner that collects them is in
`ds-figma-map` → "Resolve tokens") — and name the CSS var → token → variable-id triple per row.
`ds-figma-map` resolves them once more after the tokens and figma variables steps and records them
in the mapping file.

**A responsive token needs a `device` id.** A token with `com.helvetia.responsive` is bound in
Figma through its Device variable, so its `com.figma.variableId` must carry a `device` key next to
`mobile`/`tablet`/`desktop`. No `device` key → blocking handoff to `ds-tokens-manage`
(`ds-figma-tokens-sync`). Mobile/tablet/desktop ids alone are not enough.

**A value with no token behind it is a hard stop.** List it as a blocking handoff to the
`ds-tokens-manage` with the value it needs and where it is used. Do not propose a hardcoded Figma
value as a fallback — Figma cannot represent an untokenized value without lying about it.

If a `docs/plans/components/<family>.token-check.md` report exists, read it; it may already name the gaps. If it does
not and the component looks token-messy, say so and ask for `ds-tokens-audit` to run first
rather than guessing.

## Define the anatomy

From the `@part` tags: each part's name, what it is, and whether it is always present or
conditional. The `@part` JSDoc text is the single source: Storybook's `ComponentParts` reads
only that, and the Figma 📐 Anatomy legend copies it. If the JSDoc text is missing, vague or
wrong, write the final wording as a **code finding** (`file:line — replace with "<text>"`), so
the fix session puts it in the JSDoc before Figma copies it.

A component with no `@part` tags has no anatomy section — say so explicitly.

## Propose the variant grouping

Decide, per axis, whether it becomes a Figma **variant property**, an **instance-swap**, or a
**top-level split** into separate sets. Sketch the variant grid.

Then **multiply the axes out and check the total against the team's 500-variant budget** (not a
Figma limit, `PHASE-2-PROPOSE.md` step 3). Over budget is a hard stop: recommend a mitigation by axis type
([`conventions/content-selection-and-mitigations.md`](../ds-figma-build/conventions/content-selection-and-mitigations.md))
and let the human choose. Blowing the budget is discovered in Figma at build time, which is the
expensive place to find it.

Name which single variant is the **default** — the one the Figma build makes and gets approved
first.

**A numeric or free-form prop is not a variant by default — say how a designer sets it, and put
that question to the gate.** A `value` from 0–100, a `max`, a count: Figma has no numeric
component property, so the only controls are a variant axis in steps (cheap in variants, coarse)
or a manual resize/override of the nested layer (no panel control, no snapping). List both with
the variant cost of the axis and your recommendation. The human otherwise discovers that
consumers cannot set the value only after the set is built.

**Put every decision a later step would ask into Open questions, for the gate.** A responsive
token (one value per Device mode) raises how Measurements draws it — one row with a cell per
mode, or a card per mode; recommend one row. Anything the Figma steps would otherwise stop to
ask mid-build costs a human round-trip there.

**List code findings you hit while reading.** A documented slot with no `<slot>`, a token the
SCSS never uses, ARIA that disagrees with the value: they go in the summary's
out-of-scope findings with `file:line`, so the `ds-figma` playbook can pause for them (gate
**hand off code findings**) before the Figma build mirrors the defect.

**A variation with no visual-test case is a code finding.** For every variation (PHASE-1 step 4a)
whose props no case in `test/<name>.visual.html` renders, list a code finding: the file, the case
to add (props, the existing block it fits) and that `/update-screenshots` creates its snapshot.
The Figma build checks every variation against its snapshot; without one that check stays `n/a`.

## Deliver

**Write** the plan to `docs/plans/components/<component>-figma-plan.md` (gitignored — a handoff,
not a document; the durable record is `<name>.figma.md`), then report a summary — the path,
the blocking handoffs, and the budget verdict. Not the plan body: the Figma steps read the file.

Planning writes only the plan file. **Do not touch `<name>.figma.md`** —
`ds-figma-map` creates it, which takes this plan as its
input.

The file must contain:

1. Family: owner and sub-components
2. Props and states → proposed variant axes, with each axis's values
3. Variant grid sketch, total count, and the budget verdict
4. The default variant
5. Anatomy: every `@part`, described
6. Token resolution table — value → token, one row per styled property
7. **Blocking handoffs** — unresolved tokens, responsive tokens with no `device` id, missing
   nested-component mappings
8. Open questions, each with a recommended answer
9. Code findings (`file:line`, defect, recommendation), missing visual-test cases included

**Update run** (`ds-figma/REFERENCE.md` → Update run; the component has a `<name>.figma.md` with
a `figmaComponentKey`): plan the gaps, not the component. 1 and 4 are copied from the mapping
file. 2, 3, 5 and 6 hold only the rows of the added props, values and parts, plus the new total
count against the budget. Add a section **Removals**: every variant, property and mapping row
that goes, for the grouping gate. 7–9 as always.

Mark every statement as a decision (backed by a file you read) or an assumption.

**Not yours:** measuring the rendered component on the dev server and writing the mapping file.
Both are `ds-figma-map`'s. Hand over the plan and say so.
