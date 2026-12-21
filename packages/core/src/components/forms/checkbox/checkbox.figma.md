# checkbox → Figma mapping

> **Status: Phases 1–8 built (02.12.2026)** — Phase 3, Copy me, Anatomy confirmed by the user; Measurements built, awaiting confirmation. Phase 4 verdict `blocked` (snapshot older than the live component, see `checkbox.figma-validation.md`) — family `ds-checkbox` (owner). Scope decision 01.12.2026
> (user): **B** — that run covered `ds-checkbox` only (sets `Checkbox` + `CheckboxTile`).
> `ds-checkbox-group` followed on 17.12.2026 as set `CheckboxGroup` (6 variants, `columns` dropped),
> see `checkbox-group/checkbox-group.figma.md`. Anatomy and measurements triage confirmed by the user.

```yaml
sets: # default set first
  - name: Checkbox
    axes: [label position, checked]
    figmaComponentKey: 90e3ea70e8528ec08fe0b51845092e45b346f38d
    figmaMasterNodeId: '7116:1033' # 42 variants, default 7114:1166
  - name: CheckboxTile # rule 1 split: `tile` changes the structure (bordered card around box + label)
    axes: [checked, hide trigger, label position, tile color]
    figmaComponentKey: 8c2193ced5dc07474396583587202c41ac330cb3
    figmaMasterNodeId: '7121:1216' # 168 variants (sparse on purpose, see Phase 2 proposal)
figmaPage: Core / Forms
figmaDocFrameNodeId: '7114:504' # "Checkbox Documentation"
checkpoints: # one line per documentation section
  copy-me: confirmed # node 7114:508, one default-variant instance, no override
  anatomy: confirmed # node 7114:510, markers A input · B slot; C label is legend only (no visual box); the instance keeps the default text `Label`
  measurements: built # node 7114:511, drawing (rows 1–7 on the default instance), sizes table (one column `Checkbox`, 13 rows: 7 drawn + 3 CheckboxTile + 3 CheckboxGroup rows 11–13 (9120:652, 9120:660, 9120:668), table-only rows without marker), behavior card (hug, wraps); awaiting confirmation
  variations: confirmed # node 9139:3319, CheckboxTile + CheckboxGroup set defaults (17.12.2026)

variations:
  figmaSectionNodeId: '9139:3319' # the kind=variations Section in the Documentation column
  sets:
    - set: CheckboxTile
      previewNodeId: 'I9139:3319;2192:7515;2192:5066;9139:3321'
      entries:
        - caption: default
          props: {}
          snapshot: missing # test/checkbox.visual.html renders the tile only through ds-checkbox-group, no `ds-checkbox tile` case
          nodeId: 'I9139:3319;2192:7515;2192:5066;9139:3321;2192:7499;9139:3384'
    - set: CheckboxGroup
      previewNodeId: 'I9139:3319;2192:7515;2192:5066;9139:3376'
      entries:
        - caption: default
          props: {}
          snapshot: group-cols-1-default
          nodeId: 'I9139:3319;2192:7515;2192:5066;9139:3376;2192:7499;9139:3403'

family:
  owner: ds-checkbox
  members:
    - {
        tag: ds-checkbox-group,
        file: checkbox-group/checkbox-group.figma.md,
        relation: wrapping,
        status: 'set CheckboxGroup built and reviewed 17.12.2026, master 9116:163 (see checkbox-group/checkbox-group.figma.md)',
      }

anatomy: # final letters follow the drawing, left to right (Phase 7, 02.12.2026)
  - letter: A
    part: input
    description: 'The native HTML input element.'
  - letter: B
    part: slot
    description: 'The content slot wrapper.'
  - letter: C
    part: label
    description: 'The label wrapper element (box and text together, no visual box).'
    marker: false # no fill / border — legend only (like ds-pagination's `navigation`); user decision 02.12.2026: with a marker, `slot` + `label` read as two separate things
  - letter: D
    part: hint
    description: 'The hint slot wrapper.'
    excluded: true # part="hint" renders only with slot="hint" content; ds-hint is not in Figma yet, so no instance can show it — not drawn (user decision 01.12.2026)
# The check mark is a CSS ::after mask on the input, not a part.

props:
  - name: label # string prop, default slot fallback text (`<slot>{this.label}</slot>`, checkbox.tsx:309)
    type: string
    figmaProperty: label
    figmaPropertyType: text
    node: slot # the text layer is named after the part it sits in (`slot`), the property after the code prop (`label`) — renamed 02.12.2026 (user decision); the anatomy part `label` is the wrapper around box + text
    default: Label
  - name: labelPosition
    type: enum
    options: [left, top, right]
    default: right
    figmaProperty: label position
    figmaPropertyType: variant
    figmaOptions: [right, left, top] # code default first, then source order
  - name: checked
    type: boolean
    default: false
    figmaProperty: checked
    figmaPropertyType: variant # changes box fill, border and shows the check glyph
    figmaOptions: ['false', 'true']
  - name: disabled
    type: boolean
    default: false
    figmaProperty: disabled
    figmaPropertyType: component state (blocked) # true only with state=default
  - name: readonly
    figmaPropertyType: excluded
    note: 'Adds the same `is-disabled` class as `disabled` (checkbox.tsx:287) — identical look, no own variant.'
  - name: invalid
    type: boolean
    default: false
    figmaProperty: invalid
    figmaPropertyType: component state (interactive) # hover / active tokens exist (Invalid/*)
  - name: tile
    type: boolean
    default: false
    figmaPropertyType: top-level-split (rule 1) # → CheckboxTile
  - name: tileColor
    type: enum
    options: [purple, green, yellow, red]
    figmaProperty: tile color
    figmaPropertyType: variant # CheckboxTile only, effect only when checked
    figmaOptions: [default, purple, green, yellow, red]
  - name: hideTrigger
    type: boolean
    default: false
    figmaProperty: hide trigger
    figmaPropertyType: variant # CheckboxTile only: box hidden, whole tile is the trigger
    figmaOptions: ['false', 'true']
  - name: '[excluded]'
    figmaPropertyType: excluded
    props: [name, value, required, autoInvalidOff, cols, colsTablet, colsMobile, groupDisabled, groupReadonly]
    note: 'name / value / required / autoInvalidOff: form behavior, no visual effect. cols / colsTablet / colsMobile / groupDisabled / groupReadonly: @internal, set by ds-checkbox-group; groupDisabled / groupReadonly give the same `is-disabled` look as disabled / readonly (added by #408, found in the Phase 4 coverage check 02.12.2026).'
  - name: '[events]'
    figmaPropertyType: excluded
    props: [dsFocus, dsBlur, dsChange]
    note: 'events, no visual effect'
  - name: '(slot hint)'
    figmaPropertyType: excluded
    note: 'ds-hint is not in Figma yet (needs ds-drawer / ds-popup). User decision 01.12.2026.'

states:
  figmaProperty: state
  options: [default, hover, active] # focus ignored (:focus-visible, checkbox.mixin.scss:163)
  sources:
    hover: ':hover (checkbox.mixin.scss:109, :168, :188; tile: checkbox.host.scss:86)'
    active: ':active (checkbox.mixin.scss:115, :175, :195; tile: checkbox.host.scss:92)'
componentStates:
  disabled:
    {
      figmaProperty: disabled,
      options: ['false', 'true'],
      interactive: false,
      source: '_disabled-vars: pointer-events none, hover/active tokens mapped to the disabled color (checkbox.mixin.scss:239)',
    }
  invalid:
    {
      figmaProperty: invalid,
      options: ['false', 'true'],
      interactive: true,
      source: '_invalid-vars keeps hover / active tokens (Invalid/*, checkbox.mixin.scss:215); only `.is-invalid:not(.is-disabled)`',
    }

nested:
  - childTag: ds-icon # not in code (check mark is a CSS mask) — drawn with the library glyph IconCheck, the same shape as the mask scaled 14 → 16
    childMappingFile: ../../media/icon/icon.figma.md
    glyph: IconCheck # Icon glyphs frame 6161:234, node 6162:268
    figmaComponentKey: 282d3a14c16c137bc49d0f0f99b6bbb03b913ede
    iconSlot: false # fixed icon (conventions/content-selection-and-mitigations.md → "Fixed icons"): nested directly, no INSTANCE_SWAP
    visibleWhen: checked=true
    size: '~16 px = 70 % of the 24 px box (mask-size 70 %, checkbox.mixin.scss:215) — literal, no token'
    colorSource:
      default: 'Checkbox/Checked/Color/Icon/Base (--ds-checkbox-checked-color-icon-base)'
      disabled: 'Checkbox/Checked/Color/Icon/Base' # code keeps the same icon color; only fill / border change
  - childTag: ds-checkbox-group
    childMappingFile: checkbox-group/checkbox-group.figma.md
    subComponent: true
    relation: wrapping
    figmaComponentKey: 2a2aa034bc4702db6d3abff6b2d1b52b8c45e682 # set CheckboxGroup 9116:163, built 17.12.2026

slots: [] # default slot is a text prop (label); `hint` is excluded

tokens:
  # sizes — static
  - { cssVar: --ds-checkbox-size, figmaVariable: '🧩 Component/Checkbox/Size', resolved: true } # 24
  - { cssVar: --ds-checkbox-border-width, figmaVariable: '🧩 Component/Checkbox/Border/Width', resolved: true } # 2
  - { cssVar: --ds-checkbox-radius, figmaVariable: '🧩 Component/Checkbox/Radius', resolved: true } # 4
  - { cssVar: --ds-checkbox-gap, figmaVariable: '🧩 Component/Checkbox/Gap', resolved: true } # 8
  - { cssVar: --ds-checkbox-min-height, figmaVariable: '🧩 Component/Checkbox/MinHeight', resolved: true } # 48
  - { cssVar: --ds-checkbox-padding-block, figmaVariable: '🧩 Component/Checkbox/Padding/Block', resolved: true } # 4
  - { cssVar: --ds-checkbox-label-typo, figmaVariable: '🧩 Component/Checkbox/Label/Typo/*', resolved: true } # FontFamily · FontSize · FontWeight · LineHeight · LetterSpacing · TextDecoration · TextTransform; 16 / 400 / 1.5 (measured); LineHeight / LetterSpacing / TextDecoration / TextTransform STRING → resolved literals
  # label colors
  - {
      cssVar: '--ds-checkbox-label-color-<base|hover|active|disabled>',
      figmaVariable: '🧩 Component/Checkbox/Label/Color/<Base|Hover|Active|Disabled>',
      resolved: true,
    }
  - {
      cssVar: '--ds-checkbox-invalid-color-label-<base|hover|active>',
      figmaVariable: '🧩 Component/Checkbox/Invalid/Color/Label/<Base|Hover|Active>',
      resolved: true,
    }
  # box — unchecked
  - {
      cssVar: '--ds-checkbox-unchecked-color-border-<base|hover|active|disabled>',
      figmaVariable: '🧩 Component/Checkbox/Unchecked/Color/Border/<Base|Hover|Active|Disabled>',
      resolved: true,
    }
  - {
      cssVar: '--ds-checkbox-unchecked-color-background-<hover|active|disabled>',
      figmaVariable: '🧩 Component/Checkbox/Unchecked/Color/Background/<Hover|Active|Disabled>',
      resolved: true,
    } # base background is `transparent` in code (no token) → no fill
  - {
      cssVar: '--ds-checkbox-invalid-unchecked-color-border-<base|hover|active>',
      figmaVariable: '🧩 Component/Checkbox/Invalid/Unchecked/Color/Border/<Base|Hover|Active>',
      resolved: true,
    }
  - {
      cssVar: '--ds-checkbox-invalid-unchecked-color-background-<hover|active>',
      figmaVariable: '🧩 Component/Checkbox/Invalid/Unchecked/Color/Background/<Hover|Active>',
      resolved: true,
    }
  # box — checked
  - {
      cssVar: '--ds-checkbox-checked-color-background-<base|hover|active|disabled>',
      figmaVariable: '🧩 Component/Checkbox/Checked/Color/Background/<Base|Hover|Active|Disabled>',
      resolved: true,
    }
  - {
      cssVar: '--ds-checkbox-checked-color-border-<base|hover|active|disabled>',
      figmaVariable: '🧩 Component/Checkbox/Checked/Color/Border/<Base|Hover|Active|Disabled>',
      resolved: true,
    }
  - {
      cssVar: --ds-checkbox-checked-color-icon-base,
      figmaVariable: '🧩 Component/Checkbox/Checked/Color/Icon/Base',
      resolved: true,
    }
  - {
      cssVar: '--ds-checkbox-invalid-checked-color-background-<base|hover|active>',
      figmaVariable: '🧩 Component/Checkbox/Invalid/Checked/Color/Background/<Base|Hover|Active>',
      resolved: true,
    }
  - {
      cssVar: '--ds-checkbox-invalid-checked-color-border-<base|hover|active>',
      figmaVariable: '🧩 Component/Checkbox/Invalid/Checked/Color/Border/<Base|Hover|Active>',
      resolved: true,
    }
  # tile
  - { cssVar: --ds-checkbox-tile-padding, figmaVariable: '🧩 Component/Checkbox/Tile/Padding', resolved: true } # 16
  - {
      cssVar: --ds-checkbox-tile-border-width,
      figmaVariable: '🧩 Component/Checkbox/Tile/Border/Width',
      resolved: true,
    } # 2
  - { cssVar: --ds-checkbox-tile-radius, figmaVariable: '🧩 Component/Checkbox/Tile/Radius', resolved: true } # 4
  - {
      cssVar: '--ds-checkbox-tile-color-border-<base|hover|active>',
      figmaVariable: '🧩 Component/Checkbox/Tile/Color/Border/<Base|Hover|Active>',
      resolved: true,
    } # checked tile border = Checked/Color/Background/Base (checkbox.host.scss:99)
  - {
      cssVar: '--ds-checkbox-tile-color-background-<hover|active>',
      figmaVariable: '🧩 Component/Checkbox/Tile/Color/Background/<Hover|Active>',
      resolved: true,
    }
  - {
      cssVar: '--ds-checkbox-tile-<default|purple|green|yellow|red>-color-background',
      figmaVariable: '🧩 Component/Checkbox/Tile/<Default|Purple|Green|Yellow|Red>/Color/Background',
      resolved: true,
    } # checked fill: `default` only with hide trigger (checkbox.host.scss:135), color variants with tile color (:140)
  - {
      cssVar: '--ds-checkbox-invalid-tile-color-background-<hover|active>',
      figmaVariable: '🧩 Component/Checkbox/Invalid/Tile/Color/Background/<Hover|Active>',
      resolved: true,
    }
  - {
      cssVar: '--ds-checkbox-invalid-tile-color-border-<hover|active>',
      figmaVariable: '🧩 Component/Checkbox/Invalid/Tile/Color/Border/<Hover|Active>',
      resolved: true,
    }
  # not modeled: tile icon tints (nested ds-brand-icon only), tile gutter (group columns), focus ring (ignored)
  - {
      cssVar: --ds-checkbox-tile-color-icon-disabled,
      figmaVariable: '🧩 Component/Checkbox/Tile/Color/Icon/Disabled',
      resolved: true,
      modeled: false,
    } # brand icon tint
  - {
      cssVar: '--ds-checkbox-invalid-tile-color-icon-<base|hover|active>',
      figmaVariable: '🧩 Component/Checkbox/Invalid/Tile/Color/Icon/<Base|Hover|Active>',
      resolved: true,
      modeled: false,
    }
  - {
      cssVar: --ds-checkbox-tile-gutter,
      figmaVariable: '🧩 Component/Checkbox/Tile/Gutter',
      resolved: true,
      modeled: false,
    } # between tile columns, group only
  - {
      cssVar: --ds-checkbox-focus-color,
      figmaVariable: '🧩 Component/Checkbox/Focus/Color',
      resolved: true,
      modeled: false,
    } # focus ignored
  - {
      value: 320,
      binds: 'CheckboxTile variant root width',
      bind: false,
      reason: 'no token: code is display block / flex 0 0 100% (fills its container); 320 is the representation width, designers stretch the instance (same as RadioTile)',
    }

# No device: section — no breakpoint mixin in the checkbox styles.

completeness: # Phase 1 step 5b — no gap
  box:
    [
      width / height (Checkbox/Size),
      fill (Checked/Background or none),
      border color + width (Border/Width),
      radius (Radius),
    ]
  check-glyph: [IconCheck instance, fill (Checked/Color/Icon/Base), size ~16 literal]
  label-text:
    [family, size, weight, line-height, letter-spacing, decoration, transform (Label/Typo/*), color (Label/Color/*)]
  row: [gap (Gap), padding Y (Padding/Block), min height (MinHeight)]
  tile-card:
    [
      padding (Tile/Padding),
      border width + color (Tile/Border/Width,
      Tile/Color/Border/*),
      radius (Tile/Radius),
      fill (Tile/<Color>/Color/Background),
    ]

measurements: # confirmed by the user 01.12.2026, measured on the dev server (checked=false, state default)
  drawnOption: base
  drawnState: default
  options: [] # no size axis → one column headed `Checkbox`
  behavior: # one entry per set, like radio.figma.md
    Checkbox: { width: hug, overflow: wrap } # probe: label shrinks to content (72.8 px for "Label"); 240 px wrapper: label wraps, box stays 24 × 24. Built 21.12.2026 (Figma comment 2047447060): every variant FIXED at its hug width (73, top 41), height HUG, `slot` FILL + auto height, so a narrowed instance wraps; a longer label needs a wider box
    CheckboxTile: { width: fill, overflow: wrap } # host display block, flex 0 0 100%, label width 100% (checkbox.host.scss:69-75). Built 17.12.2026 like RadioTile: variant root FIXED 320, `slot` FILL + auto height (Figma review comment 2048283760)
  rows:
    - {
        property: Box size,
        set: Checkbox,
        kind: size,
        group: fixed,
        show: drawn,
        instance: main,
        source: checkbox.mixin.scss:107,
        values: { base: { px: 24, token: 🧩 Component/Checkbox/Size } },
      }
    - {
        property: Min height,
        set: Checkbox,
        kind: size,
        group: limit,
        show: drawn,
        instance: main,
        source: checkbox.mixin.scss:107,
        values: { base: { px: 48, token: 🧩 Component/Checkbox/MinHeight } },
      } # binds: content is 24 + 8 = 32 px
    - {
        property: Padding Y,
        set: Checkbox,
        kind: spacing,
        group: inner spacing,
        show: drawn,
        instance: main,
        source: checkbox.mixin.scss:105,
        values: { base: { px: 4, token: 🧩 Component/Checkbox/Padding/Block } },
      }
    - {
        property: Gap,
        set: Checkbox,
        kind: spacing,
        group: inner spacing,
        show: drawn,
        instance: main,
        source: checkbox.mixin.scss:100,
        values: { base: { px: 8, token: 🧩 Component/Checkbox/Gap } },
      }
    - {
        property: Border width,
        set: Checkbox,
        kind: shape,
        group: fixed,
        show: drawn,
        instance: main,
        source: checkbox.mixin.scss:151,
        values: { base: { px: 2, token: 🧩 Component/Checkbox/Border/Width } },
      }
    - {
        property: Radius,
        set: Checkbox,
        kind: shape,
        group: fixed,
        show: drawn,
        instance: main,
        source: checkbox.mixin.scss:152,
        values: { base: { px: 4, token: 🧩 Component/Checkbox/Radius } },
      }
    - {
        property: Text (label),
        set: Checkbox,
        kind: type,
        group: typography,
        show: drawn,
        instance: main,
        source: checkbox.mixin.scss:104,
        values: { base: { px: 16, token: 🧩 Component/Checkbox/Label/Typo, weight: 400, lineHeight: 24 } },
      }
    - {
        property: Check size,
        set: Checkbox,
        kind: size,
        group: derived,
        show: skip,
        reason: 'mask-size 70 % of the box (≈ 16.8 px), a ratio with no token',
        values: { base: { px: 16.8 } },
      }
    - {
        property: Padding,
        set: CheckboxTile,
        kind: spacing,
        group: inner spacing,
        show: table,
        reason: 'CheckboxTile is not drawn: table row without a marker bubble (user-confirmed triage 01.12.2026)',
        source: checkbox.host.scss:76,
        values: { base: { px: 16, token: 🧩 Component/Checkbox/Tile/Padding } },
      }
    - {
        property: Border width,
        set: CheckboxTile,
        kind: shape,
        group: fixed,
        show: table,
        source: checkbox.host.scss:79,
        values: { base: { px: 2, token: 🧩 Component/Checkbox/Tile/Border/Width } },
      }
    - {
        property: Radius,
        set: CheckboxTile,
        kind: shape,
        group: fixed,
        show: table,
        source: checkbox.host.scss:80,
        values: { base: { px: 4, token: 🧩 Component/Checkbox/Tile/Radius } },
      }
    - {
        property: Gap (stacked),
        set: CheckboxGroup,
        kind: spacing,
        group: inner spacing,
        show: table,
        reason: 'wrapping sub-component (user-confirmed 17.12.2026)',
        source: checkbox-group.host.scss:47 + checkbox-group.mixin.scss:6,
        values: { base: { px: 4, token: 🧩 Component/Checkbox/Group/Gap/Stacked } },
      }
    - {
        property: Gap (inline),
        set: CheckboxGroup,
        kind: spacing,
        group: inner spacing,
        show: table,
        reason: 'wrapping sub-component; tablet/desktop layout (mobile: stacked 4)',
        source: checkbox-group.mixin.scss:10,
        values: { base: { px: 16, token: 🧩 Component/Checkbox/Group/Gap/Inline } },
      }
    - {
        property: Gap (description),
        set: CheckboxGroup,
        kind: spacing,
        group: inner spacing,
        show: table,
        reason: 'wrapping sub-component; alert icon → invalid text',
        source: form.mixin.scss:154,
        values: { base: { px: 4, token: 🧩 Component/Form/Description/Gap } },
      }
```

