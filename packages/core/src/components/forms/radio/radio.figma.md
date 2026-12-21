# radio → Figma mapping

Plan: `docs/plans/components/ds-radio-figma-plan.md` (gate decisions Q1–Q9 approved by the human
03.12.2026). Family: owner `ds-radio`, wrapping sub-component `ds-radio-group`
(`radio-group/radio-group.figma.md`). Sets in build order: `Radio` → `RadioTile` → `RadioGroup`.

```yaml
sets: # filled in by ds-figma-build
  - name: Radio # default set, 42 variants (7 cols × 6 rows), stack 7220:1517
    axes: [checked, label position] # + state / disabled / invalid (states:, componentStates:)
    figmaComponentKey: 5a67312a6bbf11ae9d2f0a75bfe9d7b2221b7e8d
    figmaMasterNodeId: '7220:1588'
    defaultVariantNodeId: '7203:1538' # the approved default, top-left cell
    propertyKeys: {
        label: 'label#7220:0',
        show label: 'show label#7220:1',
        show hint: 'show hint#7220:2',
        hint: 'hint#7220:3',
      } # re-keyed by combineAsVariants (was 7203:x)
  - name: RadioTile # split (gate Q1): bordered padded box + absolute hint; 420 variants (7 × 60), stack 7223:1517
    axes: [checked, hide trigger, label position, tile color]
    figmaComponentKey: c143e370d7490f04e646891c0f061c100b9624a7
    figmaMasterNodeId: '7223:1596'
    defaultVariantNodeId: '7223:1588'
    propertyKeys:
      { label: 'label#7223:0', show label: 'show label#7223:2', show hint: 'show hint#7223:4', hint: 'hint#7223:6' }
figmaPage: Core / Forms # page 6938:423
figmaDocFrameNodeId: '7201:1519' # "Radio Documentation", appended last to Documentation Frames 6938:426; header re-set 03.12.2026 (status=review, v0.2.0, links)
# review frame 7203:1517 and template stacks Primary / Inverted removed at fan-out (03.12.2026). Sets 7201:1529 = Radio, RadioTile, RadioGroup.
header:
  lead: 'Radio renders a radio button form control for selecting one option from a group with optional label and help text.' # radio.tsx JSDoc lead
  links:
    storybook: https://helvetia-design.vercel.app/?path=/docs/components-forms-radio-radio--radio # RADIO_DOC_CONFIG.tabs[0].storyId
    toky: https://helvetia-toky.vercel.app?filter=radio # 🧩 Component/Radio/*
    github: https://github.com/helvetia-design/system/tree/main/packages/core/src/components/forms/radio
checkpoints:
  mapping: done # 03.12.2026 — triage has no "ask" rows; two precedent-based rows flagged in Notes
  defaultVariant: approved # human, 03.12.2026 — node 7203:1538. Also kept (same gate): drawnState default although the row outline is invisible in every state; RadioTile padding / border / radius in the sizes table only, not drawn (both from the approved Checkbox measurements)
  review: done # 03.12.2026 — radio.figma-validation.md: blocked (0 Figma fails; Variations not verified, F10; code-side F11), 1 mapping-only repair
  tileStateRepair: approved # 03.12.2026 — human gate decision (plan §3 "disabled/invalid tiles ignore tile color"), code radio.host.scss:136/141. RadioTile 7223:1596 kept at 420 (full grid, axes uniform); 108 checked disabled/invalid cells (tile color≠base or hide trigger=true) rebound to the base-tile label fill/stroke. Review re-run (iteration 2): 0 Figma fails
  fullSet: approved # built 03.12.2026 — Radio 42, RadioTile 420, RadioGroup 16, Variations filled, header re-set. RadioTile and RadioGroup first variants were not shown on their own before fan-out (one stretch); the human approves all three sets + header + Variations together
  copyMe: approved # 03.12.2026 — Section 7201:1523 › Preview slot: one Radio default instance (7238:1664), 73 × 48, 0 overrides, width hug; template Component removed
  anatomy: approved # 03.12.2026 — RadioTile (show hint) instance: tile shows the label box, the only variant with every part visible; 4 markers, legend verbatim from @part JSDoc, legend items FILL + wrapping description (C was 669 > 656)
  measurements: approved # 03.12.2026 — Section 7201:1526: drawing (Radio default 292,100 + Radio (checked) 292,270 for the dot; markers 1–7, geometry mirrors the approved Checkbox drawing, no radius marker: circle), sizes table 17 rows (Radio 1–7, RadioTile 8–10, RadioGroup 11–17 table-only), behavior: Radio Hug ↔ · Wraps (220 wide), RadioTile Fill ↔ (360 column)

anatomy: # @part tags match part= in render() (radio.tsx:473,476,491,496). Letters follow the drawing left → right (Section 7201:1525: RadioTile default instance 7240:1666 with show hint=true, 03.12.2026)
  - letter: A
    part: input
    description: 'The radio circle, a native `input[type=radio]` that shows a dot when checked.'
  - letter: B
    part: slot
    description: 'The label text: the default slot content, or the `label` prop when the slot is empty.'
  - letter: C
    part: label
    description: 'The clickable row (a bordered box in tile layout) that holds the control, its label and the hint.'
  - letter: D
    part: hint
    description: 'The wrapper around the slotted `ds-hint`. It is pinned to the top-right corner in tile layout.' # conditional (slot="hint"); drawn as the empty hint SLOT (ds-hint not in Figma, gate Q4)
  # ds-radio-group is wrapping (families.md §5): no anatomy entry

props:
  - name: checked
    type: boolean
    default: false
    figmaProperty: checked
    figmaPropertyType: variant # same layers; tokens change and the dot (Dot/Size) appears
    figmaOptions: [false, true]
  - name: labelPosition
    type: enum
    options: [left, top, right]
    default: right
    figmaProperty: label position
    figmaPropertyType: variant
    figmaOptions: [right, left, top] # code default first
  - name: tile
    type: boolean
    default: false
    figmaPropertyType: top-level-split # Radio (false) / RadioTile (true), gate Q1
  - name: tileColor
    type: enum
    options: [purple, green, yellow, red]
    default: '(unset)'
    figmaProperty: tile color
    figmaPropertyType: variant # RadioTile only; full cross (gate Q2, 420 variants)
    figmaOptions: [default, purple, green, yellow, red] # default = unset
  - name: hideTrigger
    type: boolean
    default: false
    figmaProperty: hide trigger
    figmaPropertyType: variant # RadioTile only; input layer visible=false on true
    figmaOptions: [false, true]
  - name: label
    type: string # code default ''; consumer-authored (prop or default slot)
    figmaProperty: label
    figmaPropertyType: text
    node: slot # text layer named after @part slot (Checkbox precedent)
    default: Label
  - name: '[show label]'
    figmaProperty: show label
    figmaPropertyType: boolean # default true; off = the no-label radio (gate Q3). Code keeps the 8px gap with an empty #slot (radio.tsx:491-494) — Measurements behavior card
    default: true
  - name: '[hint slot]'
    type: slot
    figmaProperty: hint
    figmaPropertyType: slot # see slots:, gate Q4
  - name: cols
    type: enum
    drivenBy: ds-radio-group.cols
    figmaPropertyType: excluded # @internal; tile flex-basis inside a group only (gate Q6)
  - name: colsMobile
    type: enum
    drivenBy: ds-radio-group.colsMobile
    figmaPropertyType: excluded
  - name: colsTablet
    type: enum
    drivenBy: ds-radio-group.colsTablet
    figmaPropertyType: excluded
  - name: groupDisabled
    type: boolean
    drivenBy: ds-radio-group.disabled
    figmaPropertyType: excluded # @internal; renders as disabled=true
  - name: groupReadonly
    type: boolean
    drivenBy: ds-radio-group.readonly
    figmaPropertyType: excluded # @internal; renders as disabled=true
  - name: readonly
    type: boolean
    figmaPropertyType: excluded
    note: 'adds is-readonly (no is-disabled): looks like the enabled default state, no hover/active feedback; no Figma variant (F8 resolved)'
  - name: '[excluded]'
    figmaPropertyType: excluded
    props: [autoInvalidOff, name, required, value]
    note: 'no visual effect'

states:
  figmaProperty: state
  options: [default, hover, active] # focus ignored
  sources:
    hover: ':hover on label / input (radio.mixin.scss:101-109,164-196); tile radio.host.scss:85-90'
    active: ':active (radio.mixin.scss:111-113,171-200); tile radio.host.scss:92-95'
  # CSS transitions (0.3s ease-in-out, radio.mixin.scss) are not copied into Figma
componentStates:
  invalid:
    {
      figmaProperty: invalid,
      options: [false, true],
      interactive: true,
      source: 'invalid prop; .is-invalid:not(.is-disabled) swaps vars only, hover/active still apply (radio.mixin.scss)',
    }
  disabled: {
      figmaProperty: disabled,
      options: [false, true],
      interactive: false,
      source: 'disabled prop; pointer-events: none (radio.mixin.scss _disabled-vars)',
    } # true only with state=default; invalid+disabled renders as disabled (no combo)

nested:
  - childTag: ds-radio-group
    childMappingFile: radio-group/radio-group.figma.md
    subComponent: true
    relation: wrapping # renders ds-radio inside its default slot
    figmaComponentKey: e44d5bb52ea83ef689eb62e9c447d0e142e38359 # RadioGroup, from radio-group.figma.md → sets[0]
  # ds-brand-icon: consumer tile content only, not built (gate Q5). ds-hint: not in Figma (gate Q4)

slots:
  - codeSlot: hint
    figmaSlot: hint
    part: hint
    position: last # after `label` (Radio: in the flex flow, #hint display: contents; RadioTile: absolute top-right, inset Tile/Padding)
    content: open
    preferred: [] # ds-hint not in Figma yet — follow-up (gate Q4)
    defaultFill: empty
    figmaPropertyKey: 'hint#7220:3' # Radio; RadioTile 'hint#7223:6'
    showPropertyKey: 'show hint#7220:2' # `show hint`, default false; RadioTile 'show hint#7223:4'

variations:
  figmaSectionNodeId: '7201:1524'
  sets:
    - set: Radio
      previewNodeId: 'I7201:1524;2192:7515;2192:5066;7201:1675'
      entries:
        - {
            caption: 'show hint · right',
            props: { show hint: true, label position: right },
            snapshot: hint-right,
            nodeId: 'I7201:1524;2192:7515;2192:5066;7201:1675;2192:7499;7230:1997',
          }
        - {
            caption: 'show hint · left',
            props: { show hint: true, label position: left },
            snapshot: hint-left,
            nodeId: 'I7201:1524;2192:7515;2192:5066;7201:1675;2192:7499;7230:2010',
          }
        - {
            caption: 'show hint · top',
            props: { show hint: true, label position: top },
            snapshot: hint-top,
            nodeId: 'I7201:1524;2192:7515;2192:5066;7201:1675;2192:7499;7230:2026',
          }
    - set: RadioTile
      previewNodeId: 'I7201:1524;2192:7515;2192:5066;7230:1980'
      entries: # entries / entry frames and both instances FILL (width: fill), 21.12.2026
        - {
            caption: default,
            props: {},
            snapshot: missing,
            nodeId: 'I7201:1524;2192:7515;2192:5066;7230:1980;2192:7499;9178:3365',
          } # set default, added 21.12.2026 (PHASE-3-BUILD-SET.md → "Variations")
        - {
            caption: 'show hint',
            props: { show hint: true },
            snapshot: tile-hint,
            nodeId: 'I7201:1524;2192:7515;2192:5066;7230:1980;2192:7499;7230:2042',
          } # absolute top-right
    - set: RadioGroup # set default only (no show boolean defaulting to false), added 21.12.2026
      previewNodeId: '9178:3366'
      entries:
        - {
            caption: default,
            props: {},
            snapshot: field, # label + description + Radio 1 / Radio 2, same as the default variant
            nodeId: '9178:3400',
          }
  # snapshots: the hint cases render a ds-hint, Figma shows the empty hint SLOT (ds-hint not in Figma, gate Q4)

figmaStructure: # Radio default variant as built
  component: 'the COMPONENT is the label row: horizontal auto-layout, counter-axis center, itemSpacing Radio/Gap, padding top/bottom Radio/Padding/Block, minHeight Radio/MinHeight, no fill, no stroke, HUG × HUG'
  input: 'FRAME `input` 24 × 24 (Radio/Size both), cornerRadius Radio/Radius, INSIDE stroke Radio/Border/Width; `dot` child (Radio/Dot/Size, Radio/Radius, centered) only on checked=true'
  label: 'TEXT `slot` "Label", HUG; FontFamily / FontWeight (fontStyle) / FontSize bound, letterSpacing ← Alias LetterSpacing/Text, lineHeight 150% literal; fill Radio/Label/Color/Base; text property `label`, visible ← `show label`'
  hint: 'SLOT `hint` (empty, visible ← `show hint`), last'
  labelPosition: 'left = row-reverse of DOM [input, slot, hint] → child order (hint, slot, input); top = vertical layout, column-reverse → (hint, slot, input), counter-axis center'
  tile: 'RadioTile: same row + padding Radio/Tile/Padding (all sides), INSIDE stroke Radio/Tile/Border/Width, cornerRadius Radio/Tile/Radius, width fixed 320; slot FILL (right/left), HUG centered (top); with a hint the slot gets inline-end padding Radio/Tile/Hint/Reserve (2rem = 24px trigger + 8px gap; code token --ds-radio-tile-hint-reserve, no Figma variable id yet — pending figma-sync, bind then); hint ABSOLUTE, constraints right/top, x/y = 320 − 16 − 24 / 16 (Tile/Padding value as a literal position — x/y are not bindable); hide trigger=true → input visible=false (structural, no property)'
  dot: 'FRAME `dot` in `input` (layoutMode NONE), x/y centered, constraints CENTER/CENTER'
  tileStroke: 'hover/active stroke = Tile/Color/Border/Hover|Active (Invalid/Tile/… when invalid) for checked tiles too — label:hover border-color overrides the checked base border (radio.host.scss:85-95)'
  tileFill: 'checked + (tile color≠default or hide trigger) → that color fill, enabled only. disabled / invalid cells ignore tile color and the hide-trigger default fill (radio.host.scss:136-145, `:not(.is-disabled, .is-invalid)`): label fill + stroke = the `tile color=default, hide trigger=false` cell with the same checked / label position / state / disabled / invalid. hide trigger still hides the input'

figmaCheck:
  conditionalLayers:
    - name: dot
      when: { checked: ['true'] }
  allowedCombos: []

tokens: # ids from css-token-lookup.mjs (03.12.2026); libraryKey = DS - Foundation `Design Tokens` (variableSetKey b563ad0f28e332283dfe9f2cd63bb13bcc7cc7a0). All published.
  - {
      cssVar: --ds-radio-gap,
      figmaVariable: '🧩 Component/Radio/Gap',
      variableId: 'VariableID:13:2676',
      libraryKey: b95274a950411601d47040d716fe9d9051d9258a,
      binds: 'label.itemSpacing',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-min-height,
      figmaVariable: '🧩 Component/Radio/MinHeight',
      variableId: 'VariableID:13:2677',
      libraryKey: b63d4c46d03ab5ae872a4bbba7d82f3f51ac2b60,
      binds: 'label.minHeight',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-padding-block,
      figmaVariable: '🧩 Component/Radio/Padding/Block',
      variableId: 'VariableID:13:2723',
      libraryKey: d59b68a57b2720eb3bb9d4aaade74c491ade6e34,
      binds: 'label.paddingTop/Bottom',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-size,
      figmaVariable: '🧩 Component/Radio/Size',
      variableId: 'VariableID:13:2678',
      libraryKey: b5168d8ff9ded7bc37b35d50dacf9f592b92c780,
      binds: 'input.width/height',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-radius,
      figmaVariable: '🧩 Component/Radio/Radius',
      variableId: 'VariableID:13:2675',
      libraryKey: fb1a4e63360bd79adf58193a8165e2a61ddd84f6,
      binds: 'input.cornerRadius, dot.cornerRadius',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-border-width,
      figmaVariable: '🧩 Component/Radio/Border/Width',
      variableId: 'VariableID:13:2690',
      libraryKey: f927a19ab92b379ce555153c6f230787926507c2,
      binds: 'input.strokeWeight',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-dot-size,
      figmaVariable: '🧩 Component/Radio/Dot/Size',
      variableId: 'VariableID:13:2724',
      libraryKey: ce672e4a00634c13c5c8e72746abbbef19bed839,
      binds: 'dot.width/height (checked=true)',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-checked-color-icon-base,
      figmaVariable: '🧩 Component/Radio/Checked/Color/Icon/Base',
      variableId: 'VariableID:13:2718',
      libraryKey: f4751ceca95439e0b89fc1499cc930281c37be3a,
      binds: 'dot.fill (checked=true, every state incl. disabled)',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-label-color-base,
      figmaVariable: '🧩 Component/Radio/Label/Color/Base',
      variableId: 'VariableID:13:2686',
      libraryKey: a1f79168aa9cd194569bf56cd15656d6c78e1151,
      binds: 'label text fill @ default',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-label-color-hover,
      figmaVariable: '🧩 Component/Radio/Label/Color/Hover',
      variableId: 'VariableID:13:2687',
      libraryKey: 48cf8a6e72dd25fe92b4047404ab391a91088e64,
      binds: 'label text fill @ hover',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-label-color-active,
      figmaVariable: '🧩 Component/Radio/Label/Color/Active',
      variableId: 'VariableID:13:2688',
      libraryKey: 7e6346f5123de992c7901e23bd4b05b3f0b4792d,
      binds: 'label text fill @ active',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-label-color-disabled,
      figmaVariable: '🧩 Component/Radio/Label/Color/Disabled',
      variableId: 'VariableID:13:2689',
      libraryKey: 0d1b0f87d9d84e4667a58c1b2e62778bfd09a2d0,
      binds: 'label text fill @ disabled',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-unchecked-color-border-base,
      figmaVariable: '🧩 Component/Radio/Unchecked/Color/Border/Base',
      variableId: 'VariableID:13:2707',
      libraryKey: 4a0f1d89755bfc3441c30902f0ff16dbb755dba4,
      binds: 'input.stroke @ unchecked default',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-unchecked-color-border-hover,
      figmaVariable: '🧩 Component/Radio/Unchecked/Color/Border/Hover',
      variableId: 'VariableID:13:2708',
      libraryKey: c44c0026950cb5dae3cd73935d41f2e60fa1a327,
      binds: 'input.stroke @ unchecked hover',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-unchecked-color-border-active,
      figmaVariable: '🧩 Component/Radio/Unchecked/Color/Border/Active',
      variableId: 'VariableID:13:2709',
      libraryKey: 7aef8c9510ce8bcfee7c6fde49551e206a9dd371,
      binds: 'input.stroke @ unchecked active',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-unchecked-color-border-disabled,
      figmaVariable: '🧩 Component/Radio/Unchecked/Color/Border/Disabled',
      variableId: 'VariableID:13:2710',
      libraryKey: 23a26f18cb14b46bcdaa83ca5cba053dd83ac14f,
      binds: 'input.stroke @ unchecked disabled',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-unchecked-color-background-hover,
      figmaVariable: '🧩 Component/Radio/Unchecked/Color/Background/Hover',
      variableId: 'VariableID:13:2711',
      libraryKey: 2eab433d8d58b3eab875fccf64ab2226b841b2d8,
      binds: 'input.fill @ unchecked hover',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-unchecked-color-background-active,
      figmaVariable: '🧩 Component/Radio/Unchecked/Color/Background/Active',
      variableId: 'VariableID:13:2712',
      libraryKey: 292aeb5b63d98ee6e64a681f6a1aae1525c6d860,
      binds: 'input.fill @ unchecked active',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-unchecked-color-background-disabled,
      figmaVariable: '🧩 Component/Radio/Unchecked/Color/Background/Disabled',
      variableId: 'VariableID:13:2713',
      libraryKey: de6cc45844343b6164073e8cfb750867a305af42,
      binds: 'input.fill @ unchecked disabled',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-checked-color-background-base,
      figmaVariable: '🧩 Component/Radio/Checked/Color/Background/Base',
      variableId: 'VariableID:13:2719',
      libraryKey: dfb4f06ba95f1debd3bafe5ce560709a977d2259,
      binds: 'input.fill @ checked default; RadioTile label.stroke @ checked',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-checked-color-background-hover,
      figmaVariable: '🧩 Component/Radio/Checked/Color/Background/Hover',
      variableId: 'VariableID:13:2720',
      libraryKey: 066561d7c77edefe2acff9854f8b977cb48ece7e,
      binds: 'input.fill @ checked hover',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-checked-color-background-active,
      figmaVariable: '🧩 Component/Radio/Checked/Color/Background/Active',
      variableId: 'VariableID:13:2721',
      libraryKey: ef9c3e2a482eff36145ac9f69faadd0cf0e2d312,
      binds: 'input.fill @ checked active',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-checked-color-background-disabled,
      figmaVariable: '🧩 Component/Radio/Checked/Color/Background/Disabled',
      variableId: 'VariableID:13:2722',
      libraryKey: b6d03a2f66e4d1136d597d03ad986e15fd95ac2f,
      binds: 'input.fill @ checked disabled; RadioTile label.stroke @ checked disabled',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-checked-color-border-base,
      figmaVariable: '🧩 Component/Radio/Checked/Color/Border/Base',
      variableId: 'VariableID:13:2714',
      libraryKey: 8595eeb813ca8836b768322d525eee1a6817660d,
      binds: 'input.stroke @ checked default',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-checked-color-border-hover,
      figmaVariable: '🧩 Component/Radio/Checked/Color/Border/Hover',
      variableId: 'VariableID:13:2715',
      libraryKey: 1cc166643c06fb7777d8eee498e272b9b4949ee2,
      binds: 'input.stroke @ checked hover',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-checked-color-border-active,
      figmaVariable: '🧩 Component/Radio/Checked/Color/Border/Active',
      variableId: 'VariableID:13:2716',
      libraryKey: 345cc7dc62ca2e577e5a6e9517e304b633b7ac1e,
      binds: 'input.stroke @ checked active',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-checked-color-border-disabled,
      figmaVariable: '🧩 Component/Radio/Checked/Color/Border/Disabled',
      variableId: 'VariableID:13:2717',
      libraryKey: a3084aacc225693df3ecd66a527d70cda722bee8,
      binds: 'input.stroke @ checked disabled',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-invalid-color-label-base,
      figmaVariable: '🧩 Component/Radio/Invalid/Color/Label/Base',
      variableId: 'VariableID:13:2725',
      libraryKey: f0d82a8948ed66289f7e338cd0393042d8821802,
      binds: 'label text fill @ invalid default',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-invalid-color-label-hover,
      figmaVariable: '🧩 Component/Radio/Invalid/Color/Label/Hover',
      variableId: 'VariableID:13:2726',
      libraryKey: 7cb3d11d46e3133e4797c9c440a25b7ffb75b84c,
      binds: 'label text fill @ invalid hover',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-invalid-color-label-active,
      figmaVariable: '🧩 Component/Radio/Invalid/Color/Label/Active',
      variableId: 'VariableID:13:2727',
      libraryKey: 20ccd024b01256cd142947559622cf9aaf331c30,
      binds: 'label text fill @ invalid active',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-invalid-unchecked-color-border-base,
      figmaVariable: '🧩 Component/Radio/Invalid/Unchecked/Color/Border/Base',
      variableId: 'VariableID:13:2728',
      libraryKey: 33a72ca8b85a1f15d52c69371f4e752468cf3c18,
      binds: 'input.stroke @ invalid unchecked default',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-invalid-unchecked-color-border-hover,
      figmaVariable: '🧩 Component/Radio/Invalid/Unchecked/Color/Border/Hover',
      variableId: 'VariableID:13:2729',
      libraryKey: 8060621e2e797b8542645cb14db7687a43cf4158,
      binds: 'input.stroke @ invalid unchecked hover',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-invalid-unchecked-color-border-active,
      figmaVariable: '🧩 Component/Radio/Invalid/Unchecked/Color/Border/Active',
      variableId: 'VariableID:13:2730',
      libraryKey: dd1a8874475bdb1500fbc0710cd584872157da13,
      binds: 'input.stroke @ invalid unchecked active',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-invalid-unchecked-color-background-hover,
      figmaVariable: '🧩 Component/Radio/Invalid/Unchecked/Color/Background/Hover',
      variableId: 'VariableID:13:2731',
      libraryKey: e065adf54fad348a0d51ec429f226c7638961c65,
      binds: 'input.fill @ invalid unchecked hover',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-invalid-unchecked-color-background-active,
      figmaVariable: '🧩 Component/Radio/Invalid/Unchecked/Color/Background/Active',
      variableId: 'VariableID:13:2732',
      libraryKey: 9bde3936327af5aaf4689c54d8ad793eb2309351,
      binds: 'input.fill @ invalid unchecked active',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-invalid-checked-color-background-base,
      figmaVariable: '🧩 Component/Radio/Invalid/Checked/Color/Background/Base',
      variableId: 'VariableID:13:2733',
      libraryKey: 2e8ca3410a6201e09259511f5fad3d463bfa6c2b,
      binds: 'input.fill @ invalid checked default; RadioTile label.stroke @ invalid checked',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-invalid-checked-color-background-hover,
      figmaVariable: '🧩 Component/Radio/Invalid/Checked/Color/Background/Hover',
      variableId: 'VariableID:13:2734',
      libraryKey: 5ae3ea875efdb8c5188a7849053a2554f4cd882a,
      binds: 'input.fill @ invalid checked hover',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-invalid-checked-color-background-active,
      figmaVariable: '🧩 Component/Radio/Invalid/Checked/Color/Background/Active',
      variableId: 'VariableID:13:2735',
      libraryKey: d71b12b9b1db13801d1bf06822c31c84c09dd9ab,
      binds: 'input.fill @ invalid checked active',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-invalid-checked-color-border-base,
      figmaVariable: '🧩 Component/Radio/Invalid/Checked/Color/Border/Base',
      variableId: 'VariableID:13:2736',
      libraryKey: 21e4f4bfdd1df8116a5867d8adc601ebf96f28b2,
      binds: 'input.stroke @ invalid checked default',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-invalid-checked-color-border-hover,
      figmaVariable: '🧩 Component/Radio/Invalid/Checked/Color/Border/Hover',
      variableId: 'VariableID:13:2737',
      libraryKey: 99c00203986ca7258cb7c285dc1cf29c14988c4a,
      binds: 'input.stroke @ invalid checked hover',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-invalid-checked-color-border-active,
      figmaVariable: '🧩 Component/Radio/Invalid/Checked/Color/Border/Active',
      variableId: 'VariableID:13:2738',
      libraryKey: 6dd4920bd953a54a8d7f31cb45409c35ad4cc7e2,
      binds: 'input.stroke @ invalid checked active',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-tile-padding,
      figmaVariable: '🧩 Component/Radio/Tile/Padding',
      variableId: 'VariableID:13:2693',
      libraryKey: 9dbdb8db5ca23c04ec3b16085f9bf53950a6f2a7,
      binds: 'RadioTile label.padding (all sides); hint inset top/right',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-tile-radius,
      figmaVariable: '🧩 Component/Radio/Tile/Radius',
      variableId: 'VariableID:13:2692',
      libraryKey: 84a1763fadb2a738a9756652abd5ed44d03b0732,
      binds: 'RadioTile label.cornerRadius',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-tile-border-width,
      figmaVariable: '🧩 Component/Radio/Tile/Border/Width',
      variableId: 'VariableID:13:2695',
      libraryKey: 0447e9dab867b9431261aa891a95281d4fa9dd08,
      binds: 'RadioTile label.strokeWeight',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-tile-color-border-base,
      figmaVariable: '🧩 Component/Radio/Tile/Color/Border/Base',
      variableId: 'VariableID:13:2696',
      libraryKey: 1028adb1479722de4772f7f90c75ff21d2e1586d,
      binds: 'RadioTile label.stroke @ unchecked default (also invalid default)',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-tile-color-border-hover,
      figmaVariable: '🧩 Component/Radio/Tile/Color/Border/Hover',
      variableId: 'VariableID:13:2697',
      libraryKey: 3cc6e8b54d546a4a142b948638a271ab40db27bc,
      binds: 'RadioTile label.stroke @ unchecked hover',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-tile-color-border-active,
      figmaVariable: '🧩 Component/Radio/Tile/Color/Border/Active',
      variableId: 'VariableID:13:2698',
      libraryKey: 12832a0dae7516dad40a2a82cb06d19b42af599e,
      binds: 'RadioTile label.stroke @ unchecked active',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-tile-color-background-hover,
      figmaVariable: '🧩 Component/Radio/Tile/Color/Background/Hover',
      variableId: 'VariableID:13:2699',
      libraryKey: 07348cf79d64a293066836a692abb0edf2817b08,
      binds: 'RadioTile label.fill @ hover',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-tile-color-background-active,
      figmaVariable: '🧩 Component/Radio/Tile/Color/Background/Active',
      variableId: 'VariableID:13:2700',
      libraryKey: ac280cca552c53c3557c45c46c50ac4b46957529,
      binds: 'RadioTile label.fill @ active',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-tile-default-color-background,
      figmaVariable: '🧩 Component/Radio/Tile/Default/Color/Background',
      variableId: 'VariableID:13:2702',
      libraryKey: b3c7e7060bdb461fe504a4d98b1eaad0af3eb5bc,
      binds: 'RadioTile label.fill @ checked, hide trigger=true, tile color=default',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-tile-green-color-background,
      figmaVariable: '🧩 Component/Radio/Tile/Green/Color/Background',
      variableId: 'VariableID:13:2703',
      libraryKey: 73fa1ac92f93565d0a991b80a9d0a2429dc8b134,
      binds: 'RadioTile label.fill @ checked, tile color=green',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-tile-red-color-background,
      figmaVariable: '🧩 Component/Radio/Tile/Red/Color/Background',
      variableId: 'VariableID:13:2704',
      libraryKey: 620ffa205c1c7062b688afb9bcef621099fa461d,
      binds: 'RadioTile label.fill @ checked, tile color=red',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-tile-yellow-color-background,
      figmaVariable: '🧩 Component/Radio/Tile/Yellow/Color/Background',
      variableId: 'VariableID:13:2705',
      libraryKey: 2cab063b88f5c8e0aa2851ec8d6db1d0079d88df,
      binds: 'RadioTile label.fill @ checked, tile color=yellow',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-tile-purple-color-background,
      figmaVariable: '🧩 Component/Radio/Tile/Purple/Color/Background',
      variableId: 'VariableID:13:2706',
      libraryKey: 7a371a88411432b0684dfdcdc4b8f1c2b52391aa,
      binds: 'RadioTile label.fill @ checked, tile color=purple',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-invalid-tile-color-background-hover,
      figmaVariable: '🧩 Component/Radio/Invalid/Tile/Color/Background/Hover',
      variableId: 'VariableID:13:2739',
      libraryKey: 52450d5b7803e81ae9d67d4676772cfde30c898a,
      binds: 'RadioTile label.fill @ invalid hover',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-invalid-tile-color-background-active,
      figmaVariable: '🧩 Component/Radio/Invalid/Tile/Color/Background/Active',
      variableId: 'VariableID:13:2740',
      libraryKey: 6b95f0ab1de6ef2415c0290ab9f0e97e7e15f0f0,
      binds: 'RadioTile label.fill @ invalid active',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-invalid-tile-color-border-hover,
      figmaVariable: '🧩 Component/Radio/Invalid/Tile/Color/Border/Hover',
      variableId: 'VariableID:13:2741',
      libraryKey: 7683d43df2461de6aeb3b7d3a094af0c39ac1f77,
      binds: 'RadioTile label.stroke @ invalid unchecked hover',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-invalid-tile-color-border-active,
      figmaVariable: '🧩 Component/Radio/Invalid/Tile/Color/Border/Active',
      variableId: 'VariableID:13:2742',
      libraryKey: e12c1686aee0ecf0cc20d614bedf3bd184640f92,
      binds: 'RadioTile label.stroke @ invalid unchecked active',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-tile-color-icon-disabled,
      figmaVariable: '🧩 Component/Radio/Tile/Color/Icon/Disabled',
      variableId: 'VariableID:13:2701',
      libraryKey: c82344a5c64a21fc3cc893c54ff5f53d0c0c8d16,
      binds: 'not drawn: brand-icon tint (tile content is label text only, gate Q5)',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-invalid-tile-color-icon-base,
      figmaVariable: '🧩 Component/Radio/Invalid/Tile/Color/Icon/Base',
      variableId: 'VariableID:13:2743',
      libraryKey: f951cf95ab86a28d316bb8105b101f1828c77632,
      binds: 'not drawn: brand-icon tint (Q5)',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-invalid-tile-color-icon-hover,
      figmaVariable: '🧩 Component/Radio/Invalid/Tile/Color/Icon/Hover',
      variableId: 'VariableID:13:2744',
      libraryKey: 9c6829a01affc802062f321c696ac1f3095180c8,
      binds: 'not drawn: brand-icon tint (Q5)',
      resolved: true,
    }
  - {
      cssVar: --ds-radio-invalid-tile-color-icon-active,
      figmaVariable: '🧩 Component/Radio/Invalid/Tile/Color/Icon/Active',
      variableId: 'VariableID:13:2745',
      libraryKey: 8d18b24376ab6524d519363fa729486fe23650c6,
      binds: 'not drawn: brand-icon tint (Q5)',
      resolved: true,
    }
  - {
      value: 320,
      binds: 'RadioTile variant root width',
      bind: false,
      reason: 'no token: code is display block / flex 0 0 100% (fills its container); 320 is the representation width, designers stretch the instance',
    }
  - {
      cssVar: --ds-radio-focus-color,
      figmaVariable: '🧩 Component/Radio/Focus/Color',
      variableId: 'VariableID:13:2691',
      libraryKey: a551c32c24d3f3b7adfb91c36649de5da789b04c,
      binds: 'not drawn: focus ignored',
      resolved: true,
    }
  - cssVar: --ds-radio-label-typo-* # typography, binds: label text (family, size, weight, letterSpacing bound; lineHeight/decoration/transform literal, see notes)
    figmaVariable: '🧩 Component/Radio/Label/Typo/*'
    resolved: true
    parts:
      FontFamily: { variableId: 'VariableID:13:2679', libraryKey: e5fd4047bc2fb66978f799d841f4d4eb86a3f31d }
      FontSize: { variableId: 'VariableID:13:2680', libraryKey: b15d960f39782cb9300d6ec4fc5d7668034e369d }
      FontWeight: { variableId: 'VariableID:13:2681', libraryKey: 6aac7e5a42018144d06ecbd014d305defe7bc06d }
      LineHeight: { variableId: 'VariableID:13:2682', libraryKey: 0af9f105086c592d31023f3447615019ea264052 }
      LetterSpacing: { variableId: 'VariableID:13:2683', libraryKey: a1be1adb5988907bcecd73cfd59a6674f0172090 }
      TextDecoration: { variableId: 'VariableID:13:2684', libraryKey: 44a91a825d45772e16ed712c6fe26caf41d94e76 }
      TextTransform: { variableId: 'VariableID:13:2685', libraryKey: 5a71d5c3d91ce022cdd7324ce539b892db2f30dd }
  - {
      figmaVariable: '🔗 Alias/🔤 Text/LetterSpacing/Text',
      variableId: 'VariableID:13:280',
      libraryKey: 71fe2529e3c342556d8860b5a91d676a31ab4ecb,
      binds: 'label letterSpacing (Radio/Label/Typo letterSpacing references it; PHASE-3 rule — the STRING …/Typo/LetterSpacing is not used)',
      resolved: true,
    }
  # Unbindable text fields — resolved from the token, applied as literals (PHASE-3-BUILD-DEFAULT.md table): lineHeight 150% (…/Typo/LineHeight STRING), textDecoration NONE, textCase ORIGINAL
  # Untokenized on purpose (ds-token-check: intentional): unchecked input fill `transparent` and resting tile fill `inherit` → no fill in Figma
  # Responsive: Radio/Label/Typo/FontSize aliases 📱 Device/🔤 Text/Size/Base (13:783), M 16 · T 16 · D 16 — the Component variable is bound, no device: entry needed

measurements: # measured 03.12.2026 on the dev server (localhost:4000, radio.visual.html + injected probes; Chrome at 1280 / 800 / 375). Every px matches its token.
  options: [] # no size axis → one column per set
  drawnState: default # no state shows the row box (no fill/border on label in any state) — Checkbox precedent (7114:511) draws default; see Notes
  behavior:
    Radio: { width: hug, overflow: wrap } # 600px wrapper → 72.77 (hug); 0px → 72.77 (min = control + gap + longest word); long label in 160px → 160 × 128, slot wraps. Built 21.12.2026 (Figma comment 2048328399): every variant FIXED at its hug width (73, top 41), `slot` FILL + auto height. show hint does not widen the box: the Variations `show hint · right/left` instances are set to 105 (the former hug width with the hint)
    RadioTile: { width: fill, overflow: wrap } # host display block, flex 0 0 100% (cols in a group set the basis). 17.12.2026: the 140 `label position=top` variants had `slot` HUG / auto width and did not wrap; now FILL + auto height like the other positions and CheckboxTile (Figma review comment 2048283760)
    note: 'show label=false keeps the 8px gap (empty #slot is still a flex child) → 32 × 48 no-label radio'
  rows:
    - {
        property: Size (input),
        set: Radio,
        kind: size,
        group: fixed,
        show: drawn,
        instance: main,
        source: radio.mixin.scss:143-144,
        values: { default: { px: 24, token: 🧩 Component/Radio/Size } },
      }
    - {
        property: Size (dot),
        set: Radio,
        kind: size,
        group: fixed,
        show: drawn,
        instance: checked,
        source: radio.mixin.scss:221-222,
        values: { default: { px: 8, token: 🧩 Component/Radio/Dot/Size } },
      } # extra instance `Checked` — the dot exists only when checked
    - {
        property: Min height,
        set: Radio,
        kind: size,
        group: limit,
        show: drawn,
        instance: main,
        source: radio.mixin.scss:99,
        values: { default: { px: 48, token: 🧩 Component/Radio/MinHeight } },
      } # binds: 4 + 24 + 4 = 32 < 48
    - {
        property: Padding Y,
        set: Radio,
        kind: spacing,
        group: inner spacing,
        show: drawn,
        instance: main,
        source: radio.mixin.scss:97-98,
        values: { default: { px: 4, token: 🧩 Component/Radio/Padding/Block } },
      }
    - {
        property: Gap,
        set: Radio,
        kind: spacing,
        group: inner spacing,
        show: drawn,
        instance: main,
        source: radio.mixin.scss:92,
        values: { default: { px: 8, token: 🧩 Component/Radio/Gap } },
      } # also input/label → hint (hint in the flex flow)
    - {
        property: Border width,
        set: Radio,
        kind: shape,
        group: fixed,
        show: drawn,
        instance: main,
        source: radio.mixin.scss:146,
        values: { default: { px: 2, token: 🧩 Component/Radio/Border/Width } },
      }
    - {
        property: Text (label),
        set: Radio,
        kind: type,
        group: context-dependent,
        show: drawn,
        instance: main,
        source: radio.mixin.scss:96,
        values:
          {
            default:
              {
                px: { mobile: 16, tablet: 16, desktop: 16 },
                token: 🧩 Component/Radio/Label/Typo,
                weight: 400,
                lineHeight: 1.5,
                family: Baloise Create Text,
              },
          },
      } # gate Q9: one row, one cell per mode; no extra card
    - {
        property: Radius (input),
        set: Radio,
        kind: shape,
        group: fixed,
        show: skip,
        reason: 'circle (9999 ≥ half of 24) — the shape says it',
        values: { default: { px: 9999, token: 🧩 Component/Radio/Radius } },
      }
    - {
        property: Height,
        set: Radio,
        kind: size,
        group: derived,
        show: skip,
        reason: 'equals Min height (48) for one-line labels',
        values: { default: { px: 48 } },
      }
    - {
        property: Hit area,
        set: Radio,
        kind: size,
        group: hit area,
        show: skip,
        reason: 'the whole label row (≥ 48 tall) is clickable — same box as Min height, above 24 × 24',
        values: { default: { px: 48 } },
      }
    - {
        property: Margin,
        set: Radio,
        kind: spacing,
        group: outer margin,
        show: skip,
        reason: 'computed 0 on host and label',
        values: { default: { px: 0 } },
      }
    - {
        property: Padding,
        set: RadioTile,
        kind: spacing,
        group: inner spacing,
        show: table,
        reason: 'Checkbox precedent (Tile · rows table-only, 7114:511); the drawing is the owner default instance. Same token insets the hint top/right',
        source: radio.host.scss:77,
        values: { default: { px: 16, token: 🧩 Component/Radio/Tile/Padding } },
      }
    - {
        property: Border width,
        set: RadioTile,
        kind: shape,
        group: fixed,
        show: table,
        reason: 'Checkbox precedent',
        source: radio.host.scss:80,
        values: { default: { px: 2, token: 🧩 Component/Radio/Tile/Border/Width } },
      }
    - {
        property: Radius,
        set: RadioTile,
        kind: shape,
        group: fixed,
        show: table,
        reason: 'Checkbox precedent',
        source: radio.host.scss:81,
        values: { default: { px: 4, token: 🧩 Component/Radio/Tile/Radius } },
      }
    - {
        property: Min height,
        set: RadioTile,
        kind: size,
        group: limit,
        show: skip,
        reason: 'never binds — 2 + 16 + 24 + 16 + 2 = 60 > 48 (finding M1)',
        values: { default: { px: 48, token: 🧩 Component/Radio/MinHeight } },
      }
    - {
        property: Height,
        set: RadioTile,
        kind: size,
        group: derived,
        show: skip,
        reason: 'border + padding + control',
        values: { default: { px: 60 } },
      }
    # RadioGroup rows (wrapping, families.md §6 → table only) — in radio-group.figma.md's scope but listed here per families.md §6
    - {
        property: Gap (stacked),
        set: RadioGroup,
        kind: spacing,
        group: inner spacing,
        show: table,
        reason: 'wrapping sub-component',
        source: radio-group.host.scss:47 + radio-group.mixin.scss:6,
        values: { default: { px: 4, token: 🧩 Component/Radio/Group/Gap/Stacked } },
      } # legend → radios → description; between radios when vertical / mobile
    - {
        property: Gap (inline),
        set: RadioGroup,
        kind: spacing,
        group: inner spacing,
        show: table,
        reason: 'wrapping sub-component; tablet/desktop layout (gate Q7)',
        source: radio-group.mixin.scss:10,
        values: { default: { px: 16, token: 🧩 Component/Radio/Group/Gap/Inline } },
      }
    - {
        property: Gap (tile),
        set: RadioGroup,
        kind: spacing,
        group: inner spacing,
        show: table,
        reason: 'wrapping sub-component; tile=true from tablet (mobile: stacked 4)',
        source: radio-group.host.scss:94-99,
        values: { default: { px: 16, token: 🧩 Component/Radio/Tile/Gutter } },
      }
    - {
        property: Gap (description),
        set: RadioGroup,
        kind: spacing,
        group: inner spacing,
        show: table,
        reason: 'wrapping sub-component; alert icon → invalid text',
        source: form.mixin.scss:154,
        values: { default: { px: 4, token: 🧩 Component/Form/Description/Gap } },
      }
    - {
        property: Min height (description),
        set: RadioGroup,
        kind: size,
        group: limit,
        show: table,
        reason: 'wrapping sub-component; reserves one description line (font-size × line-height) so an invalid text does not shift the layout',
        source: form.mixin.scss:158,
        values:
          { default: { px: 18, token: '🧩 Component/Form/Default/Description/Typo (FontSize 12 × LineHeight 1.5)' } },
      }
    - {
        property: Text (legend),
        set: RadioGroup,
        kind: type,
        group: typography,
        show: table,
        reason: 'wrapping sub-component',
        source: form.mixin.scss:129,
        values:
          {
            default:
              {
                px: { mobile: 14, tablet: 14, desktop: 14 },
                token: 🧩 Component/Form/Default/Label/Typo,
                weight: 700,
                lineHeight: 1.5,
              },
          },
      }
    - {
        property: Text (description),
        set: RadioGroup,
        kind: type,
        group: typography,
        show: table,
        reason: 'wrapping sub-component',
        source: form.mixin.scss:161,
        values:
          {
            default:
              {
                px: { mobile: 12, tablet: 12, desktop: 12 },
                token: 🧩 Component/Form/Default/Description/Typo,
                weight: 400,
                lineHeight: 1.5,
              },
          },
      }
  groupBehavior: 'mobile: radios stack (grid, Gap stacked 4) whatever `vertical` says; tablet+: row with Gap inline 16 (tiles: Tile/Gutter 16, wrap) unless vertical — behavior card (gate Q7); vertical variants (and RadioGroup tile vertical) built 21.12.2026 with root FIXED at its width, control / radios slot / children FILL, so the radios follow a narrowed group (Figma comment 2048357248); horizontal variants unchanged'
```

