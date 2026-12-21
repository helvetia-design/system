# checkbox-group → Figma mapping

Sub-component of `ds-checkbox` (wrapping), third set in the owner's `Checkbox Documentation` frame.
Plan: `docs/plans/components/checkbox-figma-plan.md` (Q1–Q5 accepted). Measurements live in the
owner's file (`families.md` §6). No anatomy entry (`families.md` §5).

> **Checkpoint 17.12.2026 (`figma default`):** default variant built, awaiting gate "approve the
> default variant". Review frame `9109:3250` (in `Sets` of `7114:504`), default variant
> `9109:3251` (`vertical=false, disabled=false, invalid=false, columns=1`). No set, no component
> key yet: the 6-variant set and the properties come with `figma build`.
> Gate approved 17.12.2026 with `columns` dropped (cols only styles tiles): `figma build` renames
> the default variant to `vertical=false, disabled=false, invalid=false`.
> **Checkpoint 17.12.2026 (`figma build`):** full set built, awaiting the playbook gate "approve the
> Figma sections". Set `CheckboxGroup` `9116:163` (key `2a2aa034bc4702db6d3abff6b2d1b52b8c45e682`),
> 6 variants in stack `9116:168` (columns default · disabled · invalid, rows vertical false / true), review
> frame deleted, default variant `9109:3251` is the top-left cell. No `variations:` entries.
> Link: https://www.figma.com/design/NzMFv5HwO14Mmro8bWyvlO?node-id=9116-168
> **Checkpoint 17.12.2026 (`figma docs`):** group rows built. Copy me: owner's default variant only,
> sub-components get none (`families.md` §2). Anatomy: wrapping sub-component, no entry (`families.md`
> §5). Measurements: the three `set: CheckboxGroup` table-only rows (Gap stacked, Gap inline, Gap
> description) are rows 11–13 of the owner's sizes table in Section `7114:511` (nodes `9120:652`,
> `9120:660`, `9120:668`), `CheckboxGroup · ` prefix, no marker, tokens bound. Nothing is drawn for
> the group.
> **21.12.2026 (Figma comment 2048357248):** the three `vertical=true` variants have root FIXED at
> 119 (height HUG), `control`, the `checkboxes` slot and the Checkbox instances FILL, so the
> checkboxes follow a narrowed group and wrap (Checkbox `slot` is FILL + auto height). The
> `vertical=false` row keeps hug children, as in code (tablet+ row).