## Notes

- **Visual snapshots:** `test/checkbox.visual.html` renders the tile mostly through `ds-checkbox-group`
  (`tile`, `tile-color`, `hide-trigger` set on the group, then forwarded). A `CheckboxTile` variation
  needs a snapshot case with `ds-checkbox tile` directly — Phase 2 lists the cases to add.
- **Tile + checked + no color:** border navy, fill transparent; fill only with `tile color` or `hide trigger`.
- **Hide trigger:** the input becomes the whole tile (456 × 56 at a 460 px container), no border, no box,
  the checked tile shows `Tile/Default/Color/Background`.

## Phase 2 proposal (01.12.2026) — awaiting sign-off

**Grouping:** two sets, `Checkbox` (default) and `CheckboxTile` (rule 1: the tile is a bordered card
around box and label). `ds-checkbox-group` deferred. Build order: `Checkbox` → `CheckboxTile`. Stacks
in the doc frame: `Checkbox`, `CheckboxTile`, each with a `sub-label`.

| Code                                                                  | Figma                                                                                                                 |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `label` (text)                                                        | text property `label`, default `Label` (both sets)                                                                    |
| `labelPosition`                                                       | variant `label position`: `right · left · top`                                                                        |
| `checked`                                                             | variant `checked`: `false · true`; the nested `IconCheck` exists only in `checked=true`                               |
| `:hover` / `:active`                                                  | variant `state`: `default · hover · active` (column axis)                                                             |
| `disabled`                                                            | variant `disabled`, blocked: `true` only with `state=default`; `readonly` excluded                                    |
| `invalid`                                                             | variant `invalid`, interactive: `true` crossed with every `state`; `invalid` + `disabled` not crossed (disabled wins) |
| `tile`                                                                | top-level split → `CheckboxTile`                                                                                      |
| `tileColor`                                                           | `CheckboxTile` only: variant `tile color`: `default · purple · green · yellow · red`                                  |
| `hideTrigger`                                                         | `CheckboxTile` only: variant `hide trigger`: `false · true`                                                           |
| nested check glyph                                                    | `IconCheck` (library, key 282d3a14…) nested directly, ~16 px, fill `Checked/Color/Icon/Base`                          |
| `hint` slot, `name`, `value`, `required`, `readonly`, `cols*`, events | excluded (see props)                                                                                                  |

