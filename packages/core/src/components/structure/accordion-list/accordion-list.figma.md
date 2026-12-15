# accordion-list → Figma mapping

Family of one (`ds-accordion-list`). Plan: `docs/plans/components/ds-accordion-list-figma-plan.md`
(gate decisions §10, approved 2026-12-07). Not a sub-component of `ds-accordion`; nothing from
ds-accordion is nested as a component.

Status: tokens, library keys and nested glyph keys recorded (07.12.2026). Measurements triage
**confirmed by the human 07.12.2026** (see "Triage — decisions"). `sets:` is filled in by
`ds-figma-build`.

```yaml
sets: # filled in by ds-figma-build — default set first
  - name: AccordionList
    figmaComponentKey: 512921d28ceced16fa531810858b132922c1b0da
    figmaMasterNodeId: '8420:8555' # COMPONENT_SET, 160 variants, in Sets › Primary › Column + Box
    defaultVariantNodeId: '8417:6387' # first variant approved by the human 07.12.2026
    propertyKeys:
      {
        summary: 'summary#8421:0',
        content: 'content#8421:161',
        show text: 'show text#8689:0',
        text: 'text#8689:161',
        show content: 'show content#8689:322',
      }
  - name: AccordionListInverted
    figmaComponentKey: 4e9a19bff079c71b4da1f524af5b0d9d196939b6
    figmaMasterNodeId: '8421:8783' # COMPONENT_SET, 160 variants, in Sets › Inverted › Column + Box
    propertyKeys:
      {
        summary: 'summary#8421:322',
        content: 'content#8421:483',
        show text: 'show text#8689:483',
        text: 'text#8689:644',
        show content: 'show content#8689:805',
      }
# Fan-out 07.12.2026: Phase 5 approved by the human 07.12.2026 (header, both sets, Variations removed, slot placeholder).
figmaPage: Core / Structure # page 6231:423; doc frame cloned from 🗂️ Template / Category (2758:156)
figmaDocFrameNodeId: '8411:6354' # "AccordionList Documentation", cloned from the template 2758:160, appended last in Documentation Frames 6231:426; header filled, status=review
storybook: components-structure-accordion-list-accordion-list--accordion-list # accordion-list.doc-config.ts:10

anatomy: # DOM order, accordion-list.tsx:214-247; every part matches a real part="..." in render()
  - letter: A
    part: header
    description: 'The heading element (`h1`–`h5`, set by `summary-level`) that wraps the summary button.'
  - letter: B
    part: summary
    description: "The toggle button with the summary label and the marker. It draws the row's bottom line and its hover and pressed background."
  - letter: C
    part: marker
    description: 'The icon that shows whether the row is open or closed. Not rendered when `marker="none"`.'
  - letter: D
    part: content
    description: 'The collapsible panel below the summary, holding the `content` slot. Hidden while the row is closed.'

props:
  - name: open
    type: boolean
    default: false
    figmaProperty: open
    figmaPropertyType: variant # changes layers: content part shown, marker rotates, bottom line moves under the content
    figmaOptions: [false, true]
  - name: size
    type: enum
    options: [lg] # unset = base (inherits ds-list size)
    default: unset
    figmaProperty: size
    figmaPropertyType: variant # min-height + padding-y token per size (host.scss:148-151)
    figmaOptions: [base, lg]
  - name: markerPosition
    type: enum
    options: [left, right]
    default: unset # unset renders as right; only left adds .has-marker-left (tsx:223)
    figmaProperty: marker position
    figmaPropertyType: variant
    figmaOptions: [right, left]
  - name: marker
    type: enum
    options: [plus, plus-minus, none]
    default: unset # unset = caret-down (accordion.utils.tsx:51); legend calls it "caret" (gate Q8)
    figmaProperty: marker
    figmaPropertyType: variant # fixed glyph per option, no instance swap; none = part not rendered (tsx:228)
    figmaOptions: [base, plus, plus-minus, none]
  - name: inverted
    type: boolean
    default: false
    figmaPropertyType: top-level-split (rule 2) # AccordionList / AccordionListInverted (gate Q1)
  - name: disabled
    type: boolean
    default: false
    figmaPropertyType: state value # state=disabled (gate Q2): disabled summary + marker colors, no hover/pressed
  - name: summary # consumer-authored text: text-only use of the `summary` slot (gate Q5)
    type: slot (text)
    figmaProperty: summary
    figmaPropertyType: text
    node: label # TEXT inside the `summary` frame (span#label)
    default: Summary
  - name: summaryLevel
    figmaPropertyType: excluded # semantics only; the button sets its own typography (host.scss:84). Measured: #header margin 0 (no UA heading margin), plan assumption A resolved
  - name: group
    figmaPropertyType: excluded # behavior only
  # Figma-only (09.12.2026, UX feedback: default text stayed when content was pasted into the slot) — no code prop.
  # "text OR slot": two independent booleans, same pattern as the `Item` set's `show content`/`content`. open=true variants only.
  - name: show text
    figmaOnly: true
    figmaProperty: show text
    figmaPropertyType: boolean
    default: true
    node: frame `paragraph` (visible)
  - name: text # Figma-only convenience for a plain paragraph in the code `content`/default slot
    figmaOnly: true
    figmaProperty: text
    figmaPropertyType: text
    node: TEXT `text` (characters)
    default: Content
  - name: show content
    figmaOnly: true
    figmaProperty: show content
    figmaPropertyType: boolean
    default: false
    node: SLOT `content` (visible)

states:
  figmaProperty: state
  options: [default, hover, focus, active, disabled] # columns; disabled = component state folded into `state` (gate Q2, §10: 5 columns)
  sources:
    hover: ':hover:not(:disabled) / .is-hovered (host.scss:97-105, accordion.mixin.scss:70-78)'
    focus: ':focus-visible / .is-focused, ::before ring (accordion.mixin.scss:89-104)'
    active: ':active:not(:disabled) / .is-pressed (host.scss:107-115, accordion.mixin.scss:80-87)'
    disabled: ':host(.is-disabled) — summary + marker disabled colors, pointer-events none (accordion.mixin.scss:106-110,138-141)'

grid: 'columns state (5); rows open(2) → size(2) → marker position(2) → marker(4) = 32 rows; 160 per set, 320 total (plan §10). Full cross kept incl. marker=none × left (gate Q3)'
defaultVariant: 'AccordionList · state=default, open=false, size=base, marker position=right, marker=base · summary "Summary"'

nested:
  - childTag: ds-icon
    childMappingFile: null # no icon.figma.md — radio-group precedent: glyphs nested directly from the Icon page (Core / Media 6160:421, frame "Icon glyphs")
    figmaComponentKey: d04070c1ade27f4f45c16b6f93329ab3325eb206 # Icon set 6185:252 (reference only, not instantiated — fixed icon)
    fixedIcon:
      glyphs: # glyph picked by marker option + open (accordion.utils.tsx:43-53)
        caret-down: { component: IconCaretDown, nodeId: '6162:253', key: c7c7b4196dd4a90d94551de41706c0819f920f87 } # marker=base; open=true rotate 180°
        plus: { component: IconPlus, nodeId: '6163:238', key: 1e43dd9758cc4a6d95684ec231f151d07dc517f9 } # marker=plus (open=true rotate 45°); marker=plus-minus, open=false
        minus: { component: IconMinus, nodeId: '6162:367', key: 92029ce4b3c9e093f83f704c8bd824fe93b1ae7b } # marker=plus-minus, open=true (code also rotates it 180°, visually identical)
      rotation: 'literal, ds-token-check: intentional (accordion.mixin.scss:143-150) — no token'
      structure: 'marker frame (Marker/Width × Marker/Size = 24 × 16, glyph centered) › icon frame (Icon/Size/Base 16, Icon/Padding/Base 1, as the Icon set size=base) › glyph instance'
      visibleWhen: 'marker ≠ none'
      colorSource: # vector fill per state
        default: '🧩 Component/Accordion/Marker/Color/Base (--_accordion-marker-color)'
        focus: '🧩 Component/Accordion/Marker/Color/Base'
        hover: '🧩 Component/Accordion/Summary/Color/Hover (mixin.scss:74-76)'
        active: '🧩 Component/Accordion/Summary/Color/Active (mixin.scss:83-85)'
        disabled: '🧩 Component/Accordion/Marker/Color/Disabled (mixin.scss:138-141)'
      colorSourceInverted:
        default: '🧩 Component/Accordion/Marker/Color/InvertedBase'
        focus: '🧩 Component/Accordion/Marker/Color/InvertedBase'
        hover: '🧩 Component/Accordion/Summary/Color/InvertedHover'
        active: '🧩 Component/Accordion/Summary/Color/InvertedActive'
        disabled: '🧩 Component/Accordion/Marker/Color/InvertedDisabled'

slots:
  - codeSlot: content # + default slot (same target)
    figmaSlot: content
    part: content
    position: first # inside content › inner
    content: family-like # nested rows or paragraphs
    preferred: [AccordionList, AccordionListInverted] # AccordionListInverted's slot prefers AccordionListInverted first
    defaultFill: 'empty (09.12.2026); the default text is the sibling frame `paragraph` (padding-block Accordion/List/Content/PaddingY, gate Q4) › TEXT `text` before the slot (Figma-only `show text` / `text`)'
    shownWhen: open=true and show content # content part not rendered in Figma for open=false; slot visible bound to `show content`
    figmaPropertyKey: { AccordionList: 'content#8421:161', AccordionListInverted: 'content#8421:483' }
    visibleProperty: { AccordionList: 'show content#8689:322', AccordionListInverted: 'show content#8689:805' }

propertyOrder: # render order, panel top → bottom; same in every set (ds-figma-build → Property order). Human reorders by hand in the panel (14.12.2026)
  all: [summary, show text, text, show content, content]

device:
  responsiveBindings:
    - cssVar: --ds-accordion-list-nested-indent
      routingVariable: '🧩 Component/Accordion/List/NestedIndent' # component variable aliases 📱 Device/Space/LG (sync-managed, mode-aware) — bind the component variable, no hand-built routing variable
      modes: { mobile: 24, tablet: 24, desktop: 32 } # measured 375 / 800 / 1280
      risk: none (sync-managed alias)
    - cssVar: --ds-accordion-list-summary-typo-font-size
      routingVariable: '🧩 Component/Accordion/List/Summary/Typo/FontSize' # aliases 📱 Device/Text/Size/Base
      modes: { mobile: 16, tablet: 16, desktop: 16 } # same value in every mode today
      risk: none (sync-managed alias)

tokens: # ids from css-token-lookup.mjs (07.12.2026); libraryKey = DS - Foundation `Design Tokens` (search_design_system). All published.
  - {
      cssVar: --ds-accordion-list-size-base-min-height,
      figmaVariable: '🧩 Component/Accordion/List/Size/Base/MinHeight',
      variableId: 'VariableID:471:1011',
      libraryKey: bddf4773015540488a656c979b6313cf3084d9f6,
      binds: 'header + summary minHeight (size=base)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-list-size-lg-min-height,
      figmaVariable: '🧩 Component/Accordion/List/Size/LG/MinHeight',
      variableId: 'VariableID:471:1013',
      libraryKey: d1c2376d4745ee052c25042698894bb1537f883e,
      binds: 'header + summary minHeight (size=lg)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-list-size-base-padding-y,
      figmaVariable: '🧩 Component/Accordion/List/Size/Base/PaddingY',
      variableId: 'VariableID:471:1012',
      libraryKey: 6cebdf28c4f4b3d870f41b2ee779b9113cdb40c9,
      binds: 'summary paddingTop + paddingBottom (size=base; bottom line is an overlay, gate Q6)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-list-size-lg-padding-y,
      figmaVariable: '🧩 Component/Accordion/List/Size/LG/PaddingY',
      variableId: 'VariableID:471:1014',
      libraryKey: a9431bc2d3e96850a9b88c867464023e55c57204,
      binds: 'summary paddingTop + paddingBottom (size=lg)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-list-padding-x,
      figmaVariable: '🧩 Component/Accordion/List/PaddingX',
      variableId: 'VariableID:471:1009',
      libraryKey: a567a0fe49d96b8cf1267322b24738dda5bc9bff,
      binds: 'summary paddingLeft + paddingRight',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-summary-gap,
      figmaVariable: '🧩 Component/Accordion/Summary/Gap',
      variableId: 'VariableID:13:2917',
      libraryKey: 2923010a984059980b3024b4a8ed50048f683e2c,
      binds: 'summary itemSpacing (label ↔ marker)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-list-border-width,
      figmaVariable: '🧩 Component/Accordion/List/Border/Width',
      variableId: 'VariableID:471:1016',
      libraryKey: d88dd689f2c76a2ec39297b6c7ebf3f7858136ab,
      binds: 'bottom-line height (summary; content when open)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-list-color-border-base,
      figmaVariable: '🧩 Component/Accordion/List/Color/Border/Base',
      variableId: 'VariableID:471:1017',
      libraryKey: f80b7ed1cab48de4d061a09486c19aad52c86c30,
      binds: 'bottom-line fill (default, focus, disabled; content line)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-list-color-border-hover,
      figmaVariable: '🧩 Component/Accordion/List/Color/Border/Hover',
      variableId: 'VariableID:471:1018',
      libraryKey: e0ae3d56240eec928dad8ff02047cd4c0d8eb774,
      binds: 'bottom-line fill (hover)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-list-color-border-active,
      figmaVariable: '🧩 Component/Accordion/List/Color/Border/Active',
      variableId: 'VariableID:471:1019',
      libraryKey: c29530eda9fe5679b1571d4fec6bcdf0793af491,
      binds: 'bottom-line fill (active)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-list-color-border-inverted-base,
      figmaVariable: '🧩 Component/Accordion/List/Color/Border/InvertedBase',
      variableId: 'VariableID:471:1020',
      libraryKey: 0974ad14a7c164cd911adf1768f957bbcdf4f868,
      binds: 'inverted bottom-line fill (default, focus, disabled)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-list-color-border-inverted-hover,
      figmaVariable: '🧩 Component/Accordion/List/Color/Border/InvertedHover',
      variableId: 'VariableID:471:1021',
      libraryKey: d72cc4b8b528ce0895ca5f8581819ddbfe985b1d,
      binds: 'inverted bottom-line fill (hover)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-list-color-border-inverted-active,
      figmaVariable: '🧩 Component/Accordion/List/Color/Border/InvertedActive',
      variableId: 'VariableID:471:1022',
      libraryKey: 63345675fad27f0b5358f76566f94c52c6cf1fc3,
      binds: 'inverted bottom-line fill (active)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-list-color-background-base,
      figmaVariable: '🧩 Component/Accordion/List/Color/Background/Base',
      variableId: 'VariableID:471:1023',
      libraryKey: 9c0eb779f4b98532dc6e35ee44f85ad369e4fe65,
      binds: 'header fill (summary inherits; default, focus, disabled)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-list-color-background-hover,
      figmaVariable: '🧩 Component/Accordion/List/Color/Background/Hover',
      variableId: 'VariableID:471:1024',
      libraryKey: ccba0976e9a1dd13c6a275b793b61d37cdb3eaf7,
      binds: 'summary fill (hover)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-list-color-background-active,
      figmaVariable: '🧩 Component/Accordion/List/Color/Background/Active',
      variableId: 'VariableID:471:1025',
      libraryKey: 4208ad5e1485fa6d4646b545d4ba16bc239e92eb,
      binds: 'summary fill (active)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-list-color-background-inverted-base,
      figmaVariable: '🧩 Component/Accordion/List/Color/Background/InvertedBase',
      variableId: 'VariableID:471:1026',
      libraryKey: 582b09919dcfb5846cb4d389a73c4a36c6379f6b,
      binds: 'inverted header fill',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-list-color-background-inverted-hover,
      figmaVariable: '🧩 Component/Accordion/List/Color/Background/InvertedHover',
      variableId: 'VariableID:471:1027',
      libraryKey: 4a2b7b931bcb233be40341e134e5b231069fd1d4,
      binds: 'inverted summary fill (hover)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-list-color-background-inverted-active,
      figmaVariable: '🧩 Component/Accordion/List/Color/Background/InvertedActive',
      variableId: 'VariableID:471:1028',
      libraryKey: 5bfb33f37bb46f46c67b4dc3a80a99683b558fac,
      binds: 'inverted summary fill (active)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-summary-color-base,
      figmaVariable: '🧩 Component/Accordion/Summary/Color/Base',
      variableId: 'VariableID:13:2918',
      libraryKey: 317fc4bdb083c9c43a77e287b21ff8684feec9c1,
      binds: 'label fill (default, focus) — the COLOR copy (aliases Action/Primary/Text/Base, 0,13,110 = measured). NOT f7150dab…: a same-named STRING "inherit" duplicate',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-summary-color-hover,
      figmaVariable: '🧩 Component/Accordion/Summary/Color/Hover',
      variableId: 'VariableID:13:2919',
      libraryKey: 2979d863313bb583b110ee19d4484741e0efe698,
      binds: 'label + marker fill (hover)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-summary-color-active,
      figmaVariable: '🧩 Component/Accordion/Summary/Color/Active',
      variableId: 'VariableID:13:2920',
      libraryKey: 61540fb0615ab74d6b2a964b817341b21cf58eb6,
      binds: 'label + marker fill (active)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-summary-color-disabled,
      figmaVariable: '🧩 Component/Accordion/Summary/Color/Disabled',
      variableId: 'VariableID:471:1003',
      libraryKey: 4540c8087fc32ae9cd2df82aad233b1804c80684,
      binds: 'label fill (disabled)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-summary-color-inverted-base,
      figmaVariable: '🧩 Component/Accordion/Summary/Color/InvertedBase',
      variableId: 'VariableID:471:1000',
      libraryKey: afe529f56f0ebb65fee21922493c387e61254fe0,
      binds: 'inverted label fill (default, focus) + slot placeholder text',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-summary-color-inverted-hover,
      figmaVariable: '🧩 Component/Accordion/Summary/Color/InvertedHover',
      variableId: 'VariableID:471:1001',
      libraryKey: 842451119dd3d08192cc386a881abcc2f36da422,
      binds: 'inverted label + marker fill (hover)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-summary-color-inverted-active,
      figmaVariable: '🧩 Component/Accordion/Summary/Color/InvertedActive',
      variableId: 'VariableID:471:1002',
      libraryKey: f5b4a193503ae3ccb445282f997cb2bcd6a8ebe7,
      binds: 'inverted label + marker fill (active)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-summary-color-inverted-disabled,
      figmaVariable: '🧩 Component/Accordion/Summary/Color/InvertedDisabled',
      variableId: 'VariableID:471:1004',
      libraryKey: d0c6e2a3136b8308b9737438af80a7b524ebabb5,
      binds: 'inverted label fill (disabled)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-marker-color-base,
      figmaVariable: '🧩 Component/Accordion/Marker/Color/Base',
      variableId: 'VariableID:471:1005',
      libraryKey: 19d7b2771dd4a3193a30bdbbc1558f22e5033aba,
      binds: 'glyph vector fill (default, focus)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-marker-color-inverted-base,
      figmaVariable: '🧩 Component/Accordion/Marker/Color/InvertedBase',
      variableId: 'VariableID:471:1006',
      libraryKey: c4d39dc1319304be9a6b53ba4647ff09b98bab22,
      binds: 'inverted glyph fill (default, focus)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-marker-color-disabled,
      figmaVariable: '🧩 Component/Accordion/Marker/Color/Disabled',
      variableId: 'VariableID:471:1007',
      libraryKey: d36728f4651e6cccdd9fb859d0189e838f645d78,
      binds: 'glyph fill (disabled)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-marker-color-inverted-disabled,
      figmaVariable: '🧩 Component/Accordion/Marker/Color/InvertedDisabled',
      variableId: 'VariableID:471:1008',
      libraryKey: b008db009016bc3fbedffcab8d5412c491c80caf,
      binds: 'inverted glyph fill (disabled)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-marker-width,
      figmaVariable: '🧩 Component/Accordion/Marker/Width',
      variableId: 'VariableID:13:2958',
      libraryKey: 1cded88194e310f19698474f71ae78f1d49174d7,
      binds: 'marker frame width (24)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-marker-size,
      figmaVariable: '🧩 Component/Accordion/Marker/Size',
      variableId: 'VariableID:13:2957',
      libraryKey: a71f114b34602fdc0d0d3aca7345dea743d28535,
      binds: 'marker frame height + minWidth (16)',
      resolved: true,
    }
  - {
      cssVar: --ds-icon-size-base,
      figmaVariable: '🧩 Component/Icon/Size/Base',
      variableId: 'VariableID:13:1599',
      libraryKey: 7b18d28dd57958612efab1d2fbce0cbee5a01a83,
      binds: 'icon frame width/height (16)',
      resolved: true,
    }
  - {
      cssVar: --ds-icon-padding-base,
      figmaVariable: '🧩 Component/Icon/Padding/Base',
      variableId: 'VariableID:13:1604',
      libraryKey: 09a7cea62b1d04e9d8d4aad655ae8bcbfa614881,
      binds: 'icon frame padding (1)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-radius,
      figmaVariable: '🧩 Component/Accordion/Radius',
      variableId: 'VariableID:13:2902',
      libraryKey: e066be9699e87427cdb90826e6ccf23731a048dd,
      binds: 'focus ring cornerRadius (state=focus)',
      resolved: true,
    } # NOT '…/Accordion/Radius/Base' (d8903fca…): removed, not in DS - Foundation or the library (checked 08.12.2026)
  - {
      cssVar: --ds-alias-interaction-focus-size-inner,
      figmaVariable: '🔗 Alias/✨ Interaction/Focus/Size/Inner',
      variableId: 'VariableID:13:178',
      libraryKey: 5b5b8906bfeeb6e8cea21aeaacd0db42122a9ccb,
      binds: 'inner ring stroke weight (2)',
      resolved: true,
    }
  - {
      cssVar: --ds-alias-interaction-focus-size-outer,
      figmaVariable: '🔗 Alias/✨ Interaction/Focus/Size/Outer',
      variableId: 'VariableID:13:179',
      libraryKey: 01886af3eeab9960c6d62fe705e0c47528d1a6ab,
      binds: 'outer ring stroke weight (5)',
      resolved: true,
    }
  - {
      cssVar: --ds-alias-interaction-focus-color-border,
      figmaVariable: '🔗 Alias/✨ Interaction/Focus/Color/Border',
      variableId: 'VariableID:13:188',
      libraryKey: 40ac22b89023ab4f01ea84055a12c08b8bf33b9b,
      binds: 'inner ring stroke (both sets)',
      resolved: true,
    }
  - {
      cssVar: --ds-alias-interaction-focus-color-base,
      figmaVariable: '🔗 Alias/✨ Interaction/Focus/Color/Base',
      variableId: 'VariableID:13:182',
      libraryKey: 69df6845a04ec6921a9450287b07eb0d69991979,
      binds: 'outer ring stroke (AccordionList)',
      resolved: true,
    }
  - {
      cssVar: --ds-alias-interaction-focus-color-inverted,
      figmaVariable: '🔗 Alias/✨ Interaction/Focus/Color/Inverted',
      variableId: 'VariableID:13:183',
      libraryKey: a6901a87ec0ce3349341a3c0614ed6ecbaeb4b0a,
      binds: 'outer ring stroke (AccordionListInverted, _inverted.scss:17)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-list-nested-indent,
      figmaVariable: '🧩 Component/Accordion/List/NestedIndent',
      variableId: 'VariableID:471:1010',
      libraryKey: fe2a19c1cdef659e2e9b15f54c8d443a64e2a1c0,
      binds: 'not bound in the set — the designer sets it on the slot paddingLeft when nesting rows (O1, human 07.12.2026)',
      resolved: true,
    }
  - {
      cssVar: --ds-accordion-list-content-padding-y,
      figmaVariable: '🧩 Component/Accordion/List/Content/PaddingY',
      variableId: 'VariableID:471:1015',
      libraryKey: 638c5addc041dcca53ae97674021fc92461ace4c,
      binds: 'slot default text paddingTop/Bottom (open=true)',
      resolved: true,
    }
  - cssVar: --ds-accordion-list-summary-typo-* # binds: label text
    figmaVariable: '🧩 Component/Accordion/List/Summary/Typo/*'
    resolved: true
    parts:
      FontFamily: { variableId: 'VariableID:471:1029', libraryKey: a947d9e9640ded02c46d98b99c9e9846678ac6e1 } # Baloise Create Headline
      FontSize: { variableId: 'VariableID:471:1030', libraryKey: 6abf39799f31be71ad9b7c3c35e4471f362d0d2f } # → 📱 Device/Text/Size/Base (16/16/16)
      FontWeight: { variableId: 'VariableID:471:1031', libraryKey: 97a81e5e30bdbeba7a57af5779847b22575cae3b } # 700
      LineHeight: { variableId: 'VariableID:471:1032', libraryKey: 64da9b6807148d78eb250dccf0f8ea15d16c11fa } # STRING 130% → literal, unbound (PHASE-3 text-binding table)
      LetterSpacing:
        {
          variableId: 'VariableID:471:1033',
          libraryKey: bbd7a7255d0c730989bf744feaba0c83ec435c76,
          bound: false,
          note: 'STRING "0%" in the library, not bindable; bound instead to 🔗 Alias/🔤 Text/LetterSpacing/Text (71fe2529…, FLOAT 0) — its alias target, radio-group precedent',
        }
      TextDecoration: { variableId: 'VariableID:471:1034', libraryKey: e2a89caf0bc85718459508e2fe05b866aa6ba736 } # literal NONE, unbound
      TextTransform: { variableId: 'VariableID:471:1035', libraryKey: 1648eb4795a64041ea29682d16fbabf0d5c9e024 } # literal ORIGINAL, unbound
  # Dead in this component, do not bind: --ds-accordion-header-min-height (overridden host.scss:75), --ds-accordion-summary-typo-* (overridden host.scss:84).
  # Literal, no token: marker rotation 180° / 45° (ds-token-check: intentional).

figmaStructure:
  component: 'VERTICAL, FILL width (behavior: fill), no fill; children header · content(open=true only)'
  header: 'VERTICAL, minHeight List/Size/<size>/MinHeight, fill List/Color/Background/Base; child summary FILL'
  summary: 'HORIZONTAL, counter-axis center, minHeight as header, padding Y List/Size/<size>/PaddingY, X List/PaddingX, itemSpacing Summary/Gap, fill per state (Background/Hover|Active, else none); children label (FILL, wraps, textAutoResize HEIGHT) · marker (marker position=left → first) · bottom-line (ABSOLUTE, bottom-pinned, FILL width, height Border/Width, fill Border/<state>) · focus ring (state=focus: ABSOLUTE inset 0, radius Accordion/Radius, inner + outer ring frames, outside strokes)'
  content: 'open=true only: VERTICAL › paragraph (padding Y Content/PaddingY, visible = show text) › TEXT text (characters = text, "Content") · SLOT content (empty, visible = show content) + bottom-line (ABSOLUTE, bottom, Border/Base)'

measurements: # confirmed by the human 07.12.2026 (measured 07.12.2026, Edge headless, 1280 / 800 / 375 px, accordion-list.visual.html)
  drawnOption: base
  drawnState: hover # confirmed — precedent: Close Documentation (6385:986) has a transparent default whose hover shows the box, and its Measurements section draws state=hover
  drawnStateReason: 'The default background is Surface/Transparent. Hover (Background/Hover) shows the row box, so min-height and padding can be read. Human: "do it the same way as the similar components". Close draws hover; Radio and Checkbox draw default only because none of their states shows the box.'
  options: [base, lg]
  behavior:
    width: fill # 600px wrapper → 600; 0px wrapper → 0 (no min-width)
    overflow: wrap # long summary in 160px wrapper → height grows (56 → 184), no truncation
  rows:
    - {
        property: Min height,
        kind: size,
        group: limit,
        show: drawn,
        instance: main,
        source: 'accordion-list.host.scss:75,81',
        values:
          {
            base: { px: 56, token: '🧩 Component/Accordion/List/Size/Base/MinHeight' },
            lg: { px: 72, token: '🧩 Component/Accordion/List/Size/LG/MinHeight' },
          },
        note: 'binds: padding 8+10 + line 20.8 = 38.8 < 56',
      }
    - {
        property: Marker size,
        kind: size,
        group: fixed,
        show: drawn,
        instance: main,
        source: 'accordion.mixin.scss:128-130',
        values:
          {
            base: { px: '24 × 16', token: '🧩 Component/Accordion/Marker/Width × …/Marker/Size' },
            lg: { px: '24 × 16' },
          },
      }
    - {
        property: Padding Y,
        kind: spacing,
        group: inner spacing,
        show: drawn,
        instance: main,
        source: 'accordion-list.host.scss:82',
        values:
          {
            base: { px: 8, token: '🧩 Component/Accordion/List/Size/Base/PaddingY' },
            lg: { px: 8, token: '🧩 Component/Accordion/List/Size/LG/PaddingY' },
          },
        note: 'computed bottom 10 = padding-y + 2px line (host.scss:83); drawn as 8 + line overlay (gate Q6)',
      }
    - {
        property: Padding X,
        kind: spacing,
        group: inner spacing,
        show: drawn,
        instance: main,
        source: 'accordion-list.host.scss:82',
        values: { base: { px: 4, token: '🧩 Component/Accordion/List/PaddingX' }, lg: { px: 4 } },
      }
    - {
        property: Gap,
        kind: spacing,
        group: inner spacing,
        show: drawn,
        instance: main,
        source: 'accordion.mixin.scss:53',
        values: { base: { px: 8, token: '🧩 Component/Accordion/Summary/Gap' }, lg: { px: 8 } },
      }
    - {
        property: Padding Y (content),
        kind: spacing,
        group: inner spacing,
        show: drawn,
        instance: open,
        source: 'accordion-list.host.scss:142-144',
        values: { base: { px: 16, token: '🧩 Component/Accordion/List/Content/PaddingY' }, lg: { px: 16 } },
        note: 'on slotted <p> only',
      }
    - {
        property: Nested indent,
        kind: spacing,
        group: context-dependent,
        show: drawn,
        instance: nested,
        source: 'accordion-list.host.scss:132-140',
        values:
          { base: { px: { mobile: 24, tablet: 24, desktop: 32 }, token: '🧩 Component/Accordion/List/NestedIndent' } },
        note: 'one row, M / T / D cells (gate Q7)',
      }
    - {
        property: Border width,
        kind: shape,
        group: fixed,
        show: drawn,
        instance: main,
        source: 'accordion-list.host.scss:92',
        values: { base: { px: 2, token: '🧩 Component/Accordion/List/Border/Width' }, lg: { px: 2 } },
      }
    - {
        property: Focus ring,
        kind: shape,
        group: fixed,
        show: drawn,
        instance: focus,
        source: 'accordion.mixin.scss:89-104, vars.scss:127-131',
        values:
          {
            base:
              {
                px: 'inner 2 / outer 5, radius 4',
                token: '🔗 Alias/✨ Interaction/Focus/Size/Inner, …/Outer, 🧩 Component/Accordion/Radius',
              },
          },
        note: 'ring sizes from tokens (not box-measured)',
      }
    - {
        property: Text (summary),
        kind: type,
        group: typography,
        show: drawn,
        instance: main,
        source: 'accordion-list.host.scss:84',
        values:
          {
            base:
              {
                px: 16,
                token: '🧩 Component/Accordion/List/Summary/Typo/FontSize',
                weight: 700,
                lineHeight: 1.3,
                family: Baloise Create Headline,
              },
            lg: { px: 16 },
          },
        note: 'one cell: 16 in every Device mode (human, 07.12.2026); still bound through the Device alias',
      }
    - {
        property: Height,
        kind: size,
        group: derived,
        show: skip,
        reason: 'min-height covers it',
        values: { base: { px: 56 }, lg: { px: 72 } },
      }
    - {
        property: Hit area,
        kind: size,
        group: hit area,
        show: skip,
        reason: 'equals the visible row (full width × 56), above 24 × 24',
        values: { base: { px: 56 } },
      }
```