```yaml
owner: ../checkbox.figma.md # documentation owner; its frame is this file's figmaDocFrameNodeId
sets:
  - name: CheckboxGroup # built after Checkbox and CheckboxTile; 6 variants (invalid x disabled x vertical, sparse: disabled=true => invalid=false)
    figmaComponentKey: 2a2aa034bc4702db6d3abff6b2d1b52b8c45e682
    figmaMasterNodeId: '9116:163'
    defaultVariantNodeId: '9109:3251'
    stackNodeId: '9116:168' # in `Sets` of 7114:504; the review frame is gone
    propertyKeys:
      {
        label: 'label#9116:0',
        show label: 'show label#9116:7',
        optional: 'optional#9116:14',
        checkboxes: 'checkboxes#9116:21',
        description: 'description#9116:28',
        show description: 'show description#9116:35',
        invalid text: 'invalid text#9116:42',
        show loading: 'show loading#9116:49',
      }
    grid: 'columns default · disabled · invalid, rows vertical false / true; cell 419 x 231'
    axes: [vertical, disabled, invalid]
    propertyOrder: [label, show label, optional, checkboxes, description, show description, invalid text, show loading]
    # the `show loading` boolean toggles the hidden SpinnerCircle sm in `control`; `optional` toggles the hidden " (optional)" text
figmaPage: Core / Forms
figmaDocFrameNodeId: '7114:504' # = the owner's "Checkbox Documentation" frame

props:
  - name: invalid
    type: boolean
    default: false
    figmaProperty: invalid
    figmaPropertyType: variant
    figmaOptions: ['false', 'true']
  - name: disabled
    type: boolean
    default: false
    figmaProperty: disabled
    figmaPropertyType: variant # true only with invalid=false (disabled wins)
    figmaOptions: ['false', 'true']
  - name: vertical
    type: boolean
    default: false
    figmaProperty: vertical
    figmaPropertyType: variant
    figmaOptions: ['false', 'true']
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
    shownWhen: invalid=true # replaces description, with the fixed alert icon (Q5)
  - name: loading
    type: boolean
    default: false
    figmaProperty: show loading
    figmaPropertyType: boolean # plan section 2: boolean property, not a variant (unlike RadioGroup); toggles the SpinnerCircle sm in control
  - name: '[tile]'
    figmaPropertyType: excluded
    props: [tile, tileColor, hideTrigger]
    note: 'Q1: not modeled; a tile group is CheckboxTile instances placed by hand'
  - name: '[cols]'
    figmaPropertyType: excluded
    props: [cols, colsMobile, colsTablet]
    note: 'only styles tiles (checkbox.host.scss .is-tile.has-cols-N); plain Checkbox children (Q1) look the same for every value. Dropped at gate approve the default variant (17.12.2026).'
  - name: '[pass-down]'
    figmaPropertyType: excluded
    props: [labelPosition, color]
    note: 'forwarded to the children, no group-level look'
  - name: '[excluded]'
    figmaPropertyType: excluded
    props: [autoInvalidOff, control, name, readonly, value]
    note: 'behavior only; readonly looks like disabled'
  - name: '[events]'
    figmaPropertyType: excluded
    props: [dsChange, dsFocus, dsBlur]
    note: 'events, no visual effect'

anatomy: # not listed: parts are shared Field parts, owner file lists no group entry (families.md §5)
  parts: [inner, label, control, description] # JSDoc added in 3261b1a7e

states: {} # no interaction states on the group
componentStates: # variant axes, order = prop declaration order
  invalid:
    {
      figmaProperty: invalid,
      options: ['false', 'true'],
      interactive: false,
      source: 'invalid prop or invalid-text slot -> .is-danger (field.util.tsx:36)',
    }
  disabled:
    {
      figmaProperty: disabled,
      options: ['false', 'true'],
      interactive: false,
      source: 'disabled prop / fieldset disabled -> .is-disabled; slotted checkboxes pre-set disabled=true',
    }

nested:
  - childTag: ds-checkbox
    childMappingFile: ../checkbox.figma.md
    subComponent: true
    relation: wrapping
    figmaComponentKey: 90e3ea70e8528ec08fe0b51845092e45b346f38d # Checkbox set; default variant instance used
  - childTag: ds-spinner
    childMappingFile: ../../../indicators/spinner/spinner.figma.md
    figmaComponentKey: 2f13ce3e2214a1a16224a9de0b7e430676d24aa4 # SpinnerCircle set, variant `size=sm, label position=right` (field.util.tsx:77); hidden at show loading=false
  - childTag: ds-icon
    childMappingFile: ../../../media/icon/icon.figma.md
    figmaComponentKey: d04070c1ade27f4f45c16b6f93329ab3325eb206
    fixedIcon:
      glyph: alert # field.util.tsx:84, only with invalid=true (built in the full set)
      colorSource:
        default: '🧩 Component/Form/Danger/Color/Description'

slots:
  - codeSlot: ''
    figmaSlot: checkboxes
    preferred: [Checkbox]
    defaultFill: '3 x Checkbox (label position=right, checked=false), labels "Checkbox 1", "Checkbox 2", "Checkbox 3"; disabled=true: instances disabled=true; invalid=true: instances invalid=true'
    figmaPropertyKey: 'checkboxes#9116:21' # native SLOT on every variant, preferred = Checkbox set

tokens: # ids from css-token-lookup.mjs (17.12.2026); libraryKey = DS - Foundation `Design Tokens` (variableSetKey b563ad0f...). All published.
  - {
      cssVar: --ds-checkbox-group-gap-stacked,
      figmaVariable: '🧩 Component/Checkbox/Group/Gap/Stacked',
      variableId: 'VariableID:13:2673',
      libraryKey: 0d555e901b11b4d7a640d3d80c2d32f841d89b02,
      binds: 'component.itemSpacing (legend -> control -> description); control and checkboxes itemSpacing when vertical=true',
      resolved: true,
    }
  - {
      cssVar: --ds-checkbox-group-gap-inline,
      figmaVariable: '🧩 Component/Checkbox/Group/Gap/Inline',
      variableId: 'VariableID:13:2674',
      libraryKey: 23928abcbf287ab82dcb8a9ad1f667ba825e0b91,
      binds: 'control + checkboxes itemSpacing (vertical=false, tablet+)',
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
      binds: 'description.itemSpacing (alert icon -> invalid text)',
      resolved: true,
    }
  - {
      cssVar: --ds-icon-size-base,
      figmaVariable: '🧩 Component/Icon/Size/Base',
      variableId: 'VariableID:13:1599',
      libraryKey: 7b18d28dd57958612efab1d2fbce0cbee5a01a83,
      binds: 'fixed alert icon frame size (invalid=true)',
      resolved: true,
    }
  - {
      cssVar: --ds-icon-padding-base,
      figmaVariable: '🧩 Component/Icon/Padding/Base',
      variableId: 'VariableID:13:1604',
      libraryKey: 09a7cea62b1d04e9d8d4aad655ae8bcbfa614881,
      binds: 'fixed alert icon frame padding (invalid=true)',
      resolved: true,
    }
  - cssVar: --ds-form-default-label-typo-* # legend text; same variables and library keys as radio-group.figma.md (shared Field wrapper)
    figmaVariable: '🧩 Component/Form/Default/Label/Typo/*'
    resolved: true
    sameAs: ../../radio/radio-group/radio-group.figma.md
  - cssVar: --ds-form-default-description-typo-* # description / invalid text
    figmaVariable: '🧩 Component/Form/Default/Description/Typo/*'
    resolved: true
    sameAs: ../../radio/radio-group/radio-group.figma.md
  - cssVar: --ds-form-disabled-label-typo-* # legend text (disabled=true)
    figmaVariable: '🧩 Component/Form/Disabled/Label/Typo/*'
    resolved: true
    sameAs: ../../radio/radio-group/radio-group.figma.md
  - cssVar: --ds-form-disabled-description-typo-* # description text (disabled=true)
    figmaVariable: '🧩 Component/Form/Disabled/Description/Typo/*'
    resolved: true
    sameAs: ../../radio/radio-group/radio-group.figma.md
  - {
      figmaVariable: '🔗 Alias/🔤 Text/LetterSpacing/Text',
      variableId: 'VariableID:13:280',
      libraryKey: 71fe2529e3c342556d8860b5a91d676a31ab4ecb,
      binds: 'legend / description letterSpacing',
      resolved: true,
    }
  # No device: section. The gap tokens are not responsive; the grid -> flex switch at tablet is drawn as the tablet+ layout (flex row, Gap/Inline).
  # Unbindable text fields (legend, optional, description): lineHeight 150% literal, textDecoration NONE, textCase ORIGINAL.

figmaStructure:
  component: 'VERTICAL, itemSpacing Checkbox/Group/Gap/Stacked, HUG; children legend · control · description'
  legend: 'HORIZONTAL frame (visible <- show label): TEXT label (<- label) + TEXT optional " (optional)" (visible <- optional); cloned from the RadioGroup default (same Form/* bindings)'
  control: 'HORIZONTAL, itemSpacing Checkbox/Group/Gap/Inline (vertical=true: VERTICAL, Gap/Stacked); children: frame `checkboxes` (becomes SLOT at fan-out) + hidden SpinnerCircle sm (visible <- show loading)'
  description: 'HORIZONTAL gap Form/Description/Gap: TEXT description (<- description, visible <- show description); invalid=true -> alert icon + TEXT invalid text (built in the full set)'
```
