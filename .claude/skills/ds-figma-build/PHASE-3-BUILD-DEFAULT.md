# Phase 3a — Build the default variant

## Objective

Clone the component's documentation frame, fill its header and build **the default variant only**,
bound to Foundation variables, for the human to approve before anything is fanned out. The rest of
the set is [`PHASE-3-BUILD-SET.md`](PHASE-3-BUILD-SET.md). The `## Binding rules` below apply to
every variant, so the set build reads them too.

## Inputs

- The confirmed `<name>.figma.md` — variant grouping and grid sketch from Phase 2.
- `figma.config.json`'s `componentLibraryFileKey` and `foundationLibraryFileKey`.
- The component's name, category folder, JSDoc lead, and `packages/core/package.json` `version`.
- Every Foundation variable name from Phase 1 (`tokens:` list) and every nested DS component's
  Figma component key (Phase 1, step 4).

## References

- `figma-use` skill — mandatory before any `use_figma` call.
- The Figma page **`🗂️ Template / Category`** in the library file — the only source of page and
  documentation-frame styling (see
  [`conventions/documentation-frame.md`](conventions/documentation-frame.md)). This skill holds no
  layout, spacing, colour or font values for it.

## Instructions

**Family** (`conventions/families.md` §2, §4, §7): step 2 runs once, for the owner. Step 3 runs
**per set, in build order** — contained sub-components → owner → wrapping sub-components — each
set getting its own first-variant checkpoint (step 4), all stacks in the owner's one `Sets` frame.
In an isolated `figma default` dispatch, build the default variant of every set in build order
inside `review`, then end the dispatch at step 4: the playbook gate confirms them together.

1. Load `figma-use` (mandatory before any `use_figma` call) and create a session against
   `figma.config.json`'s `componentLibraryFileKey`.
2. **Find or create the component's shared category page and its documentation frame**, per
   [`conventions/documentation-frame.md`](conventions/documentation-frame.md) → "Category pages"
   and "Documentation frame header" — never create a page named after the component itself.