## Notes

- **Measured = token everywhere.** No drift found: 56/72 min-height, 8 padding-y (both sizes), 4
  padding-x, 8 gap, 2 line, 24 × 16 marker, 16 × 16 icon (pad 1), 16 content padding-y, indent
  24/24/32, summary 16/700/130% Baloise Create Headline.
- `#header` (`h3`) measured margin 0 — the plan's UA-margin assumption does not apply.
- No `variations:`: `show text` / `show content` (09.12.2026) are Figma-only, no code variation.
- `Accordion/Radius/Base` and `Accordion/Summary/Font/*` are not in DS - Foundation or the published
  Design Tokens library (checked 08.12.2026). Radius is `🧩 Component/Accordion/Radius` (13:2902).

### Triage — decisions (confirmed by the human, 07.12.2026)

1. **drawnState = hover.** The human asked to do it the same way as similar built components.
   - I checked the Measurements sections already built on Core / Actions. `Close Documentation`
     (6385:986) has a transparent default, and only its hover shows the box. It draws
     `state=hover`.
   - `Button` and `BrandButton` draw `default`, because they have an opaque fill.
   - `Radio` and `Checkbox` draw `default` only because none of their states shows the row box.
   - The accordion list matches Close, so it draws `hover`.
2. **Extra instances:** `open`, `nested` and `focus`, all three.
3. **Text (summary):** one table cell, 16. **Nested indent** keeps the mobile / tablet / desktop
   cells (24 / 24 / 32).
