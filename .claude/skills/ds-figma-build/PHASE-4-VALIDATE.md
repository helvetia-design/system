# Phase 4 — Validate

## Objective

Verify the built Figma component set against the confirmed mapping file `<name>.figma.md` and the template.

## Inputs

- The confirmed `<name>.figma.md` — variant grouping and grid sketch from Phase 2.
- `figma.config.json`'s `componentLibraryFileKey`.
- The component's name, category folder, JSDoc lead, and `packages/core/package.json` `version`.
- Every Foundation variable name from Phase 1 (`tokens:` list) and every nested DS component's
  Figma component key (Phase 1, step 4).
- The component's visual test: `test/<name>.visual.html` and the `*-Desktop-Chrome-linux.png`
  snapshots in `test/<name>.visual.play.ts-snapshots/`.

## References

- The Figma page **`🗂️ Template / Category`** in the library file — the only source of page and
  documentation-frame styling (see [`conventions/documentation-frame.md`](conventions/documentation-frame.md)). This skill holds no layout,
  spacing, colour or font values for it.

## Instructions

**Family** (`conventions/families.md` §2): run steps 1 and 3–7 per member's mapping file, one
`<name>.figma-validation.md` each; step 2 (header) only for the owner. The family verdict is the
worst of all reports (`fail` > `blocked` > `pass`) and decides [Next Phase](#next-phase).

0. **Run the check scripts**, and copy their rows into the report unchanged — never edit a
   script's verdict by hand. The steps below cover what the scripts don't; skip a sub-check only
   when a script row covers it, and say which row.
   - Now, before any Figma call: `node .claude/skills/ds-figma-build/scripts/check-mapping-coverage.mjs <name>`
     — code vs. mapping file: family members and their mapping files, every `@Prop()` and `@part`
     covered (a grouped entry lists its names in `props:`; names only in a `note` don't count), the
     YAML parses, no `focus` state, text defaults per the naming rule. No Figma access.
   - **After step 1** (it needs `figma-use` and the session): `node
.claude/skills/ds-figma-build/scripts/figma-check-set.mjs <name>` prints read-only
     `use_figma` code (minified; `--readable` prints the commented source for debugging); pass it
     as `code` unchanged. It checks every set of the family (the owner's
     and every sub-component's mapping file), per set: axes and options, every variant combination
     (blocked / interactive), text properties (default, binding on every variant), reactions
     (`blocked` when `node.reactions` can't be read — 4e), paint bindings to library variables,
     numeric bindings, conditional layers (`figmaCheck:` in the mapping file — a layer that
     exists only in some variants, e.g. `tooltip-anchor`, needs an entry there, or it isn't
     checked). `review` rows (unbound numbers) are a `fail` unless the
     mapping file's `tokens:` lists that value as `bind: false`. Sets of one mapping file with
     different variant props (rule 1 split) declare `axes:` per set — see
     `examples/mapping-file-format.md` → "`axes` on a set entry".
   - **Not covered by the scripts** (do them by hand): glyph colors inside nested instances (4c,
     via temporary instances), the header (2), layout against the template (5) and snapshots (6).
1. Load `figma-use` (mandatory before any `use_figma` call; all calls in this phase are read-only,
   except the temporary instances in step 4c)
   and create a session against `figma.config.json`'s `componentLibraryFileKey`. **Locate the
   nodes** by the mapping-file fields Phase 3 wrote (`sets:` → each `figmaMasterNodeId`,
   `figmaDocFrameNodeId`, `figmaPage`, `variations:` → `figmaSectionNodeId` and each entry's
   `nodeId`). If a node is missing, mark every check on it `fail` (`node not found`).
2. **Check the documentation frame header** against `conventions/documentation-frame.md` → "Documentation frame
   header": `kicker` reads `Core / <Category>` (breadcrumb only, no component name), `component`
   matches the component's real name, `lead` matches the component's JSDoc lead paragraph verbatim,
   `review-status` is `status=review` (never `status=approved`), the `VERSION` row reads
   `v<packages/core/package.json version>`, the `LAST UPDATED` row is a `DD.MM.YYYY` date equal to
   the last Phase 3/5 run that wrote the frame, and all three links (`link-storybook`, `link-toky`,
   `link-github`) carry the correct, non-blank hyperlink per that section's URL rules.
3. **Check the prop/state mapping against the confirmed `<name>.figma.md`** from Phase 2:
   a. Every prop and state listed there is present on the built component set(s) — nothing
   dropped, nothing extra. Every name in `componentPropertyDefinitions`, every variant option
   value is lowercase with spaces, every set name is flat PascalCase with the default set bare,
   and every `sub-label` equals its set name, per `PHASE-2-PROPOSE.md` → "Naming"
   (list each wrong name). Same layers/different token → a variant property on the
   `COMPONENT_SET`, never a shared "style" variant. `state` holds interaction states only; every
   component-state prop (`disabled`, `loading`, `invalid`, …) is its own `false` / `true` variant — a
   `disabled` / `loading` option inside `state` is a `fail`. A blocked one (`interactive: false`)
   has `true` only on `state=default`; an interactive one has `true` on every interaction state.
   **Text properties** (`PHASE-3-BUILD-SET.md` → "Text properties"): every `figmaPropertyType: text`
   prop exists as a `TEXT` property with the agreed name and sentence-case default, created in
   render order. Check the default against the rule itself (the property name in sentence case,
   `PHASE-2-PROPOSE.md` → "Naming"), not only against the mapping file: a mapping default that
   breaks the rule is a `fail` too (seen on `ds-button`, 20.11.2026: `Button` instead of `Label`).
   Every TEXT property is bound (`componentPropertyReferences.characters`) on every variant where
   its node exists. No consumer-authored text node is left unbound; no generated text is bound.
   Report found vs. expected bindings per property.
   **Property order** (manual): the Plugin API does not expose the panel order.
   `componentPropertyDefinitions` returns keys sorted by creation id, whatever the human dragged.
   So report each set's `propertyOrder:` from the mapping file as the target and ask the human to
   confirm it in the properties panel. Record the check as `blocked` until they confirm, and never
   as `pass` from the key order. Phase 5 does not repair it: the human drags the properties into
   place (`PHASE-3-BUILD-SET.md` → "Property order").
   b. **Top-level splits** — walk `PHASE-2-PROPOSE.md` → "Top-level splits" in order, per prop:
   1. Different layers/structure per option → one `COMPONENT_SET` per option, not a variant
      property.
   2. Inverted axis → separate `<Component>` and `<Component>Inverted` sets.
   3. Over-500 split → the split axis and set names match the mitigation recorded in
      `<name>.figma.md`, and every set has ≤500 variants (count the real children).

   c. No set exists without one of these three rules behind it, and the number and names of the
   sets match `<name>.figma.md`. Flag any prop/state that was merged, split, or skipped
   differently than the confirmed mapping file.

4. **Check token and nested-component bindings** on every variant:
   a. Every fill, stroke, spacing, radius, size and text style is bound to a variable from the
   Phase 1 `tokens:` list — no hardcoded value, no variable outside that list. Compare by name:
   every bound variable is a Foundation library variable (`remote: true`) whose name is in the
   list; a binding to a local variable of the component file is a `fail`. **Every bound
   paint's stored colour and opacity equal the variable's resolved value for that node**
   (`variable.resolveForConsumer(node).value`, alpha included); a mismatch is a `fail` even when
   the binding itself is correct (see `conventions/build-mechanics.md` → "Color and paint").
   **Exception:** `lineHeight`, `textDecoration` and `textCase` are literals by design (see
   `PHASE-3-BUILD-DEFAULT.md` → "Text property bindings"), not a `fail`. `letterSpacing` is no exception:
   an unbound one, or one bound to anything but the `Alias/Text/LetterSpacing/*` its typography
   token references, is a `fail`. Check that the literal equals the variable's resolved value and that the exception is
   recorded in `<name>.figma.md`.
   b. Every nested instance except icon slots (see c) has a main component key matching the Phase 1 key for that DS component —
   no detached instance, no local copy. Sub-component instances match the key the
   sub-component's own mapping file recorded in Phase 3 (the `…Inverted` set inside an
   `…Inverted` owner set). A nested non-slot instance whose text the parent passes in has
   `isExposedInstance = true`; every other nested instance and every icon slot has `false`.
   d. Every `slots:` entry is a native `SLOT` on every variant, at its recorded position in its
   part, with the recorded preferred instances and the confirmed default fill (count, non-default
   props, text; empty for an open slot). **Family only:** every `drivenBy` prop on every
   sub-component instance matches the owner variant it sits in (e.g. every `Tab` inside
   `Tabs vertical=true` has `vertical=true`).
   c. Every icon slot and fixed icon (`conventions/content-selection-and-mitigations.md` → "Fixed icons": same checks, minus the swap property and preferred values) from the mapping file is a directly nested glyph library instance (no Icon wrapper); every icon slot has its `INSTANCE_SWAP` property (lowercase name,
   bound on every variant), the right `preferredValues` (icon library, plus brand-icon library
   where applicable), and no exposed nested instance properties. The glyph's size and vector fill
   match code on **every variant and state**: the fill's bound variable (by name) equals the slot's
   `colorSource` entry for that state. An unbound fill is a `fail` even when it looks right — the
   glyphs default to navy, which matches navy parents by accident.
   **Hidden icons:** a layer hidden in the main component (a `show` boolean that defaults to
   false) returns no children, so read it on a temporary instance instead: per variant,
   `createInstance()`, `setProperties` with every `show` boolean of an icon slot set to `true`,
   read the glyph, `remove()`. A fresh instance has no overrides, so it shows the main
   component's bindings. Create and remove them in the same script, off-canvas, and return
   "created N, removed N"; never change the main component (e.g. the boolean's default) instead.
   Layers that are hidden without a boolean (Badge `sm`) are never shown: skip them.
   e. **Interactions** (`PHASE-3-BUILD-SET.md` → "Interactions"): every `state=default` / `state=hover`
   variant with all component states `false`, or in an interactive component state's group, has
   exactly the listed reactions (trigger type, `CHANGE_TO`, instant), each pointing at the variant
   with the same other axes (component states included) and the target `state`; every other
   variant has none. Report found vs. expected counts per set.
   A `blocked` reactions row (`node.reactions` unreadable, as 08–09.12.2026) means 4e is
   `blocked`: report it so and re-run 4e in a later run.
5. **Check the component set's layout against the template** (`🗂️ Template / Category` →
   `Labeled component set` in `PHASE-3-BUILD-SET.md`):
   a. **Outer stroke and grid dividers**, per set. Find the set's own `Grid` through its parent
   (`set.parent` → the sibling named `Grid` in the same `Column + Box`) and check only that node's
   `children` — never a name search across the page, which picks up other frames' dividers.
   - The outer dashed stroke around the whole grid exists, with stroke colour, `dashPattern` and
     weight identical to the template node.
   - **Count:** exactly `cols − 1` × `divider-col-<n>` and `rows − 1` × `divider-row-<n>`.
     Report found vs. expected for each (e.g. `divider-col: 0 / 4`).
   - **Geometry:** each divider sits on its cell boundary (±1px) and spans the full set height
     (`divider-col`) or width (`divider-row`).
   - **Layer order:** `Grid`'s index in `Column + Box` is greater than the set's (`Column
Labels`, set, `Grid`). Below the set, the set's fill covers every divider.
   - **Renders:** each is `visible` with opacity > 0. `divider-row` (`LINE`) also has a non-empty
     `absoluteRenderBounds` — a rotated `LINE` can report correct values and still not render (see
     `conventions/component-set-rendering.md`). `divider-col` (a 0.01-wide `RECTANGLE` drawn by its
     left stroke) reports `null` even when it renders, the template's own prototype included: its
     render is checked on the screenshot in step 6b instead.
   - **Styling:** type, width/height on the thin axis, fills, strokes, stroke weights
     (incl. `strokeLeftWeight`) and `dashPattern` identical to the template prototype — quote
     both values.
     Any miss is a `fail`; styling alone never passes this check.
     b. Every column and row label is present and centred within ±1px: column values centred on
     their column, the column axis name centred on the set, row values vertically centred on the
     rows they cover, and the row axis name on the lane's left edge, on the same line as the column
     values.
     c. **Ordering** per `conventions/component-set-rendering.md` → "Option and axis ordering": the
     top-left cell and the first variant layer is the default variant (every axis at its code
     default), `state` is the column axis when the component has one (without `state`, either placement
     of `size` passes), and every
     axis's remaining options follow canonical order.
     d. **Inverted background:** every `…Inverted` stack sits on a dark background cloned from the
     template's `Inverted` stack — same fill and variable binding as that template node (the dark
     `Alias/Surface/Primary`). A light or missing background is a
     `fail`.
     **Checkpoint leftovers** (`PHASE-3-BUILD-DEFAULT.md` step 3, `PHASE-3-BUILD-SET.md` step 1): no `review` frame is left in `Sets`,
     and every stack, label, bracket and divider in `Sets` is `visible`. A leftover `review` frame
     or a hidden node is a `fail`.
     e. **Variations structure** (`PHASE-3-BUILD-SET.md` → "Variations"): the `kind=variations`
     `Section` comes right after the `kind=copy-me` section in the `Documentation` column, with one `Preview` per covered set (none
     for an `…Inverted` set) and one instance per expected entry: the set-default entry first
     (`default`, no property changed) on every set that needs one, then each variation. Each instance's
     `componentProperties` match its caption (booleans and dependent-axis options) and everything
     else stays at the default variant. A `width` / `height` override on a `HUG` instance is not a
     change: Figma records it as soon as a boolean resizes the instance (seen on `ds-button`). Report found vs. expected per set. Empty `variations:` (no set default and no `show`
     boolean defaulting to `false` in the family) → the placeholder is gone.
6. **Compare against the visual test snapshots** — a quick look, not a pixel diff:
   a. Read `packages/core/src/components/<category>/<name>/test/<name>.visual.html` to see which
   attributes each test case renders, and the matching `*-Desktop-Chrome-linux.png` files in
   `test/<name>.visual.play.ts-snapshots/` (one per case, e.g. `close-sizes-…`, `close-inverted-…`).
   b. Take one `get_screenshot` of each labeled set (set, labels and `Grid`) and name its node id
   in the report. Check every vertical and horizontal grid line is visible in it; a missing line
   is a `fail` even if step 5a passed.
   c. For every snapshot case, compare it with the Figma variant(s) that have the same props
   (default state): shape and silhouette, background present or not, glyph, colours (incl. the
   inverted set against the dark background), and the size relation between `size` options. Any
   visible difference is a `fail` naming the case, the variant, and what differs (e.g.
   `close-sizes: snapshot shows a navy × with no background, Figma shows a black filled circle`).
   d. Skip, and don't list as checks: states the snapshots don't show (hover, focus, active,
   disabled) and snapshot cases for props the confirmed mapping file deliberately excludes (e.g. a
   `button` mode). No snapshot folder, or no snapshot for a case → that check is `n/a`, naming the
   missing case.
   e. **Every variation**, one check each: take one `get_screenshot` per variations `Preview` and
   compare each instance with its `snapshot` case — part present, its position relative to its
   neighbor (right / bottom), gap, size relation, color. The skip in d doesn't apply here. A
   variation whose snapshot doesn't exist (`snapshot: missing`, or no PNG yet) is `n/a`, naming
   the missing case; it is a code finding from `ds-figma-plan`, not a blocker. Say whether a difference is in the
   shown part (gap, position) or in the default variant itself (size, color of the whole
   component): the latter is a set bug that every instance has (seen on `ds-spinner`: default
   `size=sm`).
   f. **Documentation drawings still fit their instances** (Anatomy, Measurements — owner only),
   one check each. Run it only when the drawing exists: on a first build `ds-figma-docs` draws them
   after this review, so 6f is `n/a` (drawings not built yet) and `ds-figma-docs` re-runs it once
   they exist. Anatomy: every marker's dot is centred on its part (marker `x` = part centre
   − 12, ±1px) and its leader ends 4px above the part's visible top (±1px), per
   `PHASE-7-DOCUMENT-ANATOMY.md` step 2; the instances are centred in `diagram-area`.
   Measurements: each drawing's instances are centred in `stage`, every text box marker equals its
   text node's bounds, and every dimension / gap / inset marker spans exactly the edges it
   measures (±1px; take the edges from the instance's layers, not from the marker). Then one
   screenshot of each, checked for markers that overlap each other. A drawing that wasn't read is
   `not verified`.
7. **Write the validation report** (see [Output](#output)).

## Rules

- MUST validate actual Figma nodes — never assume a tool operation succeeded.
- MUST quote evidence for every `pass`: the node id(s) read and the measured values (count,
  x/y, width/height, variable id, `absoluteRenderBounds`, screenshot node id). A check without
  evidence is `not verified`, never `pass`.
- MUST NOT turn a `not verified` check into `pass` (e.g. by calling it "expected"); any
  `not verified` makes the verdict `blocked`.
- MUST NOT modify Figma during validation.

## Output

`<name>.figma-validation.md` next to `<name>.figma.md`: one entry per check from steps 2–6 —
every lettered sub-check included (e.g. 4e Interactions) — with its result (`pass` / `fail` / `not verified` / `n/a`), the affected node name/id, and for each failure what was
expected vs. found — with the evidence required by [Rules](#rules). A check that wasn't run is
listed as `not verified`, never left out (seen on `ds-button`, 20.11.2026: no Interactions entry hid
missing reactions). End with an overall verdict:

- `pass` — every check passed.
- `fail` — at least one check failed.
- `blocked` — no failures, but at least one check is `not verified`.

`n/a` (nothing to check yet: a missing snapshot, drawings not built) never changes the verdict.

On a re-run, overwrite the check results but keep any existing `## Repair log` section unchanged.

## Completion Criteria

All checks pass.

## Next Phase

- `pass` → [`PHASE-6-DOCUMENT-COPY-ME.md`](PHASE-6-DOCUMENT-COPY-ME.md)
- `fail` → [`PHASE-5-REPAIR.md`](PHASE-5-REPAIR.md)
- `blocked` → stop, list the `not verified` checks and why, and ask the user how to proceed (an
  isolated run: end the dispatch and return them as the blocker).
