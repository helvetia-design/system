---
name: ds-figma-build
description: Build a component family's Figma COMPONENT_SET from an approved plan — default variant, full labeled set bound to Figma variables, component key written to <name>.figma.md. Holds the Figma mechanics (PHASE-*.md, conventions/, scripts/) the other ds-figma-* skills read.
---

# ds-figma-build

Build the real Figma `COMPONENT_SET` for a component family.

**Mechanics live in [`PHASE-3-BUILD-DEFAULT.md`](PHASE-3-BUILD-DEFAULT.md)** (documentation
frame, default variant, binding rules) **and [`PHASE-3-BUILD-SET.md`](PHASE-3-BUILD-SET.md)**
(labeled set, text properties, slots, interactions, Variations, write-back). This skill is the
contract around them. Read by section (`grep -n '^#'` first), only what the mode and the family
need.

Load the `figma-use` skill once, before the first `use_figma` call. Load `figma-generate-library`
for its guidance on binding values to Figma variables and reusing existing components.

## Isolated run

When this skill runs in a dispatched subagent (an `isolate:` step of `ds-figma`, Update mode
included), no human can answer. Every "stop and ask", "wait for the user" or "confirm with the
user in Figma" in this skill, its `PHASE-*.md` files and `conventions/` becomes:

1. Write a checkpoint line to `<name>.figma.md` (what was built, its node id or link, what it
   waits for).
2. Record the question and the default you chose under a `## Open questions` list in the
   hand-back.
3. Go on with that default where one is safe.

Where no default is safe — a missing token, a missing variable or routing variable, a missing
nested-component key, a missing template layer, a `blocked` verdict, review still failing after 3
repairs — end the dispatch and return the blocker. The playbook gate that follows the dispatch
approves. A run in the main session keeps every stop as written.

## Modes