4. **O1 (resolved):** the content slot padding-left is 0 by default. Designers who nest rows set
   `NestedIndent` on the slot by hand. There is no `nested` boolean.

### Build log (ds-figma-build, 07.12.2026)

- Doc frame `AccordionList Documentation` 8411:6354 (header: kicker, component, lead, v0.2.0,
  07.12.2026, three links, status=review). The template `Primary` / `Inverted` stacks are still in
  place; fan-out replaces them.
- Default variant COMPONENT 8417:6387 is 480 × 56. 480 is the representation width with no
  token; `List` / `Item` / `ItemAccordion` use 480 as precedent. Layers: header › summary ›
  label · marker › icon › caret-down (IconCaretDown, rescaled to 14) · bottom-line (ABSOLUTE,
  bottom-pinned, STRETCH).
- Bound: min-height (header and summary), padding Y/X, gap, header fill, label fill, font
  family / style / size, letterSpacing (Alias), marker 24 × 16, icon 16 with padding 1, glyph
  fill, line height and fill. Literals (not bindable STRING variables): lineHeight 130%,
  textDecoration NONE, textCase ORIGINAL.
- The `summary` TEXT property, the `content` SLOT and the reactions come after combine (fan-out).
- **Fan-out (07.12.2026):** `AccordionList` 8420:8555 and `AccordionListInverted` 8421:8783,
  160 variants each. Option order is verified after combine: state default·hover·focus·active·disabled,
  open false·true, size base·lg, marker position right·left, marker base·plus·plus-minus·none.
  Cell 512 × 160, grid 5 × 32, 4 col + 31 row dividers per Grid, lanes open / size / marker
  position / marker.
