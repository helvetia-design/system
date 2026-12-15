# list-download → Figma mapping

> **Status: built, review, Copy me done (07.12.2026); documentation frames approved by human (08.12.2026).** Own doc frame
> `ListDownload Documentation` (`8446:7521`, cloned from the template, header filled) › `Sets` › `Primary` (`8446:7532`);
> template `Component` set and `Inverted` stack deleted. Built straight to both sizes on the structure of the approved
> `ListLinked` default (no separate first-variant round). Review: `list-download.figma-validation.md` → **pass**.
> Checkpoint — Component set: **approved by human (08.12.2026)** (https://www.figma.com/design/NzMFv5HwO14Mmro8bWyvlO?node-id=8446-7521).
> Checkpoint — 👉 Copy me (`8446:7525`): instance `8448:840` of `size=base`, no override — **approved by human (08.12.2026)**.
> Checkpoint — 📐 Anatomy (`8455:8274`): composition diagram built on human request (07.12.2026) — **approved by human (08.12.2026)**. 🔀 Variations: placeholder stays deleted (template expects it only for show booleans).
> Checkpoint — 📏 Measurements (`8455:8328`): drawing + sizes table, measured on the dev server 07.12.2026; Behavior card dropped (List frame covers it). Re-laid out 07.12.2026 on human feedback (markers touching): top side in two lanes (inner icon/badge sizes, outer width), ≥ 16px between any two markers, row-height marker moved to row 2 — **approved by human (08.12.2026)**.
> Figma-only composite of `ds-list` +
> `ds-item variant="button" action-icon="download"` + `ds-icon`. Plan: `docs/plans/components/ds-list-variants-figma-plan.md` §5.2.
> Story: `list.stories.ts` → `DownloadList`; snapshot `list-download`.

```yaml
family: composite # Figma-only preset of existing sets; owner of its own doc frame (gate Q1)
source: { story: 'apps/storybook/src/components/structure/list/list.stories.ts#DownloadList', snapshot: list-download }
figmaPage: Core / Structure
sets:
  - name: ListDownload
    axes: [size]
    figmaComponentKey: 4d1fa86698957bf0e93dcb17b7040e154488d5ed # COMPONENT_SET, 2 variants
    figmaMasterNodeId: '8446:9115'
    stackNodeId: '8446:7532' # Sets › Primary
    variants:
      - {
          name: 'size=base',
          nodeId: '8446:8815',
          key: 6412acf5f648ad2d6e78051e068257187529517e,
          nestedList: '8446:8816',
        }
      - { name: 'size=lg', nodeId: '8446:8966', key: 97ad9ecc7475fb18b7c6c50e0b0aedc42489f928, nestedList: '8446:8967' }
figmaDocFrameNodeId: '8446:7521'
copyMe: { sectionNodeId: '8446:7525', instanceNodeId: '8448:840' }
sectionsDeleted: [variations] # no show boolean
anatomySectionNodeId: '8455:8274'
measurementsSectionNodeId: '8455:8328'
validation: ./list-download.figma-validation.md # pass (6c re-run on new baseline), 08.12.2026
defaultVariant: 'size=base'
description: >-
  List of downloadable files — a `ds-list` with `ds-item variant="button" action-icon="download"` items: a file-type icon
  in the icon slot, the file name as label, format and size as description, and a trailing download icon. Built from
  List, Item and Icon instances; edit the items in the list's `items` slot. Storybook: Components / Structure / List /
  Variants → Download List.

props: # same as list-linked.figma.md → props (size variant only; inverted excluded; item content per Item instance)
  - {
      name: size,
      figmaProperty: size,
      figmaPropertyType: variant,
      figmaOptions: [base, lg],
      drivenBy: 'ds-list size → ds-item',
    }
consumerText: [Item label, Item description]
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
      childTag: ds-icon,
      childMappingFile: ../../media/icon/icon.figma.md,
      figmaComponentKey: d04070c1ade27f4f45c16b6f93329ab3325eb206,
      size: base,
      glyphs: [IconDownload, IconFile, IconPicture, IconVideo, IconAudio],
    }

root: { layout: vertical, width: 480, widthBind: false, height: hug, padding: 0, gap: 0, fill: none, stroke: none }
slotFill: # every Item: variant=button, action icon IconDownload, show label + show description on, show icon on with Icon size=base (16px)
  - { row: 1, disabled: false, label: 'Document', description: 'PDF - 98KB', icon: IconFile }
  - { row: 2, disabled: false, label: 'Picture', description: 'PNG - 140KB', icon: IconPicture }
  - { row: 3, disabled: false, label: 'Video', description: 'MP4 - 61MB', icon: IconVideo }
  - { row: 4, disabled: false, label: 'Audio', description: 'MP3 - 5MB', icon: IconAudio }
  - {
      row: 5,
      disabled: true,
      label: 'Disabled Document',
      description: 'PDF - 98KB',
      icon: IconFile,
      override: glyph-fill-disabled,
    }

tokens: # one override on a nested instance; rows 1-4 keep Icon as built (--ds-icon-color-primary → VariableID:13:1589)
  - name: glyph-fill-disabled
    where: 'row 5 → Icon → glyph Vector fill'
    cssVar: --ds-list-item-color-text-disabled # ::slotted(ds-icon) { --icon-color: var(--_list-item-color-disabled) } item.host.scss:65,319-321
    figmaVariable: '🧩 Component/List/Item/Color/Text/Disabled'
    variableId: 'VariableID:13:2134' # css-token-lookup.mjs, 07.12.2026
    libraryKey: 960333887eedb6781a947fe4684b91cd960bc5f6 # DS - Foundation / Design Tokens, search_design_system 07.12.2026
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
    - { property: 'Icon size', kind: size, show: drawn, base: 16, lg: 16, token: '🧩 Component/Icon/Size/Base' }
    - {
        property: 'Action icon size',
        kind: size,
        show: drawn,
        base: 14,
        lg: 14,
        token: '🧩 Component/List/Item/Action/IconSize',
      }
    - { property: 'Gap', kind: spacing, show: drawn, base: 16, lg: 16, token: '🧩 Component/List/Item/Gap' }
  drawing: 'icon + action icon on row 1; both gaps on row 5; min height table-only (every row has a description, 61 > 56)'
  skipped: 'padding, content gap, border, type → List frame rows (list.figma.md); behavior card dropped (List frame covers fill / wrap).'
```