## Notes

- **Triage — no "ask" rows.** Two rows follow the human-approved Checkbox measurements
  (`Checkbox Documentation` › Measurements, 7114:511) instead of a fresh question; object at the
  default-variant gate if they should differ:
  - `drawnState: default` although the row box is invisible in every state (shape-visibility rule
    has no state to switch to — hover only recolors the circle and the label).
  - RadioTile padding / border / radius as table-only `Tile ·` rows, not an extra drawn instance.
- **Finding M1 (code, non-blocking):** `--ds-radio-min-height` (48) also applies to
  tile labels, where it never binds (60 > 48).
- **Finding M2 (code, non-blocking):** in a tile the hint is `position: absolute`
  top-right (`radio.host.scss:121-127`) while `#slot` keeps `flex: 1` across the full width
  (measured: slot 50 → 582, hint 558 → 582 in a 600px tile) — a long label runs under the hint.
  No padding-right is reserved for it.
- The `label` text node carries `Radio/Label/Typo`; `lineHeight`, `textDecoration`, `textCase`
  are resolved literals (unbindable in the Plugin API), `letterSpacing` binds the Alias FLOAT.
- F8 (readonly) and F10 (variants.ts, no hint snapshot) stay open — F10 blocks the Variations
  review, not the build.
- **Fan-out run 03.12.2026 (decisions taken from code/convention, not re-planned):** Radio / RadioTile
  component-state columns follow prop declaration order (`disabled` before `invalid`, as Checkbox
  7116:1033); RadioGroup columns `default · disabled · invalid · loading` (plan sketch had loading
  first). `label position=left|top` order = DOM reversed (hint, slot, input). Checked tiles take the
  tile hover/active border (CSS `label:hover` overrides the checked base border).
- **Finding F11 (code / tests):** RadioGroup disabled — the SCSS and Figma use
  Form/Disabled/Color/* (Grey.6 #313131), but baseline `radio-field-disabled` shows #747474 and
  `radio-tile-disabled` shows the enabled colours. See `radio.figma-validation.md`.
- **Tile-state repair 03.12.2026 (human gate decision, plan §3):** disabled and invalid tiles ignore
  `tile color` and the `hide trigger` default fill. RadioTile stays a full 420-variant cross — the
  PHASE-2 table rule keeps axes uniform (no special-cased axis) and the budget holds, so no sparse
  set. The 108 affected cells (checked, disabled or invalid, tile color≠base or hide trigger=true:
  9 colour/trigger combos × 3 label positions × 4 state cells) copy the label fill and stroke of the
  matching `tile color=base, hide trigger=false` cell; the 108 unchecked disabled/invalid cells
  already matched. Input/dot/slot bindings were already identical. Anatomy, Measurements, Copy me
  and Variations use enabled defaults — unaffected.