**Column axis (`state`):** `default · hover · active` | `disabled` | `invalid` `default · hover · active` = 7 columns.

```
Checkbox — rows: checked (outer) > label position; columns: state
                            default  hover  active | disabled | invalid: default  hover  active
checked=false  right        [cell]   [cell] [cell] | [cell]   | [cell]   [cell]  [cell]
               left         …
               top          …
checked=true   right · left · top   (3 rows, same columns)
```

**Count `Checkbox`:** 3 `label position` × 2 `checked` × 7 columns = **42**.

```
CheckboxTile — rows: checked > hide trigger > label position > tile color; columns: state (same 7)
checked=false  hide trigger=false   label position: right · left · top      (tile color: default only)   3 rows
               hide trigger=true    label position: right only               (box hidden)               1 row
checked=true   hide trigger=false   label position (3) × tile color (5)                                 15 rows
               hide trigger=true    label position: right only × tile color (5)                         5 rows
```

**Count `CheckboxTile`:** 24 rows × 7 columns = **168** (sparse on purpose, see below). **Total 210 ≤ 500.**

**Variations:** the set defaults of `CheckboxTile` and `CheckboxGroup` are shown since 17.12.2026 (no `show` boolean in the family, so no further entries).
**Snapshots:** nothing to add.

### Gate questions

1. **Sparse combos in `CheckboxTile`** (a full cross would be 3 × 2 × 2 × 5 × 7 = 420): the code renders `tile color` only
   when `checked`, and with `hide trigger` the box is invisible so `label position` has no effect. Variants that would look
   identical to another one are left out. **Recommend:** yes (168 variants instead of 420).
2. **`disabled` + `invalid` not crossed** (the code gives disabled precedence). **Recommend:** yes.
3. **Text color in `CheckboxTile` hover/active:** the code changes border and fill, the label color follows
   `Label/Color/Hover|Active` as in `Checkbox`. **Recommend:** same label tokens in both sets.

## Open questions

- **`hide trigger` (02.12.2026, user's call: keep, clarify later).** A tile without a visible box looks wrong to the
  user; the code does it on purpose (`checkbox.host.scss:102`). Kept in `CheckboxTile` (`hide trigger=true`, 42 variants).
  Question, a11y check and the "remove" path: `docs/CODE_TO_FIGMA_TODOS.md` → "a checkbox tile without a visible box".