- `summary` TEXT (default `Summary`) is bound on all 160 labels per set. `content` SLOT is on the 80
  open=true variants. Preferred: own set first, then the other. Default fill: `paragraph` frame
  (padding Y Content/PaddingY) › TEXT `Content`. The text binds 🧩 Component/Body/Color (inverted:
  Summary/Color/InvertedBase), Body/Font FontFamily / FontSize / FontWeight, letterSpacing Alias
  LetterSpacing/Text. Literal lineHeight 150% (Body/Font/LineHeight is a STRING).
- open=true: `content` part with its own absolute bottom-line (Border/Base). The summary line stays,
  as in host.scss:86-130. The glyph is ABSOLUTE in `icon`, rotated about its centre (180°, or 45° for
  plus), so the rotation does not change the layout. marker=none removes the marker frame.
- state=focus: `focus ring` (ABSOLUTE, STRETCH) › `ring outer` (Focus/Size/Outer, Focus/Color/Base
  or Inverted) · `ring inner` (Focus/Size/Inner, Focus/Color/Border). Outside strokes, radius
  Accordion/Radius, placed under the bottom-line (as ::before / ::after).
- Reactions: default→hover ON_HOVER, default→active ON_PRESS, hover→active ON_PRESS, 64 per set.
  None on focus, active or disabled. The marker rotation transition in code is not mirrored.
