# list-linked → Figma mapping

> **Status: fan-out, review, Copy me done (07.12.2026); documentation frames approved by human (08.12.2026).** Default variant
> `size=base` approved by the human (first-variant checkpoint, 07.12.2026). Fan-out added `size=lg`, moved the set into
> the cloned `Primary` stack (`8441:7380`, template fill/stroke/grid), deleted the template `Component` set, the hidden
> `Inverted` stack and the `review` frame. Review: `list-linked.figma-validation.md` → **pass**.
> Checkpoint — Component set: **approved by human (08.12.2026)** (https://www.figma.com/design/NzMFv5HwO14Mmro8bWyvlO?node-id=8441-7369).
> Checkpoint — 👉 Copy me (`8441:7373`): instance `8448:353` of `size=base`, no override — **approved by human (08.12.2026)**.
> Checkpoint — 📐 Anatomy (`8455:7856`): composition diagram built on human request (07.12.2026) — **approved by human (08.12.2026)**. 🔀 Variations: placeholder stays deleted (template expects it only for show booleans).
> Checkpoint — 📏 Measurements (`8455:7910`): drawing + sizes table, measured on the dev server 07.12.2026; Behavior card dropped (List frame covers it). Re-laid out 07.12.2026 on human feedback (markers touching): top side in two lanes (inner action icon, outer width), left side in two lanes (inner min height, outer row height), ≥ 16px between any two markers. 07.12.2026 (human-approved repair): drawn min-height marker (2) removed — Min height is table-only (Item-level property, documented on the List/Item frame); row-height marker (3) moved into the inner left lane (`8457:8814`, x 92); no renumbering — **approved by human (08.12.2026)**.
> Prerequisites (07.12.2026): `VariableID:13:2134` → library key `960333887eedb6781a947fe4684b91cd960bc5f6`
> (DS - Foundation); Badge added to the `icon` slot preferred instances on `Item` + `ItemInverted`; slot editability
> confirmed on an instance (Item props editable, items add/remove). Figma-only composite of `ds-list` +
> `ds-item variant="link"` (no code component of its own).
> Plan: `docs/plans/components/ds-list-variants-figma-plan.md` §5.1; gate: `ds-list-variants-brief.md` → "Gate (user, 07.12.2026)".
> Story: `list.stories.ts` → `LinkedList`; snapshot `list-linked`.

```yaml
family: composite # Figma-only preset of existing sets; owner of its own doc frame (gate Q1)
source: { story: 'apps/storybook/src/components/structure/list/list.stories.ts#LinkedList', snapshot: list-linked }
figmaPage: Core / Structure
sets: # filled in by ds-figma-component-set — default set first
  - name: ListLinked
    axes: [size]
    figmaComponentKey: 3ad4dc223217d9d87b2742b4bc1a643173f7aa57 # COMPONENT_SET, 2 variants
    figmaMasterNodeId: '8441:8072'
    stackNodeId: '8441:7380' # Sets › Primary
    variants:
      - {
          name: 'size=base',
          nodeId: '8441:8017',
          key: 4a4d083a7c64cf9fbbe0e2d6ee1ec6d4ea1e4204,
          nestedList: '8441:8018',
        }
      - { name: 'size=lg', nodeId: '8445:435', key: 2252b6705388ca9395e08dada5c05226d3ad5f26, nestedList: '8445:436' }
figmaDocFrameNodeId: '8441:7369'
copyMe: { sectionNodeId: '8441:7373', instanceNodeId: '8448:353' }
sectionsDeleted: [variations] # no show boolean
anatomySectionNodeId: '8455:7856'
measurementsSectionNodeId: '8455:7910'
validation: ./list-linked.figma-validation.md # pass, 07.12.2026
defaultVariant: 'size=base'
description: >-
  List of navigation links — a `ds-list` with `ds-item variant="link"` items: label, optional description, and a trailing
  action icon (caret for an internal link, link icon for an external one). Built from List and Item instances; edit the
  items in the list's `items` slot. Storybook: Components / Structure / List / Variants → Linked List.

props: # the composite has no code props of its own (plan §2)
  - name: size
    figmaProperty: size
    figmaPropertyType: variant
    figmaOptions: [base, lg] # pre-sets the nested List AND every Item — Figma has no size cascade
    drivenBy: 'ds-list size → ds-item (list.host.scss:52-55)'
  - {
      name: inverted,
      figmaPropertyType: excluded,
      note: 'No inverted sets (gate Q2); ListInverted + ItemInverted cover it.',
    }
  - name: 'item content, show description, disabled'
    figmaPropertyType: fixed-per-story
    note: 'Edited per Item instance inside the List items slot — confirm editability at the default checkpoint (plan §2 [A]).'
  - { name: 'href, target, rel, download', figmaPropertyType: excluded, note: 'No visual effect.' }
consumerText: [Item label, Item description] # set through instance text properties, never `characters`
states: none # static preset; every Item state=default
device: none # no direct responsive binding

nested: # instances only — nothing detached or re-drawn
  - {
      childTag: ds-list,
      childMappingFile: ./list.figma.md,
      relation: contained,
      figmaComponentKey: 3e45253bb04f1397d7a40724ebb3ebc02e6faa8a,
      slotKey: 'items#6562:0',
    }
  - {
      childTag: ds-item,
      childMappingFile: ./item/item.figma.md,
      relation: contained,
      figmaComponentKey: 153da16d8a1626963119019a39a496adc1568281,
    }
  - {
      childTag: ds-icon glyphs,
      childMappingFile: ../../media/icon/icon.figma.md,
      glyphs: [IconCaretRight, IconLink],
      via: Item action icon swap,
    }

root: { layout: vertical, width: 480, widthBind: false, height: hug, padding: 0, gap: 0, fill: none, stroke: none } # same documented literal as List
slotFill: # List items slot; every Item: size = variant size, label size=base, state=default, show content=false, show icon=false
  - {
      row: 1,
      variant: link,
      disabled: false,
      label: 'Internal Link',
      showDescription: false,
      actionIcon: IconCaretRight,
    }
  - { row: 2, variant: link, disabled: false, label: 'External Link', description: 'Description', actionIcon: IconLink }
  - { row: 3, variant: link, disabled: true, label: 'Disabled Link', description: 'Description', actionIcon: IconLink }

tokens: # binds nothing of its own; every binding lives inside List / Item
  - { cssVar: null, literal: 'variant root width 480', bind: false }

anatomy: # composition (human request 07.12.2026) — no own @part; letters left→right by dot
  letters: [A label, B description, C 'List (ds-list)', D 'Item (ds-item)', E action-icon]
  note: 'label / description / action-icon text = @part JSDoc (item.tsx:38-40); icon = @slot icon JSDoc; List / Item entries point to the List frame.'
variations: []
measurements: # measured on the dev server (list.visual.html, 07.12.2026): base rows 56 (label only) / 60.8, lg 72; gap 16; action icon 14; padding 8 / 4 / 10
  drawnOption: base
  options: [base, lg]
  rows:
    - {
        property: 'Width',
        kind: size,
        show: drawn,
        base: 480,
        lg: 480,
        token: 'no token (Figma preset; code: fills container)',
      }
    - {
        property: 'Min height',
        kind: size,
        show: table,
        base: 56,
        lg: 72,
        token: '🧩 Component/List/Item/Size/Base|LG/MinHeight',
        reason: 'Min height: table only, not drawn (Item-level property, documented on the List/Item frame)',
      }
    - {
        property: 'Row height (label + description)',
        kind: size,
        show: drawn,
        base: 61,
        lg: 72,
        token: 'derived 60.8 (base); lg = LG/MinHeight',
      }
    - {
        property: 'Action icon size',
        kind: size,
        show: drawn,
        base: 14,
        lg: 14,
        token: '🧩 Component/List/Item/Action/IconSize',
      }
    - { property: 'Gap', kind: spacing, show: drawn, base: 16, lg: 16, token: '🧩 Component/List/Item/Gap' }
  drawing: 'row 2 carries the row height (left side, inner lane); action icon on row 1; gap on row 3. Min height: table only, not drawn (Item-level property, documented on the List/Item frame) — table keeps numbers 1–5, drawing shows 1, 3, 4, 5 (same as ListDownload / ListOrdered).'
  skipped: 'padding, content gap, border, type → List frame rows (list.figma.md); behavior card dropped (List frame covers fill / wrap).'
```