3. Build **the default variant first** (every variant property at its code default,
   `state=default`). **Create it directly inside this
   component's own documentation frame on the category page**, in a temporary `review` frame:
   the parent is `<Component> Documentation` › `body` › `Component Sets` › `Sets` › `review`
   (from step 2). Never build it on a scratch page, at the page root, or off-canvas and move it in
   later. Set up the review frame first, then wire up the variant:
   - **Hide every template example stack** in `Sets` (`Primary`, `Inverted`) with
     `visible = false`. Don't delete them: the fan-out clones their prototypes.
   - **Insert a plain structural frame named `review`** as the first child of `Sets`:
     `fills = []`, `layoutMode = 'VERTICAL'`, both axes `HUG`, no padding, gap or stroke. The
     default variant is its only child, so the link you send shows nothing else.
   - The component's shape/layout. Width follows this set's `measurements.behavior` entry
     (`conventions/measurements.md` → "Behavior probe"): `width: fill` → root `FIXED` at the
     representation width, height `HUG`, wrapping text `FILL` + `textAutoResize = 'HEIGHT'`;
     `width: hug` + `overflow: wrap` → root `FIXED` at the default content width, the same text
     setup; a stacking group variant → `control`, items slot and items `FILL`. Every split set's
     default variant reads its own entry.
   - Every value bound per [Binding rules](#binding-rules) below.
4. **Stop and have the user confirm this one variant directly in Figma** — give them the link to
   the `review` frame (`https://www.figma.com/design/<fileKey>?node-id=<id>`) and wait. Don't send a screenshot as
   the checkpoint. This catches a structural mistake (wrong variable bound, wrong nested
   instance) once, before it's replicated across the whole component set. List the text
   properties it carries, so the user can try them from the right panel.
   **Isolated run** (`ds-figma-build/SKILL.md` → "Isolated run"): write the checkpoint line and
   the `review` frame link to `<name>.figma.md`, put the link in the hand-back and end the
   dispatch here; the playbook gate **approve the default variant** is the confirmation.

## Binding rules

Every variant — the default one here and every fanned-out one — follows these.

- Every styled value bound to its Foundation variable from Phase 1 (never a literal).
  **Import by key, then bind** — `figma.variables.importVariableByKeyAsync(key)` with the key
  recorded for the `figmaVariable` name in Phase 1 (Foundation hits only,
  `conventions/tokens-and-props.md` → "Binding Foundation variables"). Never bind to a
  variable of the component file's own local collections, and never by an id from
  `Base.tokens.json`.
- **Create every bound paint from the variable's resolved value** —
  `variable.resolveForConsumer(node).value`, alpha included — **before**
  `setBoundVariableForPaint`. Never a placeholder colour: the master keeps rendering the
  placeholder even though the binding is correct (e.g. a transparent background shows as solid
  black). See `conventions/build-mechanics.md` → "Color and paint".
- Every nested component as an **instance of the existing Figma component** resolved in
  Phase 1, step 4 — never redrawn from scratch. **Icon slots** (nested `ds-icon` /
  `ds-brand-icon`) get an `INSTANCE_SWAP` property with preferred values and the glyph library
  component nested directly (no Icon wrapper, no question to the user), per `conventions/content-selection-and-mitigations.md` → "Icon slots in a parent
  component". Bind the glyph's vector fill on every variant to the slot's `colorSource` entry
  for that variant's state.
- Every text node for consumer-authored text, with its sentence-case default characters and
  its tokens; the text properties themselves come after combining, per
  `PHASE-3-BUILD-SET.md` → "Text properties".
- **No Figma default layer names** (`Frame 1`, `Line`, `Ellipse`, `Vector`, `Group 1`). Name
  built layers after their part (`icon`, `label`, `track`); cloned layers keep their template
  name.

### Text property bindings

What the Plugin API can and can't bind (tested 04.11.2026):

| Property         | Figma variable                                    | Bind?                                                     |
| ---------------- | ------------------------------------------------- | --------------------------------------------------------- |
| `letterSpacing`  | `Alias/Text/LetterSpacing/*` — FLOAT              | Yes, `setRangeBoundVariable`. Applies as `PIXELS`.        |
| `lineHeight`     | `Alias/Text/LineHeight/*` — STRING (`"150%"`)     | No: "variable of resolved type 'STRING' cannot be bound". |
| `textDecoration` | `Alias/Text/TextDecoration/*` — STRING (`"NONE"`) | No: not a bindable text field.                            |
| `letterSpacing`  | `…/Typo/LetterSpacing` — STRING (`"0%"`)          | No: STRING variable. Don't use it, see below.             |
| `textCase`       | `…/Typo/TextTransform` — STRING (`"ORIGINAL"`)    | No: not a bindable text field.                            |

**`letterSpacing`: bind the Alias FLOAT the typography token references.** Every typography
token's `letterSpacing` in `Base.tokens.json` is a reference to `🔗 Alias/🔤 Text/LetterSpacing/Text`
or `…/Heading` — read which one, and bind that Figma variable with `setRangeBoundVariable`.
It's the same token the code uses, not a substitute. The STRING `…/Typo/LetterSpacing` is a
copy the token sync computes (rem → px ÷ the token's desktop font size), exact only at the
desktop size ([ADR-0035](../../../docs/adr/0035-typography-letter-spacing-text-decoration-text-transform.md)),
so never use it. The FLOAT is rem × 16 (`scripts/figma-sync/lib/figma-value.mjs`), and code's
`rem` letter-spacing doesn't scale with font size, so the `PIXELS` binding matches code at every
size and follows any token change on the next sync. Text with no typography token (inherited
in code) binds the system default `🔗 Alias/🔤 Text/LetterSpacing/Text` (`PHASE-1-ANALYZE.md`).
Record the Alias variable as the `figmaVariable` in `<name>.figma.md`'s tokens list. In
general, bind the variable the code's token actually resolves through — never a different
token that just happens to have the same value.

For every other property that cannot be bound: read the imported variable's value with
`variable.resolveForConsumer(node).value`, then set it as a **literal, unbound** value —
`lineHeight = { unit: 'PERCENT', value: parseFloat("150%") }`, `textDecoration = "NONE"`,
`textCase = "ORIGINAL"`. Record each in `<name>.figma.md`'s tokens list with its
`figmaVariable` and as an exception (resolved but intentionally unbound, with the reason), not
as a hard stop — the token exists and its value is applied, it's just not a live binding.

- **Binding `fontFamily`/`lineHeight` on an empty text node doesn't survive setting
  `characters` afterward** — text styling is per character-range, so writing new characters
  resets any binding applied while the node was empty. Set `characters` (and load whatever
  font that content needs) **before** calling `setRangeBoundVariable` for text properties, not
  after.
- **Font-loading gotcha:** binding `fontFamily` to an Alias text-family variable (e.g.
  resolving to `Baloise Create Text`) changes the node's effective font. Any further text
  property write on that node then requires that exact font to be loaded first
  (`figma.loadFontAsync`), even if a different font (e.g. Inter) was loaded earlier in the
  same script — load the _resolved_ font family, not just a default.

### Responsive bindings

**Responsive (`device:`) bindings.** For every entry in `<name>.figma.md`'s `device:` section
(from Phase 1 step 5a), import the routing variable `<path>/Device` from Foundation's
`Design Responsive Tokens` by key and bind the node's property (height / width / padding /
gap / whatever `device:` recorded) to it **once** — never to one of the three
per-breakpoint variables. The file's Mobile / Tablet / Desktop mode switcher then changes the
rendered value natively; don't create a `device` variant property or separate instances per
breakpoint. Before binding, check its three mode values resolve to the per-breakpoint
variables recorded in `device:`; a mismatch is a hard stop. **Never create a variable** —
a missing routing variable was already listed in Phase 1 (stop and list); if one is missing
at build time, stop and list it the same way.

## Output

- The component's shared category page (`Core / <Category>`) with its documentation frame
  (`<Component> Documentation`) cloned from the template and its `Header` filled
- The default variant of each set, alone in its `review` frame in `Sets`, every template stack
  hidden

## Completion Criteria

- The category page and the component's documentation frame exist, cloned from
  `🗂️ Template / Category` (no styling values written by this skill), with the header filled,
  `review-status` at `status=review` and all three links hyperlinked.
- Every styled value of the default variant follows the [Binding rules](#binding-rules).
- The user confirmed the default variant in Figma (an isolated run: the playbook gate did).

## Next Phase

Proceed to [`PHASE-3-BUILD-SET.md`](PHASE-3-BUILD-SET.md) once the default variant is confirmed.