- Variations placeholder deleted (no `show` booleans). Component Sets and body are set to HUG.

### Doc sections (07.12.2026) — built, awaiting the human's approval

- **ds-figma-review:** pass, see `accordion-list.figma-validation.md`. There were no repairs.
- **👉 Copy me** `Section` 8411:6358 holds instance `AccordionList` 8428:6813 of the default variant,
  with 0 overrides. The template's sample `Component` instance was removed.
- **📐 Anatomy** `Section` 8411:6360. Instance `AccordionList (open, hover)` is open so the content
  part is shown, and hover so the summary box shows. The slot text is longer so marker D's leader
  avoids the label. Markers A header · B summary (top edge) · C marker (glyph) · D content (text).
  The legend is A–D, verbatim from the `@part` JSDoc with the backticks removed. The legend and
  its items are set to FILL so the descriptions wrap inside the Preview.
- **📏 Measurements** `Section` 8411:6361, built from the triage above (10 rows).
  - Main instance is hover, 360 wide.
  - Extras: `Open` and `Focus` side by side, `Nested` centred in a second row. There is not enough
    width for three in one row at 120px apart. The nested instance has its Device mode set to
    Desktop (32).
  - Sizes table has columns base · lg. Behavior card: 220 wide, `Fill ↔ · Wraps`.
  - The template `drawn-spec` stayed at a stale x=222 until its FILL sizing was toggled.
  - The behavior instance had carried template overrides (padding, centred text) until
    `resetOverrides()` cleared them.
- `docs/component-status.md` Figma ✅ waits for the Measurements approval.

### Handoffs

- **Tokens (checked 08.12.2026):** DS - Foundation and the published Design Tokens library
  have no duplicate `🧩 Component/Accordion/Summary/Color/Base`. Only the COLOR one exists
  (`VariableID:13:2918`, 317fc4bd…), and `Base.tokens.json` points to it. `Accordion/Radius/Base`
  (d8903fca…) and `Accordion/Summary/Font/*` are gone, so there is nothing to delete.
  `Accordion/List/Summary/Typo/LetterSpacing` stays a STRING ("0%") and is unused: the list summary
  token already aliases `Alias/Text/LetterSpacing/Text`. Decision: mark it unused, then remove it in a
  later Foundation pass once no remote references remain. Not yet done in Figma.
- **Open:** `List Documentation` (6548:2182) still has the legacy sets `ItemAccordion` (6558:3886)
  and `ItemAccordionInverted` (6560:2893), 96 variants each. They overlap with AccordionList.
  Decide whether to retire them or point them at AccordionList after the split.
