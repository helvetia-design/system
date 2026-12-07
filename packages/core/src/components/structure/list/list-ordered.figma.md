# list-ordered → Figma mapping

> **Status: built, Copy me done (07.12.2026); review blocked on a stale snapshot; documentation frames approved by human (08.12.2026).**
> Own doc frame `ListOrdered Documentation` (`8446:8168`, cloned from the template, header filled) › `Sets` › `Primary`
> (`8446:8179`); template `Component` set and `Inverted` stack deleted. Built straight to both sizes on the structure of the
> approved `ListLinked` default. Review: `list-ordered.figma-validation.md` → **blocked** (6c: the `list-ordered` snapshot of
> 23.09.2026 predates the current badge colours; needs `/update-screenshots`, user-invoked).
> Checkpoint — Component set: **approved by human (08.12.2026)** (https://www.figma.com/design/NzMFv5HwO14Mmro8bWyvlO?node-id=8446-8168).
> Checkpoint — 👉 Copy me (`8446:8172`): instance `8448:1432` of `size=base`, no override — **approved by human (08.12.2026)**.
> Checkpoint — 📐 Anatomy (`8455:8692`): composition diagram built on human request (07.12.2026) — **approved by human (08.12.2026)**. 🔀 Variations: placeholder stays deleted (template expects it only for show booleans).
> Checkpoint — 📏 Measurements (`8455:8746`): drawing + sizes table, measured on the dev server 07.12.2026; Behavior card dropped (List frame covers it). Re-laid out 07.12.2026 on human feedback (markers touching): top side in two lanes (inner icon/badge sizes, outer width), ≥ 16px between any two markers, row-height marker moved to row 2 — **approved by human (08.12.2026)**.
> Item `icon` SLOT is HUG in the Item masters now (07.12.2026, `item/item.figma.md`); the 8 local slot overrides here were removed.
> Figma-only composite of `ds-list ordered` + `ds-item` +
> `ds-badge`. Not the native `OrderedList` (`ordered-list.figma.md`, `ol.ordered-list`, CSS counters).
> Plan: `docs/plans/components/ds-list-variants-figma-plan.md` §5.3. Story: `list.stories.ts` → `OrderedList`; snapshot `list-ordered`.
> Prerequisite (plan §10): Badge in the preferred instances of the `icon` slot on Item and ItemInverted — done 07.12.2026.

```yaml
family: composite # Figma-only preset of existing sets; owner of its own doc frame (gate Q1)
source: { story: 'apps/storybook/src/components/structure/list/list.stories.ts#OrderedList', snapshot: list-ordered }
figmaPage: Core / Structure
sets:
  - name: ListOrdered
    axes: [size]
    figmaComponentKey: ed9ea80e664201808d6cb3096389762bae9c6535 # COMPONENT_SET, 2 variants
    figmaMasterNodeId: '8446:9326'
    stackNodeId: '8446:8179' # Sets › Primary
    variants:
      - {
          name: 'size=base',
          nodeId: '8446:9116',
          key: da6e8e11d24331feae940b07494ec4d8e49f09bf,
          nestedList: '8446:9117',
        }
      - { name: 'size=lg', nodeId: '8446:9219', key: 7e0ce537f330cb8ae89a29f1dbd7a66d5c94b965, nestedList: '8446:9220' }
figmaDocFrameNodeId: '8446:8168'
copyMe: { sectionNodeId: '8446:8172', instanceNodeId: '8448:1432' }
sectionsDeleted: [variations] # no show boolean
anatomySectionNodeId: '8455:8692'
measurementsSectionNodeId: '8455:8746'
validation: ./list-ordered.figma-validation.md # blocked (6c stale snapshot), 07.12.2026
slotLayoutOverride: 'Item icon SLOT → HUG on the 8 nested Items (workaround for the FIXED 16×16 Item master slot)'
defaultVariant: 'size=base'
description: >-
  List of numbered steps — a `ds-list ordered` with `ds-item` items, each carrying a `ds-badge` in its icon slot with the
  step number, a check or an icon. The numbering comes from the badges, not from the list. Not the same as OrderedList,
  which is the native HTML list (`ol.ordered-list`) numbered by CSS counters. Built from List, Item and Badge instances;
  edit the items in the list's `items` slot. Storybook: Components / Structure / List / Variants → Ordered List.
orderedListReciprocalLine: 'For numbered steps built from `ds-list` and `ds-item` with badges, use ListOrdered.' # optional, on OrderedList

props:
  - {
      name: size,
      figmaProperty: size,
      figmaPropertyType: variant,
      figmaOptions: [base, lg],
      drivenBy: 'ds-list size → ds-item',
    }
  - {
      name: ordered,
      figmaPropertyType: excluded,
      note: 'No visual effect (list-style-type: none); numbers come from the Badges.',
    }
consumerText: [Item label, Item description, Badge label]
states: none
device: none

nested:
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
      slotKeys: ['icon#6551:121', 'show icon#6551:0'],
    }
  - {
      childTag: ds-badge,
      childMappingFile: ../../indicators/badge/badge.figma.md,
      figmaComponentKey: fdab22a1d944c6429591191619c053852606789c,
      size: lg,
      iconVia: 'Badge icon property (18px, Badge/Size/LG/Icon) — gate Q4',
    }
  - {
      childTag: ds-icon glyphs,
      childMappingFile: ../../media/icon/icon.figma.md,
      glyphs: [IconCaretRight, IconCheck, IconDocument],
    }

root: { layout: vertical, width: 480, widthBind: false, height: hug, padding: 0, gap: 0, fill: none, stroke: none }
slotFill: # every Item: label + description props (gate Q3), show icon on with one Badge size=lg
  - {
      row: 1,
      variant: link,
      disabled: false,
      label: 'Item 1',
      description: 'This is a description for item',
      actionIcon: IconCaretRight,
      badge: { color: success, showIcon: true, icon: IconCheck, showLabel: false },
    }
  - {
      row: 2,
      variant: default,
      disabled: false,
      label: 'Item 2',
      description: 'This is a description for item',
      badge: { color: info, showLabel: true, label: '2', showIcon: false },
    }
  - {
      row: 3,
      variant: default,
      disabled: false,
      label: 'Item 3',
      description: 'This is a description for item',
      badge: { color: info, showIcon: true, icon: IconDocument, showLabel: false },
    }
  - {
      row: 4,
      variant: default,
      disabled: true,
      label: 'Item 4',
      description: 'This is a description for item',
      badge: { color: disabled, showLabel: true, label: '4', showIcon: false },
    } # = code (item.host.scss:322-327), no override

tokens: # binds nothing of its own; Badge colors / sizes / type bound inside Badge
  - { cssVar: null, literal: 'variant root width 480', bind: false }

anatomy: # composition (human request 07.12.2026) — no own @part; letters left→right by dot
  letters: [A 'icon (slot)', B label, C description, D 'List (ds-list)', E 'Item (ds-item)', F action-icon]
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
    - { property: 'Badge size', kind: size, show: drawn, base: 32, lg: 32, token: '🧩 Component/Badge/Size/LG/Height' }
    - {
        property: 'Action icon size',
        kind: size,
        show: drawn,
        base: 14,
        lg: 14,
        token: '🧩 Component/List/Item/Action/IconSize',
      }
    - { property: 'Gap', kind: spacing, show: drawn, base: 16, lg: 16, token: '🧩 Component/List/Item/Gap' }
  drawing: 'badge + action icon (row 1 is a link) on row 1; gap on row 4; min height table-only (61 > 56)'
  skipped: 'padding, content gap, border, type → List frame rows (list.figma.md); behavior card dropped (List frame covers fill / wrap).'
```
