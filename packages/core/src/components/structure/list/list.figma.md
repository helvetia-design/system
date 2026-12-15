# list → Figma mapping

> **Status: Phase 8 built, Measurements approved by human (08.12.2026)** — Anatomy and Copy me confirmed by user. Measurements: main instance `List` (320 wide, link Item with label + description) + extra instance `List (label only)` for Min height; Sizes table 10 rows (base · lg); Behavior card `Fill ↔ · Wraps`. Phase 4 verdict `pass` (6e re-run 08.12.2026 after `da834bede`: all 10 Item variations, `List` `size=lg` and `ListInverted` / `ItemInverted` match the baselines `list-basic`, `list-label-sizes`, `list-all-parts`, `list-large`, `list-inverted`; 0 mismatches, 0 repairs, no Figma change). Earlier: Phase 3 built — all six sets, the Variations section and the node ids below are in Figma. Earlier: Phase 2 signed off (23.11.2026) — grouping in `item/item.figma.md` → "Phase 2 proposal"; ItemAccordion built from own layers (not a nested Accordion instance), `accordionMarker` / `accordionMarkerPosition` excluded, `link` and `button` kept as separate options. Snapshot cases added to `test/list.visual.html` (blocks `basic`, `accordion`); baselines need `/update-screenshots`. Earlier: draft Phase 1, 23.11.2026 — family `ds-list` (owner) + `ds-item` (contained sub-component).
> Item props, tokens, states and slots live in `item/item.figma.md`; this file holds the owner's props,
> the merged anatomy, the family measurements and the variations.
>
> **07.12.2026:** `variant="accordion"` removed from `ds-item` (#441). Mapping cleaned (anatomy, measurements, variations,
> slot). Sets and Variations preview, then the "Accordion padding Y" row of the Measurements Sizes table, were removed from Figma (07.12.2026).
>
> **07.12.2026 (human-approved cleanup, Figma):** removed the ItemAccordion Variations preview
> (`I6548:2187;2192:7515;2192:5066;6560:9148`; Variations section 2525 → 1322) and the Sizes-table row "Accordion padding
> Y" (`…;6596:4279`, not drawn). Table renumbered 1–9 (Border width 8 → 7, Text (label) 9 → 8, Text (description) 10 → 9),
> drawing leaders renumbered to match (`leader-border-width` 7, `leader-label-type` 8, `leader-description-type` 9);
> table and drawing both read 1–9. `items` slot preferred values on `List` / `ListInverted` no longer list
> `ItemAccordion` / `ItemAccordionInverted` (now `Item` / `ItemInverted` only; set keys unchanged).
> **07.12.2026 (human-approved):** deleted the `ItemAccordion` / `ItemAccordionInverted` stacks (`6559:2840`, `6560:2840`) and their sets from the Sets column. The orphaned node `6560:9122` was already gone. Screenshot of the frame checked.
> **08.12.2026 (human-requested):** marker 6 (`dim-gap-content`, Content gap 1px) moved from the right to the LEFT side
> (`side=left`, line at stage x 196, 4px tick gap to the List), its pill sits between leaders 8 and 9. To make room,
> `leader-label-type` (8) and `leader-description-type` (9) were lengthened 140 → 176 (pills now 7–8px left of pill 6),
> their dots nudged 4px apart on the text-box edge (y 73 / 107, 6px clearance to pill 6), and every stage child shifted
> +36px right so the drawing stays inside the stage (content x 32–592 of 656). Values, numbers and table unchanged.
> Checkpoint — 📏 Measurements (renumbered, marker 6 on the left) **approved by human (08.12.2026)**.
> **08.12.2026 (human-approved conventions fix, Figma):** Sizes table rows 2, 4–9 (Action icon size, Padding X, Gap,
> Content gap, Border width, Text (label), Text (description)) had one cell spanning base + lg (482 wide), against the
> PHASE-8 "no spanning cells" rule. Each is now two `FILL` cells (base x 174, lg x 421, 235 wide), with the same text, layer
> name (token) and fill binding repeated in both. Row order, numbers, drawing and other sections unchanged; checkpoint
> stays approved. Footnote (`…;6548:2441`) line 1 trimmed to "Values in px." (dropped the stale "A value spanning all
> columns applies to every size.", human-approved); line 2 and font unchanged.
>
> **08.12.2026 (human-approved, Figma — previews only):** the Variations previews `show icon` (`…6560:9297`), `show content`
> (`…6560:9304`) and `all on` (`…6560:9311`) are filled with sample content so they can be compared with the snapshots:
> icon slot = Icon `size=base` (16px) instance, glyph `IconFile` (`8492:8307`, `8492:8318`), colour as built in Icon; content
> slot = text "Additional content in the content slot" (`8492:8315`, `8492:8326`), bound to `List/Item/Text/Typo/FontFamily` +
> `FontWeight` (`#content`, item.host.scss), `Body/Font/FontSize` (16, inherited from `body`), fill `List/Item/Color/Text/Base`;
> line height 150% unbound (same as the description). **Component defaults unchanged:** every `icon` / `content` SLOT in the
> `Item` set is still empty (read back: 0 filled), so a dragged-out Item still has empty slots.
>
> **08.12.2026 (human-requested, Figma — previews only):** the label must always show in the Variations previews. On
> the preview instances `show description` (`…6560:9290`), `show icon` (`…6560:9297`) and `show content` (`…6560:9304`)
> `show label` is now on as well. Each caption follows the `show label · <prop>` convention of the label-size entries
> (`PHASE-3-BUILD-SET.md` → Variations): `show label · show description`, `show label · show icon`, `show label · show content`.
> The sample fills (`IconFile`, content text) are kept. `show label`, `all on` and `label size h1…h5` are unchanged. Row
> heights read back: 61 / 56 / 64. Component defaults unchanged (no edit to the `Item` set). The `all on` preview had a
> stale render (content line clipped at the bottom; geometry was correct). Toggling `show description` off and on
> refreshed it, with no net change. Variations section screenshot: nothing clips.
>
> **08.12.2026 (human decision, Figma — previews only):** the Item `content` slot is used **instead of** label /
> description, as in the story and `test/list.visual.html` basic Item 3 (no `label`; slot = `<h5>Item 3</h5><span>This is
a description for item</span>`), not together with them. Preview `…6560:9304`: `show label` off, `show description`
> off, `show content` on; content slot = text "Item 3" (`…;8492:8317`, renamed `heading (h5)`, Headline Bold 16 / 130%,
> bound like the label: `fontFamily`, `fontStyle`, `fontSize`, fill) + new text "This is a description for item"
> (`8498:8317`, `description text`, Text Regular 14 / 150%, bound like the description); caption back to `show content`.
> Row reads back 60px. Preview `…6560:9311`: `show content` off (icon + label + description kept); it no longer sets
> every `show` boolean, so its caption is renamed from `all on` to `show label · show description · show icon` (the
> build rule's `·` join of every prop the entry sets; PHASE-1 defines `all on` as every `show` boolean `true`). Row 61px.
> It no longer maps to `list-all-parts` (that case still combines label, description, icon and content in code). The
> other previews and the `Item` / `ItemInverted` components and defaults are unchanged. Variations section screenshot:
> nothing clips.
>
> **08.12.2026 (human-approved, Figma — previews only):** preview `…6560:9304` (`show content`) now holds a single
> text "Custom content" in the content slot (`…;8492:8317`, renamed `text`), styled the way code renders a bare text
> node in the slot: `List/Item/Text/Typo/FontFamily` + `FontWeight` (`#content`, item.host.scss), `Body/Font/FontSize`
> (16, inherited from `body`), fill `List/Item/Color/Text/Base`, line height 150% unbound — no label / description
> styling. The "Item 3" heading styling and the extra `description text` node (`…;8498:8318`) are removed. Row reads
> back 56px (the row minimum, base). The earlier 60 vs 64px height gap is resolved by the code fix in progress, which
> removes the content slot's 46px default min height (an accordion leftover): the content-only row in code becomes
> the row minimum (56px base), and the Figma `content` SLOT has no minimum either. The code test `list-all-parts`
> now renders icon + label + description (no content), matching the `show label · show description · show icon`
> preview (`…6560:9311`). 6e closed 08.12.2026 on the new baselines (`030cdbec7`, after the content min-height fix `ef7202eb9`): `show content` (56px, single 16px body line) is consistent with `list-basic` Item 3 (~63px = row minimum grown by its two-line consumer `<h5>` + `<span>`, text at 16px body size; the older 14px baseline was stale), and `show label · show description · show icon` (61px) matches `list-all-parts` (icon + label + description, no content) → pass, no Figma change. `Item` / `ItemInverted` components and defaults
> unchanged. Variations section screenshot: nothing clips.
>
> Checkpoint — Phase 4 snapshot comparison (6e), re-run 08.12.2026 on the new baselines (`da834bede`): verdict `pass`,
> no Figma change. Not yet confirmed by a human.
>
> Checkpoint — 📐 Anatomy (`6548:2188`), redone 07.12.2026 (human-approved repair): "List (accordion item)" instance, markers and
> legend entries for `accordion` / `accordion-content` removed; `item` re-marked on the link Item's top edge (B3), `action-icon`
> relettered B4; the single instance re-centred, `diagram-area` 209 → 127; @part descriptions verbatim from JSDoc —
> **approved by human (08.12.2026)**.

```yaml
sets: # filled in by Phase 3 — default set first
  - name: List
    figmaComponentKey: 3e45253bb04f1397d7a40724ebb3ebc02e6faa8a
    figmaMasterNodeId: '6562:3252'
  - name: ListInverted
    figmaComponentKey: 39f37de430385843a58b9294e30f9521581494d8
    figmaMasterNodeId: '6562:3387'
figmaPage: Core / Structure
figmaDocFrameNodeId: '6548:2182'

anatomy: # merged list for the family; letters follow the drawing (left → right by dot). All 5 @part tags match a part="…" in render().
  - letter: A
    part: list
    description: 'The native HTML list element (ol or ul).'
  - letter: B # sub-component entry; B1…B4 = its @parts, numbered left to right in the Phase 7 drawing. "List (link item)" (only instance) carries A, B, B1–B4. @part legend lines are verbatim JSDoc; this B line is not a @part — it is the first clause of the item.tsx summary (the full sentence overflows the 656px single-line Legend item).
    subComponent: ds-item
    part: Item (ds-item)
    description: 'Item displays a list entry that supports plain content, link, and button variants.'
  - {
      letter: B1,
      subComponent: ds-item,
      part: label,
      description: 'The label element, only applicable if the `label` prop is set.',
    }
  - {
      letter: B2,
      subComponent: ds-item,
      part: description,
      description: 'The description element, only applicable if the `description` prop is set.',
    }
  - { letter: B3, subComponent: ds-item, part: item, description: 'The main container of the item.' }
  - {
      letter: B4,
      subComponent: ds-item,
      part: action-icon,
      description: 'The action icon, only applicable if `variant` is set to `link` or `button`.',
    }
anatomySectionNodeId: '6548:2188'

props:
  - name: inverted
    type: boolean
    default: false
    figmaPropertyType: top-level-split (rule 2) # → ListInverted; cascades to every ds-item (mirrors ItemInverted)
  - name: size
    type: enum
    options: [lg]
    default: '(unset → base)'
    figmaProperty: size
    figmaPropertyType: variant # cascades to descendant ds-item
    figmaOptions: [base, lg] # implicit default named `base`
  - name: ordered
    figmaPropertyType: excluded
    note: 'Renders <ol> instead of <ul>; list-style is none in both → no visual effect.'

states: # none — the list itself has no interaction states (items do, see item.figma.md)
componentStates: {}

nested:
  - childTag: ds-item
    childMappingFile: ./item/item.figma.md
    subComponent: true
    relation: contained
    figmaComponentKey: 153da16d8a1626963119019a39a496adc1568281 # item.figma.md → sets[0] (Item)

slots:
  - codeSlot: '' # default slot: li-like items
    figmaSlot: items # lowercase
    preferred: [Item] # ListInverted's slot prefers ItemInverted
    figmaPropertyKey: 'items#6562:0'
    defaultFill: "3 × Item (variant=default, size matches the List) — show label and show description on; labels Item 1, Item 2, Item 3, set through each instance's text properties (built 23.11.2026; ListInverted uses ItemInverted)"

device: none # no breakpoint mixins in list.host.scss or item.host.scss

tokens: # the list itself binds no tokens; its host cascades --mod-list-item-* only (see item.figma.md)
  - { cssVar: null, figmaVariable: null, literal: 'variant root width 480 (List, ListInverted)', bind: false } # list fills its container in code (width: fill)

measurements:
  drawnOption: base
  options: [base, lg]
  behavior:
    width: fill # items stretch to the list; list fills its container
    overflow: wrap # overflow-wrap: break-word + hyphens: auto, no ellipsis
    finding: 'A long unbreakable word keeps the item as wide as the word (min-content), overflowing a narrower container — break-word does not lower min-content.'
  rows:
    - property: Min height
      set: Item
      kind: size
      group: limit
      show: drawn
      instance: label-only # extra instance (link Item, label only): with a description the row is 61px, so the 56px minimum only shows without it (built Phase 8)
      source: item.host.scss:73 # min-height: var(--_list-item-min-height); lg: :host(.is-lg)
      values:
        base: { px: 56, token: 🧩 Component/List/Item/Size/Base/MinHeight }
        lg: { px: 72, token: 🧩 Component/List/Item/Size/LG/MinHeight }
      note: 'Binds: label-only row needs 38.8px (8 + 20.8 + 10).'
    - property: Action icon size
      set: Item
      kind: size
      group: fixed
      show: drawn
      instance: main # link / button variant
      source: item.host.scss:160
      values:
        base: { px: 14, token: 🧩 Component/List/Item/Action/IconSize }
        lg: { px: 14, token: 🧩 Component/List/Item/Action/IconSize }
    - property: Padding Y
      set: Item
      kind: spacing
      group: inner spacing
      show: drawn
      instance: main
      source: item.host.scss:150
      values:
        base: { px: 8, token: 🧩 Component/List/Item/Size/Base/PaddingY }
        lg: { px: 8, token: 🧩 Component/List/Item/Size/LG/PaddingY }
      note: 'Measured bottom padding is 10 = PaddingY + 2px border (padding-bottom: calc(py + border-width)) — matches tokens, border is its own row.'
    - property: Padding X
      set: Item
      kind: spacing
      group: inner spacing
      show: drawn
      instance: main
      source: item.host.scss:150
      values:
        base: { px: 4, token: 🧩 Component/List/Item/PaddingX }
        lg: { px: 4, token: 🧩 Component/List/Item/PaddingX }
    - property: Gap
      set: Item
      kind: spacing
      group: inner spacing
      show: drawn
      instance: main # needs an icon / action icon in the drawn instance (link variant)
      source: item.host.scss:147
      values:
        base: { px: 16, token: 🧩 Component/List/Item/Gap }
        lg: { px: 16, token: 🧩 Component/List/Item/Gap }
    - property: Content gap
      set: Item
      kind: spacing
      group: inner spacing
      show: drawn
      instance: main # needs label + description
      source: item.host.scss:171
      values:
        base: { px: 1, token: 🧩 Component/List/Item/ContentGap }
        lg: { px: 1, token: 🧩 Component/List/Item/ContentGap }
    - property: Border width
      set: Item
      kind: shape
      group: fixed
      show: drawn
      instance: main
      source: item.host.scss:55 # #item::after height
      values:
        base: { px: 2, token: 🧩 Component/List/Item/Border/Width }
        lg: { px: 2, token: 🧩 Component/List/Item/Border/Width }
    - property: Text (label)
      set: Item
      kind: type
      group: typography
      show: drawn
      instance: main
      source: item.host.scss:176
      values:
        base: { px: 16, token: 🧩 Component/List/Item/Title/Typo/FontSize, weight: 700, lineHeight: 20.8 }
        lg: { px: 16, token: 🧩 Component/List/Item/Title/Typo/FontSize, weight: 700, lineHeight: 20.8 }
    - property: Text (description)
      set: Item
      kind: type
      group: typography
      show: drawn
      instance: main
      source: item.host.scss:181
      values:
        base: { px: 14, token: 🧩 Component/List/Item/Text/Typo/FontSize, weight: 400, lineHeight: 21 }
        lg: { px: 14, token: 🧩 Component/List/Item/Text/Typo/FontSize, weight: 400, lineHeight: 21 }
    - property: Height
      set: Item
      kind: size
      group: derived
      show: skip
      reason: 'padding + content + border; min height already covers it'
      values:
        base: { px: 56 }
    - property: Radius
      set: Item
      kind: shape
      group: fixed
      show: skip
      reason: 'Radius/LG (12px) is applied to the 2px border line — radius ≥ half its height, pill rule'
      values:
        base: { px: 12, token: 🧩 Component/List/Item/Radius }
    - property: Margin
      set: Item
      kind: spacing
      group: outer margin
      show: skip
      reason: 'none declared (0)'
      values:
        base: { px: 0 }

variations: # covered set: Item, never …Inverted
  figmaSectionNodeId: '6548:2187'
  sets:
    - set: Item
      previewNodeId: 'I6548:2187;2192:7515;2192:5066;6548:2340'
      entries:
        - {
            caption: 'show label',
            props: { show label: true },
            snapshot: list-basic,
            nodeId: 'I6548:2187;2192:7515;2192:5066;6548:2340;2192:7499;6560:9223',
          } # test case 'Item 1'
        - {
            caption: 'show label · label size h1',
            props: { show label: true, label size: h1 },
            snapshot: list-label-sizes, # matched 08.12.2026 (da834bede)
            nodeId: 'I6548:2187;2192:7515;2192:5066;6548:2340;2192:7499;6560:9230',
          }
        - {
            caption: 'show label · label size h2',
            props: { show label: true, label size: h2 },
            snapshot: list-label-sizes, # matched 08.12.2026 (da834bede)
            nodeId: 'I6548:2187;2192:7515;2192:5066;6548:2340;2192:7499;6560:9242',
          }
        - {
            caption: 'show label · label size h3',
            props: { show label: true, label size: h3 },
            snapshot: list-label-sizes, # matched 08.12.2026 (da834bede)
            nodeId: 'I6548:2187;2192:7515;2192:5066;6548:2340;2192:7499;6560:9254',
          }
        - {
            caption: 'show label · label size h4',
            props: { show label: true, label size: h4 },
            snapshot: list-label-sizes, # matched 08.12.2026 (da834bede)
            nodeId: 'I6548:2187;2192:7515;2192:5066;6548:2340;2192:7499;6560:9266',
          }
        - {
            caption: 'show label · label size h5',
            props: { show label: true, label size: h5 },
            snapshot: list-label-sizes, # matched 08.12.2026 (da834bede)
            nodeId: 'I6548:2187;2192:7515;2192:5066;6548:2340;2192:7499;6560:9278',
          }
        - {
            caption: 'show label · show description',
            props: { show label: true, show description: true },
            snapshot: list-basic,
            nodeId: 'I6548:2187;2192:7515;2192:5066;6548:2340;2192:7499;6560:9290',
          }
        - {
            caption: 'show label · show icon',
            props: { show label: true, show icon: true },
            snapshot: list-basic,
            nodeId: 'I6548:2187;2192:7515;2192:5066;6548:2340;2192:7499;6560:9297',
          } # sample fill: Icon IconFile 16px (preview only)
        - {
            caption: 'show content',
            props: { show label: false, show content: true },
            snapshot: list-basic, # Item 3 (content slot instead of label / description); row = 56px min height for a single-line content (verified on `030cdbec7` baselines)
            nodeId: 'I6548:2187;2192:7515;2192:5066;6548:2340;2192:7499;6560:9304',
          } # sample fill: bare text 'Custom content' (#content family / weight, Body size 16, 150%) (preview only)
        - {
            caption: 'show label · show description · show icon',
            props: { show label: true, show description: true, show icon: true },
            snapshot: list-all-parts, # icon + label + description (verified on `030cdbec7` baselines); also list-basic Item 4
            nodeId: 'I6548:2187;2192:7515;2192:5066;6548:2340;2192:7499;6560:9311',
          } # sample fill: Icon IconFile 16px (preview only)
```

Notes:

- **Family:** `ds-list` owns the Storybook page; `ds-item` has only `item.stories.ts` and no `doc-config.ts`, so it is a contained sub-component.
- **Nested:** `ds-icon` (`../../media/icon/icon.figma.md`) is another family and exists; `ds-badge` is only slotted by consumers.
- **Unresolved for Phase 2:** the `show label` / `show description` defaults, and whether label-size aliases (`3xl`…`base`) collapse to `h1`…`h5`.
- **Code drift to report, not fix:** label sizes borrow `--ds-heading-level-N-*` tokens (marked "intentional reuse" in `item.host.scss`).
