# Phase 3b — Build the labeled component set

## Objective

Fan the confirmed default variant out into the full labeled component set(s), add the text,
slot and boolean properties and the prototype reactions, fill "🔀 Variations", and write the keys
back. Runs after [`PHASE-3-BUILD-DEFAULT.md`](PHASE-3-BUILD-DEFAULT.md) was confirmed.

## Inputs

- Everything [`PHASE-3-BUILD-DEFAULT.md`](PHASE-3-BUILD-DEFAULT.md#inputs) lists, plus the
  confirmed default variant in its `review` frame (`sets:` → `defaultVariantNodeId`, or the
  checkpoint line in `<name>.figma.md`).

## References

- `figma-use` skill — mandatory before any `use_figma` call.
- [`PHASE-3-BUILD-DEFAULT.md`](PHASE-3-BUILD-DEFAULT.md) → `## Binding rules` — every fanned-out
  variant binds by the same rules.
- [`conventions/documentation-frame.md`](conventions/documentation-frame.md) → "Documentation
  frame header" (its standing rule applies to this write too) and the layer-name contract.

## Instructions

**Family** (`conventions/families.md` §2, §4, §7): step 1 runs **per set, in build order** —
contained sub-components → owner → wrapping sub-components. Instances of a sub-component's set
replace the code's slotted children: build each code `@slot` from `slots:` as a native Figma
`SLOT` with its preferred instances and the confirmed default fill, and pre-set every `drivenBy`
prop on those instances to match the variant. Step 2 runs once, for the whole frame; step 3
writes back into every member's mapping file.

1. On confirmation, fan out: set the hidden template stacks back to `visible = true`, build the
   remaining variants, reusing the same bindings and nested instances, and present them as a
   labeled set per [Labeled component set](#labeled-component-set) below — inside the same `Sets`
   frame. The confirmed variant moves out of `review` into the stack and becomes the set's first
   layer (top-left cell). Then delete the empty `review` frame. A clone keeps its source's
   `visible`, so anything cloned while they are hidden comes out hidden: show them first, then check every
   label, bracket and divider you cloned is `visible`. **Family:** each set gets its own `review`
   round in build order; for the next set's checkpoint, hide any template stacks still in `Sets`
   again (never the finished stacks). In an isolated run every set's default variant was
   confirmed at the playbook gate already: fan the sets out in build order without new rounds. Then fill the Variations placeholder, per [Variations](#variations).
2. **Stop and have the user approve the documentation frame directly in Figma** — the filled
   `Header`, the finished component set(s) and the Variations section — give them the link to the frame and wait. A change loops back to step 1, **at most 2 rounds**; still not approved → stop and report what is open. Don't continue to Phase 4 on an
   assumed approval.
   **Isolated run** (`ds-figma-build/SKILL.md` → "Isolated run"): write the checkpoint line and
   the frame link to `<name>.figma.md`, put the link in the hand-back and go on to Phase 4; the
   playbook gate **approve the Figma sections** is the approval.
3. Write `sets:` (name, `figmaComponentKey`, `figmaMasterNodeId` per set, default set first),
   `figmaPage`, `figmaDocFrameNodeId` and the `variations:` node ids back into the mapping file. For a family: into every
   member's file (`figmaDocFrameNodeId` is the owner's frame in all of them), and each
   sub-component's key into the owner's matching `nested:` entry.

## Labeled component set

The template's `Sets` frame is a worked example: one stack per split, each a `Labeled Set` of
`Row Labels` + `Column + Box` (`Column Labels`, the `COMPONENT_SET`, a dashed `Grid` overlay). Build
the real set by cloning from it — **this skill writes no fill, stroke, font, dash or spacing
values**; clone a prototype and change only text and positions.

1. **Stacks — one per top-level split option from Phase 2** (`PHASE-2-PROPOSE.md` → "Top-level
   splits"). Name each set and its stack's `sub-label`:

   | Top-level split             | Stacks                                    | Set name = `sub-label` (e.g.)                                                  |
   | --------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------ |
   | None                        | one                                       | `Button` (`sub-label` removed — the frame title already names it)              |
   | Rule 1 or 3 only            | one per option of the split axis          | `Pagination`, `PaginationDots`                                                 |
   | Rule 2 (inverted axis) only | default, inverted                         | `Button`, `ButtonInverted`                                                     |
   | Rule 1 or 3 **and** rule 2  | one per combination, rule 1/3 split outer | `Pagination`, `PaginationInverted`, `PaginationDots`, `PaginationDotsInverted` |

   Set names follow `PHASE-2-PROPOSE.md` → "Naming": PascalCase, flat, the default set bare. Each
   stack's `sub-label` is **exactly its set name**, so the heading matches what designers find in
   the assets panel.

   **Family:** every member adds its own stacks per this table, in build order
   (`Tab`, `TabPanel`, `Tabs`). With more than one stack in `Sets`, every stack keeps its
   `sub-label` — the "None" row's removal applies only to a family of one.

   Source every inverted stack from the template's `Inverted` stack and every other stack from its
   `Primary` stack. Delete template stacks that aren't needed.

2. **Combine** the stack's variants into a `COMPONENT_SET` with `combineAsVariants()`. **First put
   the variants in grid reading order as layers in one parent** (`insertChild`), default variant
   first: Figma sets each property's option order once, at combine time, from the first layer that
   uses each value, and ignores the order of the array passed in. Reordering layers or renaming
   afterwards doesn't change it, and the Plugin API has no setter. Check
   `componentPropertyDefinitions[axis].variantOptions` right after combining. Clone the
   template set's fill, stroke (dashed, purple, variable-bound) and corner radius onto it by
   copying them from the template set — never recreate them. Put the new set **in the template
   set's place** in `Column + Box` (between `Column Labels` and `Grid`), never after `Grid`.
3. **Axes → grid.** Per `PHASE-2-PROPOSE.md` step 2: `state` is the column axis (`size` only when
   there is no `state` axis), followed by one column per component-state variant (`disabled`, `loading`, …,
   `PHASE-2-PROPOSE.md` → "Component-state columns"); every other axis is a row, nested outer→inner by ascending option count (ties: prop declaration order).
   Order the options within each axis per `conventions/component-set-rendering.md` → "Option and
   axis ordering" — code default first (top-left cell = default variant), then smallest left/top,
   largest right/bottom.
4. **Fixed cell grid, not Figma's native arrangement.** Cell = the largest variant in the whole set
   **plus 16px on every side** (width from the widest variant, height from the tallest). One
   uniform cell size. Centre each variant in its cell by computed x/y, then resize the set to
   cols × rows cells. Order the variant layers in grid reading order — rows top→bottom, then
   columns left→right (`insertChild`) — because Figma's variant picker lists options in layer
   order. **Lay out the grid after the component properties are added and bound** (`show <name>`
   booleans, swaps, text properties): binding a layer's `visible` or a text default changes the
   variant's width, so variants placed before stay off-centre. Changing a text property's default
   later (e.g. `Button` → `Label`) needs the variants re-centred (seen on `ds-button`: up to 6px),
   **and** the Anatomy (Phase 7) and Measurements (Phase 8) drawings redrawn: their instances show
   the default text, so they change size while every marker stays where it was placed (seen on
   `ds-button` and `ds-spinner`, 20. and 23.11.2026). The same goes for any later change that
   resizes the default variant.
   **Taller than the `Documentation` column:** the cloned `Component Sets` column is `FILL`
   height and clips anything below it. Set it to `layoutSizingVertical = 'HUG'` (seen on
   `ds-input`, 120 variants: the lower 9 row dividers reported no render bounds). Only then:
   on a frame whose `Documentation` column is taller, `HUG` cuts the column's background panel
   short, so keep `FILL` (the template stays `FILL`). **Width:** `Component Sets` and `body` hug
   their content (template, 18.11.2026), so the column is as wide as the widest stack and the
   header follows; `Documentation` stays fixed at 764 (its sections fill it).
5. **Every set is labeled — no axis count is exempt, not even a single-axis set.** With no row axis
   (e.g. a lone `size` axis) there are just `Column Labels` and no `Row Labels`.
6. **Labels and grid lines, cloned from template prototypes** — a `Column Labels` text, a
   `lane-<axis>` text, a `bracket-<n>`, a `divider-row-<n>` / `divider-col-<n>`. Name every
   column/row axis and option outside the set. Label text repeats the property value exactly
   (`base`, `sm`, `none`, `leading`) — never title-cased, abbreviated or reworded.
   - **`Column Labels`:** keep the cloned strip as is. Centre the axis name on the set and each
     value text on its column; `Column Labels` width = set width. With component-state columns,
     centre `state` on the interaction-state columns only, and label each component-state column with its prop name
     (`disabled`, `loading`) on the value line.
   - **`Row Labels`: one lane (`lane-<axis>`) per row axis**, outer→inner, left→right. Lane width =
     longest text in the lane, axis name included. Labels are left-aligned in their lane and
     vertically centred on the rows they cover; the axis name sits at the lane's left edge, on the
     same line as the column values. Every lane but the innermost is followed by 8px, its brackets
     (the cloned bracket's own width), 8px. Each bracket spans its group's rows minus 8px at both
     ends. `Row Labels` width = sum of the lanes, height = `Column + Box` height. One row axis →
     one lane, no bracket.
   - **`Grid`:** the dividers are **children of this stack's own `Grid` frame** (the set's sibling
     inside `Column + Box`), which covers the set and sits above it in layer order.
     1. Keep one `divider-col` and one `divider-row` from the cloned template as prototypes and
        delete every other divider in this `Grid` — the clone carries the template example's
        count, not this set's.
     2. Clone exactly `cols − 1` × `divider-col-<n>` and `rows − 1` × `divider-row-<n>` from the
        prototypes, each on its cell boundary and spanning the full set height (col) or width
        (row); then delete the prototypes. Change **only length and position** — keep everything
        else from the prototype: type, thickness, fills, strokes, stroke weights, `dashPattern`
        (today `divider-col` is a `RECTANGLE`, 0.01 wide, `strokeLeftWeight` 2, dashed;
        `divider-row` is a `LINE`, stroke 2, dashed). Never use a rotated `LINE` (see
        `conventions/component-set-rendering.md` → "Sizing and layout mechanics").
     3. Read back from **this `Grid` node's `children`** — never a name search across the page:
        every documentation frame (and the template) has nodes named `divider-col-1` etc. Confirm
        the count, that each divider's styling matches the prototype, a non-empty
        `absoluteRenderBounds` on every `divider-row` (`divider-col` reports `null` even when it
        renders — check it on a screenshot), and the **layer order**: `Grid` comes after the set in
        `Column + Box` (`Column Labels`, set, `Grid`), so it draws on top. A `Grid` below the set is
        covered by the set's fill and every divider disappears.

### Special case — asset components

**Asset components** (open-ended content prop such as icon `name`, later brand
icons): build the wrapper `COMPONENT_SET` + Instance Swap library per
`conventions/content-selection-and-mitigations.md`, and show the wrapper set in the labeled `Sets`
stack as usual. These components also get a "🖼️ \<Plural noun\> names" browsing section for the
content axis. The template has no placeholder for it: insert a `Section` instance (`Flat`) last
in the `Documentation` column, after Measurements, set its nested `Title` to `kind=names`, set
`layoutSizingHorizontal = 'FILL'`, and change the `Title` instance's text to `🖼️ <Plural noun>
names` (`🖼️ Icon names`). Never detach it. The slot's content isn't defined yet: on the first
asset component, **stop and ask the user** how it should look before building it, then record the
answer here.

### Hard rules

Check before asking for approval: default variant in the top-left cell and first
in layer order · `state` on the column axis · remaining options ordered per convention · every
property name and option value lowercase, every set name PascalCase and every `sub-label` equal
to its set name per `PHASE-2-PROPOSE.md` → "Naming" · fixed uniform cell grid · dashed outer stroke
**and** inner dashed grid lines — per set `(cols − 1) + (rows − 1)` dividers, styled like the prototypes, `Grid` above the set · outside labels naming every axis and option · variant layers in
grid reading order · every consumer-authored text bound to its text property on every variant ·
no Figma default layer names · no styling literal written by this skill.

## Text properties

Every `figmaPropertyType: text` prop from the mapping file becomes a `TEXT` component property
(`PHASE-2-PROPOSE.md` → mapping table and "Naming").

1. After `combineAsVariants()`, add them on the set **in `propertyOrder:`** (see "Property
   order" below):
   `set.addComponentProperty('<name>', 'TEXT', '<Sentence case default>')`. Store the returned key
   (it comes back suffixed, `label#123:4`) and use it for every reference and `setProperties`.
2. On **every** variant, set `textNode.componentPropertyReferences = { characters: key }` on the
   matching node. A node can carry both `characters` and `visible` references (text property +
   `show <name>`). Mechanics: `conventions/build-mechanics.md` → "Text properties".
3. **Two nodes for one part** (mapping table, "One node, two props" rows): build both nodes in
   every variant. With the `filled` axis, set each node's `visible` statically per variant
   (`filled=false` → placeholder node, `filled=true` → value node). With an existing axis
   deciding (`color=invalid`), the `show <name>` boolean binds only to the default node
   (`description`); the node that option stands for (`invalid text`, with its fixed icon) is
   always visible there, because the option already means that text is set.
   - **Wrapping a text node in a new frame** (e.g. `label` + generated `optional`): keep the text
     `FILL` with `textAutoResize = 'HEIGHT'` so it still wraps like code. Next to a second node in
     a horizontal row, use `HUG` + `maxWidth` (row width − the other node), since Figma can't flow
     two text nodes inline.
4. **Nested non-slot DS instance whose text the parent passes in:** set `isExposedInstance = true`
   on it in every variant. Never on an icon slot, never on a child whose text properties the
   parent's code doesn't set.
5. **Slot default fills** (`conventions/families.md` §4, e.g. 3 × `Tab`): set their text with
   `instance.setProperties({ [key]: 'Tab 1' })`, never by editing `characters`.
6. Generated text stays a plain text node with no reference.

## Slots

Every `slots:` entry becomes one native `SLOT` component property on the set, shared by every
variant (mechanics: `conventions/build-mechanics.md` → "Slots").

1. After `combineAsVariants()`, add the properties on the set **in `propertyOrder:`**, each
   slot's `show` boolean first, then the slot (`show start`, `start`, `show end`, `end`; see
   "Property order" below).
   - **Open slot only:** `set.addComponentProperty('show <figmaSlot>', 'BOOLEAN', false)`. An
     empty Figma slot keeps a size and takes the part's gap; an empty code slot takes no space,
     so the slot is hidden until a designer turns it on.
   - Then `set.addComponentProperty('<figmaSlot>', 'SLOT', '')`. Store the returned keys. Set the
     preferred instances with
     `set.editComponentProperty(key, { preferredValues: [{ type: 'COMPONENT_SET', key }] })`, in
     the mapping file's order.
2. On **every** variant, add an empty frame named after the slot at its code position inside the
   part (`start` first in `control`, `end` after the value / placeholder text, before a loading
   spinner): horizontal auto-layout, centered, no fill, `resize` to the main content's size
   (16 × 16 for an icon), then `HUG` both ways, so a shown but empty slot keeps that size. Bind it:
   `frame.componentPropertyReferences = { slotContentId: key, visible: showKey }` (`visible` only
   for an open slot). It turns into a `SLOT` node. The part's own gap and padding space it — the
   skill writes no spacing here.
3. Default fill: the confirmed `defaultFill` (family slots), or empty for an open slot. An
   **open content slot that holds body content** (`ds-accordion`, `ds-accordion-list` `content`)
   stays empty, with `show content` defaulting to `false`; the text most designs need sits
   **beside** it, as a sibling directly before the slot. It is a text node `text` (`FILL` width,
   wrapping, bound to the paragraph typography and text color tokens), bound
   `{ visible: show text, characters: text }`. Add `show text` (`true`) and `text` (`Content`)
   before `show content`. A designer then uses the text, or turns it off and fills the slot (UX
   feedback 09.12.2026: a default text inside the slot stays when content is pasted in). Fill a
   slot in an instance by `appendChild`, never with `setProperties`; turn on its `show` boolean
   first, or the slot isn't reachable.
4. Add slots before the grid layout (step 4 of "Labeled component set"), like text properties.

## Property order

Figma lists new component properties in the order they were created, and the Plugin API has no
call that reorders them or reads the panel order. So create every non-variant property (text,
boolean, instance swap, slot) in the mapping file's `propertyOrder:` for that set, in one pass,
and the panel is right from the start (`PHASE-2-PROPOSE.md` → "Naming").

A property added to an existing set lands at the end of the panel. Leave it there and hand the
reorder to the human: they drag it into place in the properties panel, which keeps every binding
and every instance override. Deleting and re-adding properties to force the order gives each one
a new key, which drops the overrides in every existing instance, so reorder by hand only. Name the
sets and the target order in the hand-off; the human confirms the result in the panel
(`PHASE-4-VALIDATE.md` step 3a).

## Interactions

When the set has a `state` axis, wire the interaction states as prototype reactions on the
variants (`setReactionsAsync`), so an instance reacts like the code in prototypes. Per row (every
other axis fixed), once for the group with every component state `false` and once per
interactive component state's group (its `true` variants, e.g. `invalid=true`):

| From variant    | Trigger                     | To             |
| --------------- | --------------------------- | -------------- |
| `state=default` | `ON_HOVER` (while hovering) | `state=hover`  |
| `state=default` | `ON_PRESS` (while pressing) | `state=active` |
| `state=hover`   | `ON_PRESS` (while pressing) | `state=active` |

- Action: `{ type: 'NODE', destinationId: <target variant id>, navigation: 'CHANGE_TO',
transition: null }` (instant). Both triggers revert by themselves on mouse-leave / release — no
  return reactions.
- Only the options the component has: no `hover` → no hover reaction; no `active` → no press
  reaction.
- **No reactions** on `state=active`, and on every blocked component state's `true`
  variant (`disabled` doesn't react in code). Reactions stay inside their group: `invalid=true`
  hover goes to `invalid=true` active, never to the `invalid=false` one.
- A CSS `transition` in code is not copied into Figma — note it in the mapping file.
- Set reactions after the grid is final (variants recreated later lose them).
- If `setReactionsAsync` / `node.reactions` throws `no such property` (the MCP runtime did
  08–09.12.2026), retry once. Still failing → skip the wiring, mark 4e `blocked`, note it in
  `<name>.figma.md`, and wire the reactions in a later run.

## Variations

The second section of the `Documentation` column, right after Copy me, holds two kinds of entry,
so Phase 4 can check them against the visual test snapshots:

- **Set defaults — one copyable instance of every other set.** Copy me holds the owner's default
  only, so each further set a designer places on its own shows its default variant here, as the
  first entry of its card (caption `default`, no property set). Covered: every top-level split
  except an `…Inverted` or `…Vertical` twin (`CheckboxTile`, `RadioTile`, `BrandIconButton`), and
  every **wrapping** sub-component set (`CheckboxGroup`, `RadioGroup`). Not covered: the owner's
  default set (that is Copy me), `…Inverted` / `…Vertical` sets, and **contained** sub-components
  (`Step` in `Steps`, `Tab` in `Tabs`, a list `Item`), which a designer uses only inside the owner.
  Decided 17.12.2026 after a Figma review comment (no copyable CheckboxTile).
- **Variations — every `show <name>` layer turned on**, per covered set (PHASE-1 step 4a).

Built from the mapping file's confirmed `variations:`, after the labeled sets and their text
properties, booleans and reactions are final.

1. Find the cloned frame's `Section` whose `Title` is `kind=variations`. 🛑 **Hard stop** if it's
   missing — never build the chrome.
2. **Empty `variations:`** (one set, or only excluded sets, and no `show` boolean defaulting to
   `false` anywhere in the family): delete the placeholder and skip the rest.
3. **One nested `Default` `Preview` per covered set**, in build order: clone the template's
   `Preview` (with its `variations-set` card) for each set, delete the unused ones, set
   `layoutSizingHorizontal = 'FILL'` on each (`conventions/document-sections.md` → "Sizing"). Set
   the card's `title` to the set name.
4. **One `entry` per entry in `variations:`**, the set default first: clone the card's first
   `entry`, delete the unused ones. Replace its `Component` with `variant.createInstance()` of
   the set's default variant, named after the set, then `setProperties` with the entry's `props`
   (booleans and dependent-axis options; none for the set default) — nothing else. Never place a
   variant node, never `detachInstance()`. Set `caption` to the entry's caption (`default`,
   `show label · bottom`, `all on`). A set whose `measurements.behavior` is `width: fill` gets its
   instance `layoutSizingHorizontal = 'FILL'`, as in Copy me (`PHASE-6-DOCUMENT-COPY-ME.md`), and
   so do that card's `entries` and `entry` frames: they hug by default, and a FILL instance in a
   hugging parent collapses (CheckboxTile rendered 42 px wide until both were FILL, 17.12.2026).
5. Fixes found later go on the master variant, never on these instances
   (`PHASE-5-REPAIR.md`).

## Output

- The full component set(s), inside the component's own documentation frame
  (`body` › `Component Sets` › `Sets`)
- The resulting Figma component

## Completion Criteria

- The default variant was confirmed by the user in Figma before the rest of the component set
  was fanned out.
- The finished labeled component set(s) satisfy the hard rules above and were approved by the user
  in Figma before Phase 4 (an isolated run: the approval is the playbook gate after the dispatch).
- Every styled value is bound to a Foundation library variable — never a literal, never a local
  variable of the component file — except the documented `lineHeight` / `textDecoration` /
  `textCase` exceptions (resolved value, intentionally unbound). `letterSpacing` is bound to its
  `Alias/Text/LetterSpacing/*` FLOAT.
- Every `device:` responsive binding is bound to its Foundation `<path>/Device` routing variable,
  never directly to one of the three per-breakpoint variables; no variable was created.
- `sets:` (every set, default first), `figmaPage` and `figmaDocFrameNodeId` are written back into
  every family member's mapping file.
- The Variations section holds one `Preview` per covered set, its set-default instance first where
  one is due, and one instance per confirmed variation (or its placeholder was deleted), and its
  node ids are in `variations:`.
- Every `slots:` entry is a native `SLOT` on every variant, with its preferred instances and
  default fill.
- For a family: every sub-component set was built before the sets that instantiate it, each with
  its own confirmed first variant; every `drivenBy` prop matches its owner variant.

## Next Phase

Proceed to [`PHASE-4-VALIDATE.md`](PHASE-4-VALIDATE.md) once the full component set is built, the
category page exists, and the mapping-file fields are written back.

A variation whose `variations:` entry says `snapshot: missing` (or whose
`*-Desktop-Chrome-linux.png` does not exist yet) does not stop the run: name the missing cases in
the hand-back, and Phase 4 marks that variation's 6e check `n/a`. Adding the case to
`test/<name>.visual.html` is a code finding from `ds-figma-plan`; the snapshot comes from
`/update-screenshots` in CI.