The `ds-figma` playbook dispatches this skill twice, or once as an [Update](#update).

**Default variant** (`figma default`, after `ds-figma-map` in the same dispatch): the
[Prerequisites](#prerequisites), the [Frame](#frame) and the [Default variant](#default-variant)
— for a family, of every set in build order — then end the dispatch with the `review` frame link.
Nothing is fanned out; the gate **approve the default variant** decides.

| File or section                                                                                        | Load                                                    |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| `PHASE-3-BUILD-DEFAULT.md` (whole file)                                                                | always                                                  |
| `conventions/documentation-frame.md` (whole file)                                                      | always                                                  |
| `conventions/families.md` §4, §7                                                                       | when the family has sub-components                      |
| `conventions/content-selection-and-mitigations.md` → "Icon slots in a parent component", "Fixed icons" | when the mapping file has an `iconSlot` or a fixed icon |
| `conventions/tokens-and-props.md` → "Binding Foundation variables"                                     | when a binding has no recorded `libraryKey`             |
| `conventions/build-mechanics.md` → the section a rule names                                            | when a rule points there, or a `use_figma` call fails   |

**Full set** (`figma build`; `ds-figma-review` and `ds-figma-docs` follow as their own dispatches,
`figma review` and `figma docs`): the
[Fan out](#fan-out) and [Record](#record) from the approved default variant.

| File or section                                                                          | Load                                                       |
| ---------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `PHASE-3-BUILD-SET.md` → `## Instructions`, `## Labeled component set`, `## Next Phase`  | always                                                     |
| `PHASE-3-BUILD-DEFAULT.md` → `## Binding rules`                                          | always                                                     |
| `conventions/documentation-frame.md` → layer-name contract, "Documentation frame header" | always (the header's standing rule applies to this write)  |
| `PHASE-3-BUILD-SET.md` → `## Text properties`                                            | when the mapping file has a `figmaPropertyType: text` prop |
| `PHASE-3-BUILD-SET.md` → `## Slots`                                                      | when the mapping file has `slots:`                         |
| `PHASE-3-BUILD-SET.md` → `## Interactions`                                               | when the set has a `state` axis                            |
| `PHASE-3-BUILD-SET.md` → `## Variations`                                                 | when the mapping file has `variations:` entries            |
| `PHASE-3-BUILD-SET.md` → "Special case — asset components"                               | when the component has an open-ended content prop          |
| `conventions/component-set-rendering.md` → the section a rule names                      | when a grid, label or ordering rule points there           |
| `conventions/families.md` §2–§4, §7                                                      | when the family has sub-components                         |
| `conventions/build-mechanics.md` → the section a rule names                              | when a rule points there, or a `use_figma` call fails      |

### Update

**Update** (`figma build` of an update run; the dispatch says `update` and names the mapping rows
that changed): the set exists and designers use it. Load the Full set table.

- Add only what the named rows need: a new property, a new option with its variants, a new layer
  for a new part. Read the set first; build from its current state.
- Never recreate the set, a variant or a layer that exists, and never detach: an existing node
  keeps its id and key, or every instance designers placed breaks.
- Delete nothing. Removals belong to `ds-figma-review` → Drift mode, after the gate.
- A new option gets every combination the grouping gate approved, laid out by the set's
  existing grid rules; then re-lay out the grid, labels and dividers
  (`PHASE-3-BUILD-SET.md` → "Labeled component set").
- [Record](#record) as in a full set, with a checkpoint line that names the rows added.

## Input

- An approved plan from `ds-figma-plan`: variant axes, grid, default variant, token
  table
- `figma.config.json` with a real `componentLibraryFileKey`

**Stop if there is no approved plan.** Do not derive the grouping yourself — the variant budget
and the axis decisions are the plan's analysis plus a human sign-off.

## Prerequisites

Check, and hard-stop on any failure rather than working around it:

- `figma.config.json` at the repo root has a real `componentLibraryFileKey`, not the
  `REPLACE_WITH_FIGMA_FILE_KEY` placeholder. If it's still the placeholder, stop and ask the
  user for the file key before doing anything else.
- The target component exists in code (`packages/core/src/components/<category>/<name>/`).
- **Tokens live in the Foundation library**, not in the component file: `figma.config.json` →
  `foundationLibraryFileKey` and `foundationVariableCollections`. Components bind to Foundation
  variables, imported by key (`conventions/tokens-and-props.md` → "Binding Foundation
  variables"). The Foundation library must be published and added to the component file. If
  importing by key fails, stop and ask the user to publish Foundation and add it to the
  component file.
- Every **nested** component (an independent DS component from another family, e.g. `ds-icon`
  inside `ds-button`) already has its own `<child>.figma.md` with a recorded component key. If
  not, stop: that family must be built first. Never recreate it, never substitute a plain shape.
- Every binding in the mapping file has a recorded **library key** (`ds-figma-map` → "Resolve
  tokens" checked it is published). Import each by its recorded `libraryKey` with
  `importVariableByKeyAsync` — never a hardcoded value. **Don't look tokens up again:**
  `ds-figma-map` resolved every variable of this run in one call and wrote it to the mapping
  file. Look up only a binding with no recorded `variableId` or `libraryKey`. When the mapping
  file's tokens come from an earlier run (no checkpoint line from this run's `ds-figma-map`),
  compare every recorded `variableId` with the current id in **one** `css-token-lookup.mjs` call
  for all of them; a mismatch means the key is stale — refresh it per `ds-figma-map` → "Resolve
  tokens" before building. A missing key is that skill's hard stop, not something to fix here.

**Sub-components** of this family are the exception — this run builds them
([`conventions/families.md`](conventions/families.md)).

## Frame

Clone the category page or documentation frame from the `🗂️ Template / Category` page and fill
its header (`conventions/documentation-frame.md`). A missing template layer, category copy or story
ID is a hard stop — ask.

## Default variant

Build **only the default variant** named in the plan (`PHASE-3-BUILD-DEFAULT.md`), bind every value
to its variable, then **stop and let the human look at it in Figma** (an isolated run: end the
dispatch with the link, see [Isolated run](#isolated-run)). Record its node id as
`defaultVariantNodeId` on its `sets:` entry.

This checkpoint is the cheapest point of failure in the whole workflow: a wrong token binding or
a wrong auto-layout decision replicated across 200 variants is 200 fixes. One variant is one
fix. Never fan out before approval.

## Fan out

Build the rest as a labeled, fixed-grid set per the plan's sketch (`PHASE-3-BUILD-SET.md`). Every
variant:

- binds values to Figma variables — never a raw hex, px or string
- uses **instances** of sub-components' and nested components' own sets, never copies
- gives each icon slot exactly one `INSTANCE_SWAP` property

Then fill **🔀 Variations** (second left-column section, right after Copy me), turning on every
`show <name>` layer. A variation without its visual-test snapshot does not stop the build: name
the missing cases in the hand-back; review marks their check `n/a`.

## Record

Get the human's approval of the header, the component set and Variations in Figma (an isolated
run: the checkpoint line, then the playbook gate). Then write the Figma component key back to
`<name>.figma.md` for every family member — owner and each sub-component. Without that key the
next family that nests this one cannot find it.

## Deliver

- The built documentation frame and component set, by node name
- `<name>.figma.md` per family member, each with its component key
- Every value that bound to a variable, and every one that did not
- Handoffs: missing tokens, missing nested-component mappings
- An isolated run: the `## Open questions` list and any blocker
- Hand off to `ds-figma-review` to check the result against the code

Never generate Code Connect mappings.
