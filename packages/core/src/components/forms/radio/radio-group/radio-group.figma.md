# radio-group → Figma mapping

Sub-component of `ds-radio` (wrapping). Plan: `docs/plans/components/ds-radio-figma-plan.md`.
Measurements live in the owner's file (`families.md` §6); no anatomy entry (`families.md` §5).

```yaml
owner: ../radio.figma.md # documentation owner; its frame is this file's figmaDocFrameNodeId
sets:
  - name: RadioGroup # built after Radio and RadioTile; 16 variants (4 cols × 4 rows), stack 7230:1517
    figmaComponentKey: e44d5bb52ea83ef689eb62e9c447d0e142e38359
    figmaMasterNodeId: '7230:1910'
    defaultVariantNodeId: '7230:1588'
    propertyKeys:
      {
        label: 'label#7230:0',
        show label: 'show label#7230:17',
        optional: 'optional#7230:34',
        radios: 'radios#7230:51',
        description: 'description#7230:68',
        show description: 'show description#7230:85',
        invalid text: 'invalid text#7230:102',
      }
    grid: 'columns default · disabled · invalid · loading (component-state columns in prop declaration order: disabled, invalid, loading — the plan sketch listed loading first); rows tile (outer, declared first) × vertical'
figmaPage: Core / Forms
figmaDocFrameNodeId: '7201:1519' # = the owner's "Radio Documentation" frame

props:
  - name: vertical
    type: boolean
    default: false
    figmaProperty: vertical
    figmaPropertyType: variant # mobile always stacks (gate Q7, behavior card)
    figmaOptions: [false, true]
  - name: tile
    type: boolean
    default: false
    figmaProperty: tile
    figmaPropertyType: variant # slot pre-filled with Radio vs RadioTile; container wraps, gap Tile/Gutter
    figmaOptions: [false, true]
  - name: loading
    type: boolean
    default: false
    figmaProperty: loading
    figmaPropertyType: component-state # see componentStates; column; nested SpinnerCircle size=sm inside the container (gate Q8 — prop intent to be confirmed with the owner)
    figmaOptions: [false, true]
  - name: invalid
    type: boolean
    default: false
    figmaProperty: invalid
    figmaPropertyType: component-state # see componentStates; column; no state axis on the group
    figmaOptions: [false, true]
  - name: disabled
    type: boolean
    default: false
    figmaProperty: disabled
    figmaPropertyType: component-state # see componentStates; column; slotted radios pre-set disabled=true
    figmaOptions: [false, true]
  - name: label
    type: string
    figmaProperty: label
    figmaPropertyType: text
    node: label # TEXT inside the `legend` frame (part="label")
    default: Label
  - name: '[show label]'
    figmaProperty: show label
    figmaPropertyType: boolean
    default: true
  - name: required
    type: boolean # code default true
    figmaProperty: optional
    figmaPropertyType: boolean # optional = required=false; default false
    default: false
  - name: description
    type: string
    figmaProperty: description
    figmaPropertyType: text
    node: description
    default: Description
  - name: '[show description]'
    figmaProperty: show description
    figmaPropertyType: boolean
    default: true
  - name: invalidText
    type: string
    figmaProperty: invalid text
    figmaPropertyType: text
    node: invalid text
    default: Invalid text
    shownWhen: invalid=true # replaces description, with the fixed alert icon
  - name: color
    type: enum
    figmaPropertyType: excluded
    note: 'only .is-danger is styled (= invalid); success/warning have no styles (finding F6)'
  - name: labelPosition
    figmaPropertyType: excluded # pass-down: set on the slotted instances (families.md §3)
  - name: hideTrigger
    figmaPropertyType: excluded # pass-down
  - name: tileColor
    figmaPropertyType: excluded # pass-down
  - name: '[cols]'
    figmaPropertyType: excluded
    props: [cols, colsMobile, colsMd, colsLg]
    note: 'numeric per breakpoint; designer sets tile widths in the wrap layout (gate Q6)'
  - name: '[excluded]'
    figmaPropertyType: excluded
    props: [allowEmptySelection, autoInvalidOff, name, readonly, value]
    note: 'behavior only; readonly is passed down, the radios keep the enabled look without hover/active feedback'

states: {} # no interaction states on the group
componentStates: # one column each, every other component state false (plan §3: 4 columns, 16 variants); no state axis, so none is crossed with hover/active. Order = prop declaration order (disabled, invalid, loading)
  disabled:
    {
      figmaProperty: disabled,
      options: [false, true],
      interactive: false,
      source: 'disabled prop / fieldset disabled; pointer-events none (radio-group.host.scss:73-86)',
    }
  invalid:
    {
      figmaProperty: invalid,
      options: [false, true],
      interactive: false,
      source: 'invalid prop or invalid-text slot → .is-danger (field.util.tsx:36)',
    }
  loading:
    {
      figmaProperty: loading,
      options: [false, true],
      interactive: false,
      source: 'loading prop → SpinnerCircle sm in #container (field.util.tsx:77)',
    }

nested:
  - childTag: ds-radio
    childMappingFile: ../radio.figma.md
    subComponent: true
    relation: wrapping
    figmaComponentKey: 5a67312a6bbf11ae9d2f0a75bfe9d7b2221b7e8d # Radio; RadioTile c143e370d7490f04e646891c0f061c100b9624a7
  - childTag: ds-spinner
    childMappingFile: ../../../indicators/spinner/spinner.figma.md
    figmaComponentKey: 2f13ce3e2214a1a16224a9de0b7e430676d24aa4 # SpinnerCircle (variation=circle), size sm — field.util.tsx:77
  - childTag: ds-icon
    childMappingFile: ../../../media/icon/icon.figma.md
    figmaComponentKey: d04070c1ade27f4f45c16b6f93329ab3325eb206
    fixedIcon:
      glyph: alert # field.util.tsx:84, only with invalid=true
      colorSource:
        default: '🧩 Component/Form/Danger/Color/Description (--icon-color = description color)'

slots:
  - codeSlot: ''
    figmaSlot: radios
    preferred: [Radio, RadioTile]
    defaultFill: '2 × Radio, labels "Radio 1", "Radio 2", none checked; tile=true: 2 × RadioTile, labels "Value 1", "Value 2", the second checked=true; disabled=true: instances disabled=true'
    figmaPropertyKey: 'radios#7230:51' # preferred: Radio, RadioTile; instances pre-set invalid / disabled per variant (passDownAttributes)
  # label / description / invalid-text slots: text-only overrides → covered by the text properties

tokens: # ids from css-token-lookup.mjs (03.12.2026); libraryKey = DS - Foundation `Design Tokens`. All published.
  - {
      cssVar: --ds-radio-tile-gutter,
      figmaVariable: '🧩 Component/Radio/Tile/Gutter',
      variableId: 'VariableID:13:2694',
      libraryKey: 6dddee577b61704bd8202dc3710c6c9ce9cb48dc,
      binds: 'not on Radio: RadioGroup container gap (tile=true, tablet+)',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-group-gap-stacked,
      figmaVariable: '🧩 Component/Radio/Group/Gap/Stacked',
      variableId: 'VariableID:13:2746',
      libraryKey: 28f6094bc80becfafefb9d1b3c12da70fd1cd100,
      binds: 'inner.itemSpacing (legend → radios → description); container.itemSpacing when vertical=true',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-group-gap-inline,
      figmaVariable: '🧩 Component/Radio/Group/Gap/Inline',
      variableId: 'VariableID:13:2747',
      libraryKey: 8525c33b4e4afd288fd6e9f5ac06ec25798e8561,
      binds: 'container.itemSpacing (vertical=false, tile=false; tablet/desktop layout, gate Q7)',
      resolved: true,
    }
  - {
      cssVar: --ds-form-default-color-label,
      figmaVariable: '🧩 Component/Form/Default/Color/Label',
      variableId: 'VariableID:13:1679',
      libraryKey: 1a655d5c4284339856c1c2744c330298f9ad268c,
      binds: 'legend text fill',
      resolved: true,
    }
  - {
      cssVar: --ds-form-default-color-description,
      figmaVariable: '🧩 Component/Form/Default/Color/Description',
      variableId: 'VariableID:13:1680',
      libraryKey: 0426fa015147630f46b91dc06393ea0d7170ef21,
      binds: 'description text fill',
      resolved: true,
    }
  - {
      cssVar: --ds-form-danger-color-description,
      figmaVariable: '🧩 Component/Form/Danger/Color/Description',
      variableId: 'VariableID:13:1704',
      libraryKey: 99e43c1be4d5b5af622d4994714965ab1678cce9,
      binds: 'invalid text fill + alert icon fill (invalid=true)',
      resolved: true,
    }
  - {
      cssVar: --ds-form-disabled-color-label,
      figmaVariable: '🧩 Component/Form/Disabled/Color/Label',
      variableId: 'VariableID:13:1732',
      libraryKey: 2ca8f1d65d9befd33bb953edaee68266b56c3a57,
      binds: 'legend text fill (disabled=true)',
      resolved: true,
    }
  - {
      cssVar: --ds-form-disabled-color-description,
      figmaVariable: '🧩 Component/Form/Disabled/Color/Description',
      variableId: 'VariableID:13:1733',
      libraryKey: e9347ed84f91d860901674af70a7d60c340ca155,
      binds: 'description text fill (disabled=true)',
      resolved: true,
    }
  - {
      cssVar: --ds-form-description-gap,
      figmaVariable: '🧩 Component/Form/Description/Gap',
      variableId: 'VariableID:13:1646',
      libraryKey: d2af1c6926779d601aeae8110f6772b57a30493e,
      binds: 'description.itemSpacing (alert icon → invalid text)',
      resolved: true,
    }
  - cssVar: --ds-form-default-label-typo-* # typography, binds: legend text
    figmaVariable: '🧩 Component/Form/Default/Label/Typo/*'
    resolved: true
    parts:
      FontFamily: { variableId: 'VariableID:13:1656', libraryKey: 4b46b83a8189baa8c77e1cf96e6f32a8a22e93bf }
      FontSize: { variableId: 'VariableID:13:1657', libraryKey: d13c10c1baa4b0f1801a6d4f7ec24fe3b2529640 }
      FontWeight: { variableId: 'VariableID:13:1658', libraryKey: e1f99afc48d95eb828caca2bb1d403595ec8e323 }
      LineHeight: { variableId: 'VariableID:13:1659', libraryKey: e06919832333552fee76511096648a88c723be74 }
      LetterSpacing: { variableId: 'VariableID:13:1660', libraryKey: cc3312bee841337f2f0a8eef8fa22f139f5794b3 }
      TextDecoration: { variableId: 'VariableID:13:1661', libraryKey: 8d39d6cb09bfa729401bf60d04ae13425935a061 }
      TextTransform: { variableId: 'VariableID:13:1662', libraryKey: e7de719bd243fda6ca101cae53fac27d7676e38f }
  - cssVar: --ds-form-default-description-typo-* # typography, binds: description / invalid text
    figmaVariable: '🧩 Component/Form/Default/Description/Typo/*'
    resolved: true
    parts:
      FontFamily: { variableId: 'VariableID:13:1672', libraryKey: cb36f41b34dae3e7f258604d4e052ac792141627 }
      FontSize: { variableId: 'VariableID:13:1673', libraryKey: ec6d3abc1d838870f3373a988081350bd2db276f }
      FontWeight: { variableId: 'VariableID:13:1674', libraryKey: 394eb57527955921ec65598bb63bf68bd2a40341 }
      LineHeight: { variableId: 'VariableID:13:1675', libraryKey: 33e93b155eb3c0872db162ee18eb4b08f50aab8a }
      LetterSpacing: { variableId: 'VariableID:13:1676', libraryKey: 47e590e03ad09d9fa7aed2ea8244c0b307fee510 }
      TextDecoration: { variableId: 'VariableID:13:1677', libraryKey: 57574d5b0851c2259d85d8850f0f46f033145fe5 }
      TextTransform: { variableId: 'VariableID:13:1678', libraryKey: 63e99d0b86b85c8aa62e8c30f5d2c326352591b4 }
  - cssVar: --ds-form-disabled-label-typo-* # typography, binds: legend text (disabled=true)
    figmaVariable: '🧩 Component/Form/Disabled/Label/Typo/*'
    resolved: true
    parts:
      FontFamily: { variableId: 'VariableID:13:1709', libraryKey: 257fc303e23b3b37f5a5eafefe6704b17e4162e9 }
      FontSize: { variableId: 'VariableID:13:1710', libraryKey: 01c2e5c81166913d9fadbe6cd1a3b56e4dc3b14f }
      FontWeight: { variableId: 'VariableID:13:1711', libraryKey: 927ffa94bcb40054e05f7c657307daeb77824517 }
      LineHeight: { variableId: 'VariableID:13:1712', libraryKey: 08e1ddd08c9cdb1dd3fc262b24220f0a173d0ed2 }
      LetterSpacing: { variableId: 'VariableID:13:1713', libraryKey: 4abc1de32e7e4d575ded8a5c9679d84b64c338af }
      TextDecoration: { variableId: 'VariableID:13:1714', libraryKey: 63d8a70577ba61dd7ed38e9b19c54d3c5b8c691c }
      TextTransform: { variableId: 'VariableID:13:1715', libraryKey: f69234c24c7ec8798b17a463f1b39987931db2e9 }
  - cssVar: --ds-form-disabled-description-typo-* # typography, binds: description text (disabled=true)
    figmaVariable: '🧩 Component/Form/Disabled/Description/Typo/*'
    resolved: true
    parts:
      FontFamily: { variableId: 'VariableID:13:1725', libraryKey: 9727a6034138204056fa80648ae50bdfcc5fbcf1 }
      FontSize: { variableId: 'VariableID:13:1726', libraryKey: 9eba333872a7d6afd8761d4d77b203e32e1c82c9 }
      FontWeight: { variableId: 'VariableID:13:1727', libraryKey: 166382922a48c21bcd1c95fa3073ed096c50de4b }
      LineHeight: { variableId: 'VariableID:13:1728', libraryKey: 27636d07923c50041f12ddb0cb67da9c00371a21 }
      LetterSpacing: { variableId: 'VariableID:13:1729', libraryKey: 62262af596352c3f56b6a2818c570fac765cf685 }
      TextDecoration: { variableId: 'VariableID:13:1730', libraryKey: fdc531c5887a024c178f2d0f74b6e1058dbdbcfe }
      TextTransform: { variableId: 'VariableID:13:1731', libraryKey: 3dea6f745c3004ad685f27e5c7df5e5ec44aecc3 }
  - {
      figmaVariable: '🔗 Alias/🔤 Text/LetterSpacing/Text',
      variableId: 'VariableID:13:280',
      libraryKey: 71fe2529e3c342556d8860b5a91d676a31ab4ecb,
      binds: 'legend / description letterSpacing',
      resolved: true,
    }
  - {
      cssVar: --ds-icon-size-base,
      figmaVariable: '🧩 Component/Icon/Size/Base',
      libraryKey: 7b18d28dd57958612efab1d2fbce0cbee5a01a83,
      binds: 'fixed alert icon frame width/height (invalid=true)',
      resolved: true,
    } # key read from the Icon set (6185:252) at build, 03.12.2026
  - {
      cssVar: --ds-icon-padding-base,
      figmaVariable: '🧩 Component/Icon/Padding/Base',
      libraryKey: 09a7cea62b1d04e9d8d4aad655ae8bcbfa614881,
      binds: 'fixed alert icon frame padding (invalid=true)',
      resolved: true,
    }
  - {
      value: 320,
      binds: 'control.width + radios.width (tile=true, vertical=false)',
      bind: false,
      reason: 'no token: code is width 100% of the consumer container; 320 = the RadioTile representation width, so one tile per row like cols=1',
    }
  # Unbindable text fields (legend, optional, description, invalid text): lineHeight 150% literal, textDecoration NONE, textCase ORIGINAL — resolved from …/Typo/*
figmaStructure:
  component: 'VERTICAL, itemSpacing Radio/Group/Gap/Stacked, HUG; children legend · control · description'
  legend: 'HORIZONTAL frame (visible ← show label): TEXT label (← label) + generated TEXT optional " (optional)" (visible ← optional)'
  control: 'tile=false: HORIZONTAL gap Group/Gap/Inline (vertical: VERTICAL gap Group/Gap/Stacked); tile=true: gap Radio/Tile/Gutter (vertical=false: WRAP, fixed 320, counterAxisSpacing Tile/Gutter, so the spinner wraps below like code). Children: SLOT radios (same layout) + SpinnerCircle size=sm on loading=true'
  description: 'HORIZONTAL gap Form/Description/Gap: invalid=false → TEXT description (← description, visible ← show description); invalid=true → icon frame (IconAlert glyph, Icon/Size/Base, Icon/Padding/Base, vector fill Form/Danger/Color/Description) + TEXT invalid text'
  verticalTile: 'vertical=true + tile=true binds Tile/Gutter, not Gap/Stacked: the tile gap rule in radio-group.host.scss comes after group.vertical with the same specificity, so 16 wins on tablet+'
```
