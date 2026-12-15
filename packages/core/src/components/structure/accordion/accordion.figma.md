# accordion → Figma mapping

Family of one (`ds-accordion`). Plan: `docs/plans/components/ds-accordion-figma-plan.md`
(gate decisions 08.12.2026: O2 budget, reuse old `Accordion` set in place, all §8 recommendations
accepted). Sibling reference: `../accordion-list/accordion-list.figma.md`. Code state mirrored:
commit `0c9a02241` (part wording, marker docs, button-mode marker — the button-mode changes are
outside the Figma surface, button mode stays excluded).

Status (08.12.2026):

- Tokens: every CSS var resolved locally (`css-token-lookup.mjs`), all ids present, all responsive
  font sizes carry a `device` id. Library keys reused from the sibling where the `variableId` is
  identical; remaining 23 library keys found in DS - Foundation (`search_design_system`,
  08.12.2026, variableSetKey b563ad0f… = Design Tokens).
- Measurements: carried over from the 19.11.2026 confirmed triage (non-button surface unchanged
  since). **Not re-measured on the dev server in this run**, triage not yet re-confirmed.
- `sets:` default variant: **not built** — Figma MCP (`use_figma`) not available in this dispatch.

```yaml
sets: # filled in by ds-figma-component-set — default set first
  - name: Accordion # NEW (revision 09.12.2026: old set d13c3342… / 6304:4823 no longer exists in the file)
    figmaComponentKey: 13b10f6d8e4ef3a0551f0afe84150ee0b4aa8792
    figmaMasterNodeId: '8618:10916' # 420 variants, cell 512 × 96, Primary stack
    axes: [open, summary visual level, marker, marker position]
    defaultVariantNodeId: '8611:10744' # approved by human 09.12.2026; top-left cell, first layer
    propertyKeys:
      {
        summary: 'summary#8618:0',
        content: 'content#8618:421',
        show text: 'show text#8689:966',
        text: 'text#8689:1387',
        show content: 'show content#8689:1808',
      }
  - name: AccordionInverted # NEW set, 70 variants, no `summary visual level` axis (O2)
    figmaComponentKey: ea8490bc2258777385419bd309838cc72f5cd116
    figmaMasterNodeId: '8621:10275' # Inverted stack
    axes: [open, marker, marker position] # O2: no summary visual level
    propertyKeys:
      {
        summary: 'summary#8621:0',
        content: 'content#8621:71',
        show text: 'show text#8689:2229',
        text: 'text#8689:2300',
        show content: 'show content#8689:2371',
      }
deprecated: [] # AccordionSummaryBrandIconItem (8e373dfb…) no longer exists in the file (09.12.2026) — nothing to deprecate
figmaPage: Core / Structure
figmaDocFrameNodeId: '8611:10082' # Accordion Documentation, cloned from template 09.12.2026; header v0.2.0, 09.12.2026, status=review, 3 links
anatomySectionNodeId: '8611:10088' # built 09.12.2026, instance Accordion (open) = state=default, open=true, base, base, right
measurementsSectionNodeId: '8611:10089' # built 09.12.2026: drawing (default + focus instance, 340 wide so pills fit), Sizes table (base · h1–h5), Behavior (220 wide, wraps)
storybook: components-structure-accordion-accordion--accordion # verify against accordion doc-config

anatomy: # DOM order, as AccordionList (human request 09.12.2026); legend text = @part JSDoc without backticks (sibling precedent)
  - letter: A
    part: header
    description: 'The heading element (`h1`–`h5`, set by `summary-level`) that wraps the summary button.'
  - letter: B
    part: summary
    description: 'The toggle button with the summary label and the marker.'
  - letter: C
    part: marker
    description: 'The icon that shows whether the accordion is open or closed. Not rendered when `marker="none"`.'
  - letter: D
    part: content
    description: 'The collapsible panel below the summary, holding the `content` slot. Hidden while the accordion is closed.'
# `@part accordion` removed from JSDoc in 0c9a02241 (F1) — no mismatch left.
# Anatomy (09.12.2026, Steps style per human): instance open=true; purple dashed boxes (Global/Color/Purple/3, dash 4/4) outline-A header, outline-B summary (inset 4 in A), outline-D content; A from left (dot + leader-A), B and C from top, D from bottom (dot + leader-D); built-in leader hidden on side markers A/D.

props:
  - name: open
    type: boolean
    default: false
    figmaProperty: open
    figmaPropertyType: variant # content shown, marker glyph / rotation (mixin:147-157, utils:43-59)
    figmaOptions: [false, true]
  - name: summaryVisualLevel
    type: enum
    options: [h1, h2, h3, h4, h5]
    default: unset # → Summary/Typo
    figmaProperty: summary visual level
    figmaPropertyType: variant # `Accordion` only; `AccordionInverted` fixed at base (O2) — h-levels there by manual variable override
    figmaOptions: [base, h1, h2, h3, h4, h5]
  - name: summaryTitle
    type: boolean
    figmaPropertyType: excluded # TitleTypo aliases Heading/Level/5 → same look as h5 (decision 19.11.2026)
  - name: marker
    type: enum
    options: [plus, plus-minus, none]
    default: unset # → caret-down (accordion.utils.tsx); none = part not rendered
    figmaProperty: marker
    figmaPropertyType: variant # fixed glyph per option, no instance swap
    figmaOptions: [base, plus, plus-minus, none]
  - name: markerPosition
    type: enum
    options: [left, right]
    default: unset # renders as right
    figmaProperty: marker position
    figmaPropertyType: variant
    figmaOptions: [right, left] # marker=none only under right (gate Q6, collapsed)
  - name: inverted
    type: boolean
    default: false
    figmaPropertyType: top-level-split (rule 2) # Accordion / AccordionInverted
  - name: disabled
    type: boolean
    default: false
    figmaPropertyType: state value # state=disabled column (gate Q5)
  - name: summary # consumer-authored text: text-only use of the `summary` slot
    type: slot (text)
    figmaProperty: summary
    figmaPropertyType: text # gate Q3 — was SLOT since 25.11.2026
    node: label
    default: Summary
  - name: summaryLevel
    figmaPropertyType: excluded # semantic heading tag only; measured margin 0 (19.11.2026)
  - name: group
    figmaPropertyType: excluded # behavior only
  - name: button mode
    props:
      [button, buttonWide, buttonColor, buttonSize, buttonLabelOpen, buttonLabelClose, buttonIconOpen, buttonIconClose]
    figmaPropertyType: excluded # button mode not mirrored (19.11.2026, gate Q7)
  # Figma-only (09.12.2026, UX feedback: default text stayed when content was pasted into the slot) — no code prop.
  # "text OR slot": two independent booleans, same pattern as the `Item` set's `show content`/`content`. open=true variants only.
  - name: show text
    figmaOnly: true
    figmaProperty: show text
    figmaPropertyType: boolean
    default: true
    node: TEXT `text` (visible)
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
  options: [default, hover, focus, active, disabled] # columns
  sources:
    hover: ':hover:not(:disabled) / .is-hovered (accordion.mixin.scss #summary)'
    focus: ':focus-visible / .is-focused, ::before ring (accordion.mixin.scss, vars.scss:127-131)'
    active: ':active:not(:disabled) / .is-pressed (accordion.mixin.scss #summary)'
    disabled: ':host(.is-disabled) — summary + marker disabled colors, pointer-events none (accordion.mixin.scss)'
  repair: 'clipsContent=false on root and header of focus variants (old validation repair 1, h1 ring clipped)'

grid: 'columns state (5); rows open(2) › marker position(2) › marker(4, none only under right) › summary visual level(6) = 84 rows → 420 (Accordion); AccordionInverted 14 rows → 70; total 490 ≤ 500'
defaultVariant: 'Accordion · state=default, open=false, summary visual level=base, marker=base, marker position=right · summary "Summary"'

nested:
  - childTag: ds-icon
    childMappingFile: null # no icon.figma.md — sibling / radio-group precedent: glyphs from Icon page (Core / Media 6160:421)
    figmaComponentKey: d04070c1ade27f4f45c16b6f93329ab3325eb206 # Icon set 6185:252 (reference only)
    fixedIcon:
      glyphs:
        caret-down: { component: IconCaretDown, nodeId: '6162:253', key: c7c7b4196dd4a90d94551de41706c0819f920f87 } # marker=base; open → 180°
        plus: { component: IconPlus, nodeId: '6163:238', key: 1e43dd9758cc4a6d95684ec231f151d07dc517f9 } # marker=plus (open → 45°); plus-minus closed
        minus: { component: IconMinus, nodeId: '6162:367', key: 92029ce4b3c9e093f83f704c8bd824fe93b1ae7b } # plus-minus open
      rotation: 'literal, ds-token-check: intentional (accordion.mixin.scss:149-156)'
      structure: 'marker frame (Marker/Width × Marker/Size = 24 × 16) › icon frame (Icon/Size/Base 16, Icon/Padding/Base 1) › glyph instance'
      visibleWhen: 'marker ≠ none'
      colorSource: # REBIND: old set used Icon/Color/Primary for default/focus
        default: '🧩 Component/Accordion/Marker/Color/Base'
        focus: '🧩 Component/Accordion/Marker/Color/Base'
        hover: '🧩 Component/Accordion/Summary/Color/Hover'
        active: '🧩 Component/Accordion/Summary/Color/Active'
        disabled: '🧩 Component/Accordion/Marker/Color/Disabled'
      colorSourceInverted:
        default: '🧩 Component/Accordion/Marker/Color/InvertedBase'
        focus: '🧩 Component/Accordion/Marker/Color/InvertedBase'
        hover: '🧩 Component/Accordion/Summary/Color/InvertedHover'
        active: '🧩 Component/Accordion/Summary/Color/InvertedActive'
        disabled: '🧩 Component/Accordion/Marker/Color/InvertedDisabled'

slots:
  - codeSlot: content # + default slot (same target, `@slot - Same as content`)
    figmaSlot: content
    part: content
    position: only child
    content: open
    preferred: []
    defaultFill: 'empty (09.12.2026); the default text is the sibling TEXT `text` before the slot (Figma-only `show text` / `text`): Body/Font + Body/Color (inverted: Summary/Color/InvertedBase), letterSpacing Alias LetterSpacing/Text, literal lineHeight 150%, NO padding (code has none) — gate Q8'
    shownWhen: open=true and show content # hidden={!open}; slot visible bound to `show content`
    figmaPropertyKey: { Accordion: 'content#8618:421', AccordionInverted: 'content#8621:71' }
    visibleProperty: { Accordion: 'show content#8689:1808', AccordionInverted: 'show content#8689:2371' }

propertyOrder: # render order, panel top → bottom; same in every set (ds-figma-build → Property order). Human reorders by hand in the panel (14.12.2026)
  all: [summary, show text, text, show content, content]

variations: [] # `show text` / `show content` are Figma-only (no code variation) — Variations placeholder section deleted 09.12.2026
interactions: 'per row: default→hover ON_HOVER, default→active ON_PRESS, hover→active ON_PRESS (294 reactions). CSS transitions (open/close grid-rows, marker rotation) not mirrored.'

device:
  responsiveBindings: # all via sync-managed component aliases — bind the component variable, no routing variable
    - {
        cssVar: --ds-accordion-summary-typo (fontSize),
        routingVariable: '🧩 Component/Accordion/Summary/Typo/FontSize',
        aliases: '📱 Device/🔤 Text/Size/Base',
        device: 'VariableID:13:783',
      }
    - {
        cssVar: --ds-accordion-summary-level-1 (fontSize),
        routingVariable: '🧩 Component/Accordion/Summary/Level/1/FontSize',
        aliases: '📱 Device/🔤 Text/Size/3XL',
        device: 'VariableID:13:807',
      }
    - {
        cssVar: --ds-accordion-summary-level-2 (fontSize),
        routingVariable: '🧩 Component/Accordion/Summary/Level/2/FontSize',
        aliases: '📱 Device/🔤 Text/Size/2XL',
        device: 'VariableID:13:803',
      }
    - {
        cssVar: --ds-accordion-summary-level-3 (fontSize),
        routingVariable: '🧩 Component/Accordion/Summary/Level/3/FontSize',
        aliases: '📱 Device/🔤 Text/Size/XL',
        device: 'VariableID:13:819',
      }
    - {
        cssVar: --ds-accordion-summary-level-4 (fontSize),
        routingVariable: '🧩 Component/Accordion/Summary/Level/4/FontSize',
        aliases: '📱 Device/🔤 Text/Size/LG',
        device: 'VariableID:13:823',
      }
    - {
        cssVar: --ds-accordion-summary-level-5 (fontSize),
        routingVariable: '🧩 Component/Accordion/Summary/Level/5/FontSize',
        aliases: '📱 Device/🔤 Text/Size/Base',
        device: 'VariableID:13:783',
      }
  # plan assumption "h1–h5 device ids present" confirmed 08.12.2026 (Level/N → Heading/Level/N → Device sizes)

tokens: # ids from css-token-lookup.mjs (08.12.2026). libraryKey copied from accordion-list.figma.md only where its variableId is identical; `pending` = search_design_system not run (no Figma MCP)
  - {
      figmaVariable: none,
      binds: 'variant root width 480',
      bind: false,
      reason: 'code width is 100% of the container (behavior width: fill); Figma needs a fixed demo width — same as accordion-list',
    }
  - {
      cssVar: --ds-accordion-header-min-height,
      figmaVariable: '🧩 Component/Accordion/Header/MinHeight',
      variableId: 'VariableID:13:2956',
      libraryKey: 5109b6d8eeffd86bf1d6b526fcdc70c51ff414bb,
      binds: 'header + summary minHeight (40)',
    }
  - {
      cssVar: --ds-accordion-summary-gap,
      figmaVariable: '🧩 Component/Accordion/Summary/Gap',
      variableId: 'VariableID:13:2917',
      libraryKey: 2923010a984059980b3024b4a8ed50048f683e2c,
      binds: 'summary itemSpacing (8)',
    }
  - {
      cssVar: --ds-accordion-summary-color-base,
      figmaVariable: '🧩 Component/Accordion/Summary/Color/Base',
      variableId: 'VariableID:13:2918',
      libraryKey: 317fc4bdb083c9c43a77e287b21ff8684feec9c1,
      binds: 'label fill default/focus',
    }
  - {
      cssVar: --ds-accordion-summary-color-hover,
      figmaVariable: '🧩 Component/Accordion/Summary/Color/Hover',
      variableId: 'VariableID:13:2919',
      libraryKey: 2979d863313bb583b110ee19d4484741e0efe698,
      binds: 'label + glyph fill hover',
    }
  - {
      cssVar: --ds-accordion-summary-color-active,
      figmaVariable: '🧩 Component/Accordion/Summary/Color/Active',
      variableId: 'VariableID:13:2920',
      libraryKey: 61540fb0615ab74d6b2a964b817341b21cf58eb6,
      binds: 'label + glyph fill active',
    }
  - {
      cssVar: --ds-accordion-summary-color-disabled,
      figmaVariable: '🧩 Component/Accordion/Summary/Color/Disabled',
      variableId: 'VariableID:471:1003',
      libraryKey: 4540c8087fc32ae9cd2df82aad233b1804c80684,
      binds: 'label fill disabled',
    }
  - {
      cssVar: --ds-accordion-summary-color-inverted-base,
      figmaVariable: '🧩 Component/Accordion/Summary/Color/InvertedBase',
      variableId: 'VariableID:471:1000',
      libraryKey: afe529f56f0ebb65fee21922493c387e61254fe0,
      binds: 'inverted label default/focus; inverted content fill',
    }
  - {
      cssVar: --ds-accordion-summary-color-inverted-hover,
      figmaVariable: '🧩 Component/Accordion/Summary/Color/InvertedHover',
      variableId: 'VariableID:471:1001',
      libraryKey: 842451119dd3d08192cc386a881abcc2f36da422,
      binds: 'inverted label + glyph hover',
    }
  - {
      cssVar: --ds-accordion-summary-color-inverted-active,
      figmaVariable: '🧩 Component/Accordion/Summary/Color/InvertedActive',
      variableId: 'VariableID:471:1002',
      libraryKey: f5b4a193503ae3ccb445282f997cb2bcd6a8ebe7,
      binds: 'inverted label + glyph active',
    }
  - {
      cssVar: --ds-accordion-summary-color-inverted-disabled,
      figmaVariable: '🧩 Component/Accordion/Summary/Color/InvertedDisabled',
      variableId: 'VariableID:471:1004',
      libraryKey: d0c6e2a3136b8308b9737438af80a7b524ebabb5,
      binds: 'inverted label disabled',
    }
  - {
      cssVar: --ds-accordion-marker-color-base,
      figmaVariable: '🧩 Component/Accordion/Marker/Color/Base',
      variableId: 'VariableID:471:1005',
      libraryKey: 19d7b2771dd4a3193a30bdbbc1558f22e5033aba,
      binds: 'glyph fill default/focus (rebind)',
    }
  - {
      cssVar: --ds-accordion-marker-color-disabled,
      figmaVariable: '🧩 Component/Accordion/Marker/Color/Disabled',
      variableId: 'VariableID:471:1007',
      libraryKey: d36728f4651e6cccdd9fb859d0189e838f645d78,
      binds: 'glyph fill disabled',
    }
  - {
      cssVar: --ds-accordion-marker-color-inverted-base,
      figmaVariable: '🧩 Component/Accordion/Marker/Color/InvertedBase',
      variableId: 'VariableID:471:1006',
      libraryKey: c4d39dc1319304be9a6b53ba4647ff09b98bab22,
      binds: 'inverted glyph default/focus',
    }
  - {
      cssVar: --ds-accordion-marker-color-inverted-disabled,
      figmaVariable: '🧩 Component/Accordion/Marker/Color/InvertedDisabled',
      variableId: 'VariableID:471:1008',
      libraryKey: b008db009016bc3fbedffcab8d5412c491c80caf,
      binds: 'inverted glyph disabled',
    }
  - {
      cssVar: --ds-accordion-marker-width,
      figmaVariable: '🧩 Component/Accordion/Marker/Width',
      variableId: 'VariableID:13:2958',
      libraryKey: 1cded88194e310f19698474f71ae78f1d49174d7,
      binds: 'marker frame width (24)',
    }
  - {
      cssVar: --ds-accordion-marker-size,
      figmaVariable: '🧩 Component/Accordion/Marker/Size',
      variableId: 'VariableID:13:2957',
      libraryKey: a71f114b34602fdc0d0d3aca7345dea743d28535,
      binds: 'marker frame height + minWidth (16)',
    }
  - {
      cssVar: --ds-icon-size-base,
      figmaVariable: '🧩 Component/Icon/Size/Base',
      variableId: 'VariableID:13:1599',
      libraryKey: 7b18d28dd57958612efab1d2fbce0cbee5a01a83,
      binds: 'icon frame 16',
    }
  - {
      cssVar: --ds-icon-padding-base,
      figmaVariable: '🧩 Component/Icon/Padding/Base',
      variableId: 'VariableID:13:1604',
      libraryKey: 09a7cea62b1d04e9d8d4aad655ae8bcbfa614881,
      binds: 'icon padding 1',
    }
  - {
      cssVar: --ds-accordion-radius,
      figmaVariable: '🧩 Component/Accordion/Radius',
      variableId: 'VariableID:13:2902',
      libraryKey: e066be9699e87427cdb90826e6ccf23731a048dd,
      binds: 'focus ring radius (4)',
    }
  - {
      cssVar: --ds-alias-interaction-focus-size-inner,
      figmaVariable: '🔗 Alias/✨ Interaction/Focus/Size/Inner',
      variableId: 'VariableID:13:178',
      libraryKey: 5b5b8906bfeeb6e8cea21aeaacd0db42122a9ccb,
      binds: 'inner ring weight (2)',
    }
  - {
      cssVar: --ds-alias-interaction-focus-size-outer,
      figmaVariable: '🔗 Alias/✨ Interaction/Focus/Size/Outer',
      variableId: 'VariableID:13:179',
      libraryKey: 01886af3eeab9960c6d62fe705e0c47528d1a6ab,
      binds: 'outer ring weight (5)',
    }
  - {
      cssVar: --ds-alias-interaction-focus-color-border,
      figmaVariable: '🔗 Alias/✨ Interaction/Focus/Color/Border',
      variableId: 'VariableID:13:188',
      libraryKey: 40ac22b89023ab4f01ea84055a12c08b8bf33b9b,
      binds: 'inner ring color',
    }
  - {
      cssVar: --ds-alias-interaction-focus-color-base,
      figmaVariable: '🔗 Alias/✨ Interaction/Focus/Color/Base',
      variableId: 'VariableID:13:182',
      libraryKey: 69df6845a04ec6921a9450287b07eb0d69991979,
      binds: 'outer ring color',
    }
  - {
      cssVar: --ds-alias-interaction-focus-color-inverted,
      figmaVariable: '🔗 Alias/✨ Interaction/Focus/Color/Inverted',
      variableId: 'VariableID:13:183',
      libraryKey: a6901a87ec0ce3349341a3c0614ed6ecbaeb4b0a,
      binds: 'outer ring color (inverted)',
    }
  - {
      cssVar: --ds-alias-text-letter-spacing-text,
      figmaVariable: '🔗 Alias/🔤 Text/LetterSpacing/Text',
      variableId: 'VariableID:13:280',
      libraryKey: 71fe2529e3c342556d8860b5a91d676a31ab4ecb,
      binds: 'label + content letterSpacing (FLOAT 0; Typo/LetterSpacing is STRING)',
    }
  # Typography — bound: FontFamily, FontSize, FontWeight. Literal: LineHeight (STRING; base 150%, hN 130% — re-measure), TextDecoration NONE, TextCase ORIGINAL.
  - cssVar: --ds-accordion-summary-typo
    figmaVariable: '🧩 Component/Accordion/Summary/Typo/*'
    FontFamily: { variableId: 'VariableID:13:2903', libraryKey: 92a45ec790113afecf1e6cf80aeca4dfa0b19e8a }
    FontSize: { variableId: 'VariableID:13:2904', libraryKey: 18f2d0b89792e55d9f7b9ee6d0b3998fd47f2afe } # → Device/Text/Size/Base
    FontWeight: { variableId: 'VariableID:13:2905', libraryKey: ff1855681fbffd37c71e553275c11cbb66bf4900 }
    LineHeight: { variableId: 'VariableID:13:2906', bound: false }
    LetterSpacing: { variableId: 'VariableID:13:2907', bound: false } # → Alias LetterSpacing/Text instead
  - cssVar: --ds-accordion-summary-level-N # N = 1…5, `Accordion` set only
    figmaVariable: '🧩 Component/Accordion/Summary/Level/N/*'
    FontFamily:
      {
        L1: 'VariableID:13:2921',
        L2: 'VariableID:13:2928',
        L3: 'VariableID:13:2935',
        L4: 'VariableID:13:2942',
        L5: 'VariableID:13:2949',
        libraryKey:
          {
            L1: a8e93d6fe355de870e4adbad0e1cd7db6a173585,
            L2: 93fd63f6c886ae33c71a8381c0b606f2c7fe0deb,
            L3: 7411c0776b06f4a68ad6221d0546f81493f34547,
            L4: 1667d6345238853dbd0028dfe65bbed709c5a8f0,
            L5: 0eb3157a82e755787f0916df8b2c3db1217a05de,
          },
      }
    FontSize:
      {
        L1: 'VariableID:13:2922',
        L2: 'VariableID:13:2929',
        L3: 'VariableID:13:2936',
        L4: 'VariableID:13:2943',
        L5: 'VariableID:13:2950',
        libraryKey:
          {
            L1: 987830e0a408c2bec33541c772cea04a321612e1,
            L2: fa6a73312fbda4e6a501f05f56ad945cc3f5a706,
            L3: e1b92dfbe51696b328234b630f28b4867fc9087d,
            L4: a8ec866320c1359172bff38dd5b7dce4dfe58da4,
            L5: dfebc579f929acb15de78e2631e4725c6647f366,
          },
      }
    FontWeight:
      {
        L1: 'VariableID:13:2923',
        L2: 'VariableID:13:2930',
        L3: 'VariableID:13:2937',
        L4: 'VariableID:13:2944',
        L5: 'VariableID:13:2951',
        libraryKey:
          {
            L1: daa7baa3ec0ca31c51a05087776ee63e58b206f7,
            L2: 576ef6bc288802ad14d690253c59b83aa6a31ee8,
            L3: 436f6d6fbcf5bad7ecf8c4d039e50f4e30b46005,
            L4: 6d50abc5babba58571925ebf491664618a32696a,
            L5: 624ea3b877b1d2bd4a7aa536f199605ba2529b8b,
          },
      }
    LineHeight: { bound: false } # STRING
  # Content default fill (Figma only; sibling precedent, gate Q8)
  - {
      cssVar: --ds-body-color,
      figmaVariable: '🧩 Component/Body/Color',
      variableId: 'VariableID:13:1348',
      libraryKey: 6f2da2d27bf4677d7c240498191d0272f108d448,
      binds: 'content text fill',
    }
  - cssVar: --ds-body-font
    figmaVariable: '🧩 Component/Body/Font/*'
    FontFamily: { variableId: 'VariableID:13:1350', libraryKey: 29c2eac3cc2b8f714a26161fd7c77983d27ec0d6 }
    FontSize: { variableId: 'VariableID:13:1351', libraryKey: 327511452669f52e4739d0b79be9ca00bcfa4911 }
    FontWeight: { variableId: 'VariableID:13:1352', libraryKey: 897e6ec531ac1ddeebb1d550ae54534a52b46ac2 }
    LineHeight: { variableId: 'VariableID:13:1353', bound: false } # literal 150%

figmaStructure:
  component: 'VERTICAL, FILL width (480 representation width, sibling precedent), no fill; children header · content (open=true only)'
  header: 'VERTICAL, minHeight Header/MinHeight, counter-axis center; child summary FILL'
  summary: 'HORIZONTAL, counter-axis center, itemSpacing Summary/Gap, no padding, no fill; children label (FILL, wraps) · marker (marker position=left → first) · focus ring (state=focus: ABSOLUTE inset 0, radius Accordion/Radius, inner + outer ring frames, outside strokes)'
  content: 'open=true only: VERTICAL › TEXT text (visible = show text, characters = text, "Content") · SLOT content (empty, visible = show content, no padding)'

measurements: # options for the Sizes table: [base, h1, h2, h3, h4, h5]; rows numbered 1 min height, 2 marker, 3 gap, 4 focus ring, 5 radius, 6 text
  # confirmed 19.11.2026; still valid 08.12.2026 — `git diff 60c27345c HEAD` touches no token and only button-mode / interpolate-size SCSS (outside the Figma surface)
  drawnOption: base
  drawnState: default # gate Q9 (no state shows a box)
  extraInstances: [open, focus] # gate Q9
  behavior:
    width: fill
    overflow: wrap # long summary wraps, marker stays
  rows:
    - {
        property: Min height,
        kind: size,
        group: limit,
        show: drawn,
        instance: main,
        values: { base: { px: 40, token: '🧩 Component/Accordion/Header/MinHeight' } },
      }
    - {
        property: Marker (W × H),
        kind: size,
        group: fixed,
        show: drawn,
        instance: main,
        values: { base: { px: '24 × 16', token: '🧩 Component/Accordion/Marker/Width × /Size' } },
      }
    - {
        property: Gap,
        kind: spacing,
        group: inner spacing,
        show: drawn,
        instance: main,
        values: { base: { px: 8, token: '🧩 Component/Accordion/Summary/Gap' } },
      }
    - {
        property: Focus ring,
        kind: shape,
        group: fixed,
        show: drawn,
        instance: focus,
        values: { base: { px: '2 / 5', token: '🔗 Alias/✨ Interaction/Focus/Size/Inner / Outer' } },
      }
    - {
        property: Radius,
        kind: shape,
        group: fixed,
        show: drawn,
        instance: focus,
        values: { base: { px: 4, token: '🧩 Component/Accordion/Radius' } },
      }
    - property: Text (summary)
      kind: type
      group: typography
      show: drawn
      instance: main
      values: # one row, M/T/D cells (gate Q9); hN from tokens, unmeasured
        base: { px: '16 / 24 · 400', token: '🧩 Component/Accordion/Summary/Typo' }
        h1:
          {
            px: { mobile: 28, tablet: 40, desktop: 40 },
            token: '🧩 Component/Accordion/Summary/Level/1',
            note: unmeasured,
          }
        h2:
          {
            px: { mobile: 24, tablet: 32, desktop: 32 },
            token: '🧩 Component/Accordion/Summary/Level/2',
            note: unmeasured,
          }
        h3:
          {
            px: { mobile: 20, tablet: 24, desktop: 24 },
            token: '🧩 Component/Accordion/Summary/Level/3',
            note: unmeasured,
          }
        h4: { px: 18, token: '🧩 Component/Accordion/Summary/Level/4', note: unmeasured }
        h5: { px: 16, token: '🧩 Component/Accordion/Summary/Level/5', note: unmeasured }
    - {
        property: Height (host,
        content),
        kind: size,
        group: derived,
        show: skip,
        reason: 'host = header min-height; content from slot',
      }
```

## Completeness checklist (08.12.2026)

- Props extracted and typed: yes. No parent-set props.
- `@part` ↔ `part=`: 4 / 4 match (header, summary, marker, content).
- CSS vars → variable ids: all resolved, none guessed.
- Responsive bindings: all 6 font sizes have a `device` id.
- Nested keys: glyph keys present (sibling).
- Library keys: all present (23 filled 08.12.2026).
- Measurements: 19.11.2026 triage still valid (no token / non-button style change since).

## Open / carry-over (gate Q4)

- Visual tests too tolerant / stale bold `accordion-markers-*` snapshot (F8) — human re-baselines on the PR.
- After sign-off: add `accordion.visual.html` cases for summary-visual-level h1–h5 and inverted markers left/right (gate Q11).
