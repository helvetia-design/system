# tabs → Figma mapping

Plan: `docs/plans/components/tabs-figma-plan.md` (gate decisions Q1–Q11 approved by the human 14.12.2026,
"A, alle Empfehlungen ok"). Family: owner `ds-tabs`, contained sub-components `ds-tab` (`../tab/tab.figma.md`)
and `ds-tab-panel` (`../tab-panel/tab-panel.figma.md`). Build order (default dispatch): `TabPanel` → `Tab` →
`Tabs`. The full set is `Tabs`, `TabsInverted`, `TabsNavigation`, `TabsNavigationInverted` (120 each),
`Tab` / `TabInverted` (24 each), `TabNavigation` / `TabNavigationInverted` (4 each), `TabPanel` (1).

> **Status: default dispatch (14.12.2026)** — mapping written, default variants built in the `review` frame, waiting
> for the playbook gate **approve the default variant**. Checkpoint lines are in `checkpoints:` below.

```yaml
sets: # filled in by ds-figma-build; default set first
  - name: Tabs # code default: color=default, fullwidth=false, vertical=false, verticalColSize=one-third (no effect while horizontal)
    figmaComponentKey: 75ee95f7eefe8c227e642d30698c9f82e091ef59
    figmaMasterNodeId: '8857:9500' # 120 variants
    defaultVariantNodeId: '8837:3950' # 600 wide (fixed stand-in for the block width, like Steps); first layer of the set
    axes: [color, fullwidth, vertical, vertical col size]
  - name: TabsInverted # 120 variants; code overrides every colour with the inverted palette, so the 5 colour options render alike (plan count kept)
    figmaComponentKey: ad17f669066be46a07a49f2d925c0f1429885d88
    figmaMasterNodeId: '8857:9501'
  - name: TabsNavigation # gate Q1: different HTML (<nav>, no tablist, no panels); 120 variants
    figmaComponentKey: fd5eeaef7febef82fd8edada4db77c3137a3b179
    figmaMasterNodeId: '8857:9502'
  - name: TabsNavigationInverted # 120 variants
    figmaComponentKey: 2e9e54a5827cb9a2b1c75a6b63d3050e9fc527e4
    figmaMasterNodeId: '8857:9503'
figmaPage: Core / Navigation # page 6354:1379
figmaDocFrameNodeId: '8836:405' # "Tabs Documentation" (Sets frame 8836:415; template stacks Primary 8836:416 / Inverted 8836:487 hidden for the fan-out), appended last to Documentation Frames 6354:1382 after Steps Documentation, cloned from template 2758:160 on 14.12.2026; header set: status=review, v0.2.0, 14.12.2026, 3 hyperlinks. Appended last to Documentation Frames
copyMe: '8836:409' # Copy me section; instance 8873:8527 of the default variant 8837:3950, width FILL (behavior.width fill), no property overridden
anatomySectionNodeId: '8836:411'
measurementsSectionNodeId: '8836:412'
header:
  lead: 'Tabs coordinates ds-tab and ds-tab-panel children into an accessible tabbed interface, supporting panels and navigation variants.' # read from the tabs.tsx JSDoc lead at build time
  links:
    storybook: https://helvetia-design.vercel.app/?path=/docs/components-navigation-tabs-tabs--tabs # TABS_DOC_CONFIG.tabs[0].storyId
    toky: https://helvetia-toky.vercel.app?filter=tabs # 🧩 Component/Tabs/*
    github: https://github.com/helvetia-design/system/tree/main/packages/core/src/components/navigation/tabs
checkpoints:
  mapping: done # 14.12.2026 — every CSS var has a variable id and a published DS - Foundation key except the 3 badge tokens (2 deferred by gate decision, mix is a STRING); triage has no unresolved "ask" rows (see ## Open questions)
  defaultVariant: built # 14.12.2026 — default variants of TabPanel (8836:4564), Tab selected=false (8837:3923), Tab selected=true (8837:3932) and Tabs (8837:3950) in the review frame https://www.figma.com/design/NzMFv5HwO14Mmro8bWyvlO?node-id=8836-4561 — waiting for the playbook gate approve the default variant. Every value bound; lineHeight / textDecoration / textTransform are literals (STRING variables cannot be bound); the 3 badge tokens stay unbound (deferred / STRING). Not fanned out.
  build: done # 14.12.2026 — full sets built in https://www.figma.com/design/NzMFv5HwO14Mmro8bWyvlO?node-id=8836-405 (Sets 8836:415, Tabs Documentation): Tabs 8857:9500, TabsInverted 8857:9501, TabsNavigation 8857:9502, TabsNavigationInverted 8857:9503 (120 each), Tab 8842:4006, TabInverted 8844:4087 (24 each), TabNavigation 8844:4088, TabNavigationInverted 8844:4089 (4 each), TabPanel 8836:4564 (single component). Labeled grids, dividers, hover/press reactions on Tab and TabInverted and the Variations section (8836:410) done. Waiting for the playbook gate approve the Figma sections, then figma review. Open: badge ring tokens unbound (deferred), badge tint note (STRING). 14.12.2026 repair pass (gate decision: scroll buttons): `show scroll buttons` BOOLEAN (default false) added to all four sets (Tabs `show scroll buttons#8880:0`, TabsInverted `#8881:0`, TabsNavigation `#8881:121`, TabsNavigationInverted `#8881:242`); in the 60 horizontal variants of each set the `tablist` is wrapped in `tablist-outer` (prev `scroll-button` · `tablist` · next `scroll-button`, plus an absolute `scroll-fade`); vertical variants untouched; variant counts unchanged (120 each).
  copyMe: done # 14.12.2026 - section 8836:409, instance 8873:8527 of the default variant (color=default, fullwidth=false, vertical=false, vertical col size=one third), width FILL, no property overridden. Isolated run: approval is the playbook gate approve the Figma sections.
  anatomy: done # 14.12.2026 - section 8836:411, one Tabs instance; markers A indicator (underline of Tab 1), B Tab (outline on Tab 2), C tablist, D Tab panel (purple dashed outlines on B, C, D); E scroll-button is legend-only (conditional, not drawn). Legend text verbatim from the @part JSDoc and the class JSDoc of ds-tab / ds-tab-panel. Awaiting gate approve the Figma sections. 14.12.2026 repair pass: the diagram instance now has `show scroll buttons=true`; E gets `marker-E` (dot x 596, leader 46) and a purple dashed `outline-E` on the next button (588,66, 40x42); the instance shift moved marker-A, marker-B and outline-B by +44 and outline-C to the narrower tablist (x 72, 512 wide). Legend unchanged.
  measurements: done # 14.12.2026 - section 8836:412: drawing (one Tabs instance 240 wide, rows 1-5, 8, 9), sizes table (9 rows, one Tabs column; rows 6 and 7 vertical gap are table-only), behavior card (Fill, scrolls on overflow). Vertical gap bound to the token 24px, not the 16px code render. Awaiting gate approve the Figma sections.

anatomy: # @part tags match part= in render(): tablist tabs.tsx:356, indicator :368, scroll-button :385/:396. Text = JSDoc verbatim. Letters follow the drawing left to right (14.12.2026)
  - letter: A
    part: indicator
    description: 'The animated line under the selected tab.'
  - letter: B
    subComponent: ds-tab
    part: Tab (ds-tab)
    description: 'Tab renders a single tab button inside a ds-tabs group, supporting both the panels and navigation variants.'
  - letter: C
    part: tablist
    description: 'The tablist container.'
  - letter: D
    subComponent: ds-tab-panel
    part: Tab panel (ds-tab-panel)
    description: 'Tab Panel displays the content area associated with a ds-tab, visible when its controlling tab is selected.'
  - letter: E
    part: scroll-button
    marker: true # conditional (horizontal overflow only); drawn on the next button of an instance with show scroll buttons=true (14.12.2026)
    description: 'The carousel scroll buttons, shown when the tabs overflow.'
# Letters re-lettered by PHASE 7. Conditional parts: scroll-button (horizontal overflow only), panels (panels sets only).

props:
  - {
      name: color,
      type: enum,
      options: [purple, green, red, yellow],
      default: '(unset → grey)',
      figmaProperty: color,
      figmaPropertyType: variant,
      figmaOptions: [default, purple, green, red, yellow],
    } # re-skins track, indicator and tab underline; pre-sets every Tab instance underline
  - {
      name: fullwidth,
      type: boolean,
      default: false,
      figmaProperty: fullwidth,
      figmaPropertyType: variant,
      figmaOptions: ['false', 'true'],
    }
  - { name: inverted, type: boolean, default: false, figmaPropertyType: top-level-split } # Tabs / TabsInverted (rule 2); pre-sets every Tab instance to the TabInverted mirror
  - {
      name: vertical,
      type: boolean,
      default: false,
      figmaProperty: vertical,
      figmaPropertyType: variant,
      figmaOptions: ['false', 'true'],
    }
  - {
      name: verticalColSize,
      type: enum,
      options: [full, half, one-quarter, one-third, three-quarters, two-thirds],
      default: one-third,
      figmaProperty: vertical col size,
      figmaPropertyType: variant,
      figmaOptions: [one third, full, half, one quarter, three quarters, two thirds],
    } # only effective while vertical=true (kept in the cross product, gate Q2)
  - {
      name: '[navigation]',
      type: derived,
      figmaPropertyType: top-level-split,
      note: 'not a prop: derived from children (no ds-tab-panel → <nav> mode). TabsNavigation / TabsNavigationInverted, gate Q1',
    }
  - {
      name: '[scroll buttons]',
      type: derived,
      figmaProperty: show scroll buttons,
      figmaPropertyType: boolean,
      default: false,
      figmaPropertyKeys:
        {
          Tabs: 'show scroll buttons#8880:0',
          TabsInverted: 'show scroll buttons#8881:0',
          TabsNavigation: 'show scroll buttons#8881:121',
          TabsNavigationInverted: 'show scroll buttons#8881:242',
        },
      note: 'not a prop: the carousel buttons render when the horizontal tablist overflows (has-overflow). Drives visible of both `scroll-button` layers and `scroll-fade` (horizontal variants only; no effect on vertical=true, code renders no buttons there). Depicts overflow to the right: prev at Scroll/Btn/Opacity/Inactive, next opaque. Gate decision 14.12.2026, no new variant axis',
    }
  - { name: label, type: string, figmaPropertyType: excluded, note: 'aria-label of the nav / tablist, not rendered' }
  - {
      name: value,
      type: string,
      figmaPropertyType: excluded,
      note: 'the selected state of the slotted Tab instances (gate Q3): the designer sets selected=true on exactly one Tab instance',
    }
  - { name: '[excluded]', figmaPropertyType: excluded, props: [dsChange] }

states: none # the host has no hover / active / disabled look; Tab carries state (default / hover / active)

nested:
  - {
      childTag: ds-tab,
      childMappingFile: ../tab/tab.figma.md,
      subComponent: true,
      relation: contained,
      figmaComponentKey: 1ccdba17dc43e046ae3a6d67ae690a8f373e699d,
    } # Tab (key of the Tab set; TabInverted b1398ae653e57d7bcc2ebe0ffc14c76867be5b9b, TabNavigation d03d2409b332ec7ca449c99dc14f45d6ee792061, TabNavigationInverted a8faf9ef4a4065c2158d3c18204d573d740c0295); TabsInverted → TabInverted, TabsNavigation → TabNavigation, TabsNavigationInverted → TabNavigationInverted
  - {
      childTag: ds-tab-panel,
      childMappingFile: ../tab-panel/tab-panel.figma.md,
      subComponent: true,
      relation: contained,
      figmaComponentKey: b646eaf51fecd11e63f445a0729f46367fea8e51,
    }
  - {
      childTag: ds-icon,
      childMappingFile: ../../../media/icon/icon.figma.md,
      relation: 'fixed glyphs nested directly in the carousel scroll buttons (IconCaretLeft / IconCaretRight, not the Icon wrapper set; width/height bound to Component/Icon/Size/SM, fill to Scroll/Btn/Color/Base/Text or the Inverted variant; no instance swap exposed; repaired by figma review 15.12.2026); shown with show scroll buttons=true, hidden in the default variant. The glyph draws 14px where the code ds-icon sm draws 12.25px inside its padding: convention kept, as on Badge (human, 15.12.2026)',
      figmaComponent: 'IconCaretLeft / IconCaretRight',
    }
  - {
      childTag: ds-badge,
      childMappingFile: ../../../indicators/badge/badge.figma.md,
      relation: 'consumer-slotted into a Tab (open badge slot, preferred instance); not part of the default variant',
      figmaComponent: Badge,
      figmaComponentKey: fdab22a1d944c6429591191619c053852606789c,
    }

slots: # one per code @slot that takes sub-component instances
  - codeSlot: tab
    figmaSlot: tabs
    part: tablist
    preferred: [Tab] # TabsInverted → TabInverted, TabsNavigation → TabNavigation, TabsNavigationInverted → TabNavigationInverted
    defaultFill: '3 × Tab, labels Tab 1 / Tab 2 / Tab 3, #1 selected=true, the others selected=false; instances pre-set to the variant (inverted, vertical, fullwidth, color)'
    figmaPropertyKey: 'tabs (suffix differs per set: Tabs tabs#8857:0, TabsInverted tabs#8857:2, TabsNavigation tabs#8857:4, TabsNavigationInverted tabs#8857:5)'
  - codeSlot: ''
    figmaSlot: tab panels # panels sets only; TabsNavigation* have no panels slot
    preferred: [TabPanel]
    defaultFill: '1 × TabPanel (the selected one)'
    figmaPropertyKey: 'tab panels (Tabs tab panels#8857:1, TabsInverted tab panels#8857:3)'

propertyOrder: # render order; filled per set at the fan-out. `show scroll buttons` renders first (the prev button precedes the tablist) but was created last in the repair pass (14.12.2026); the API cannot reorder, so the human dragged it to the top in all four sets (confirmed in the properties panel 15.12.2026). componentPropertyDefinitions still lists creation order, so this order cannot be read back through the API
  Tabs: [show scroll buttons, tabs, tab panels]
  TabsInverted: [show scroll buttons, tabs, tab panels]
  TabsNavigation: [show scroll buttons, tabs]
  TabsNavigationInverted: [show scroll buttons, tabs]

variations: # no show boolean on any owner set; Tab / TabNavigation `show badge` entries live in tab.figma.md
  figmaSectionNodeId: '8836:410'
  sets: []

figmaStructure:
  Tabs: "COMPONENT Tabs (default variant): vertical auto-layout, FIXED 600 wide (block width in code; same stand-in as Steps), HUG height. `tablist`: horizontal auto-layout, item spacing Tabs/Gap, padding-bottom Tabs/Border/Width, bottom-only INSIDE stroke = the track (Border/Default colour + width). Inside it the `tabs` slot (3 × Tab). `tab panels` slot (1 × TabPanel) below. The selected underline is the Tab's own `underline` layer (see tab.figma.md), the Figma stand-in for the code `indicator` part. Horizontal variants (repair pass 14.12.2026): the `tablist` sits in `tablist-outer` (horizontal auto-layout, FILL wide, item spacing Scroll/Btn/Margin) between two `scroll-button` frames (width Scroll/Btn/Size, stretch tall, radius Scroll/Btn/Radius, fixed IconCaretLeft / IconCaretRight glyph, size Icon/Size/SM, filled with Scroll/Btn/Color/Base/Text; prev opacity Scroll/Btn/Opacity/Inactive) and an absolute `scroll-fade` (right side, 44 from the right edge, Size wide, gradient). The visible of these three layers is the `show scroll buttons` property. Inverted sets bind the Scroll/Btn/Inverted/* and Scroll/Fade/Inverted/* variables."

tokens: # ids from css-token-lookup.mjs (14.12.2026); libraryKey = DS - Foundation `Design Tokens` (variableSetKey b563ad0f28e332283dfe9f2cd63bb13bcc7cc7a0), read via teamLibrary. Border tokens (BorderColor / BorderWidth / BorderStyle) carry one id and key per part. All published except the three badge tokens.
  - {
      cssVar: --ds-alias-interaction-focus-color-base,
      figmaVariable: 🔗 Alias/✨ Interaction/Focus/Color/Base,
      variableId: 'VariableID:13:182',
      libraryKey: 69df6845a04ec6921a9450287b07eb0d69991979,
      resolved: true,
    }
  - {
      cssVar: --ds-alias-interaction-focus-color-inverted,
      figmaVariable: 🔗 Alias/✨ Interaction/Focus/Color/Inverted,
      variableId: 'VariableID:13:183',
      libraryKey: a6901a87ec0ce3349341a3c0614ed6ecbaeb4b0a,
      resolved: true,
    }
  - {
      cssVar: --ds-alias-motion-duration-fast,
      figmaVariable: null,
      variableId: null,
      libraryKey: null,
      resolved: true,
      bind: false,
      note: 'motion alias, not in Base.tokens.json; CSS transitions only, no Figma representation (gate Q10)',
    }
  - {
      cssVar: --ds-alias-motion-duration-moderate,
      figmaVariable: null,
      variableId: null,
      libraryKey: null,
      resolved: true,
      bind: false,
      note: 'motion alias, not in Base.tokens.json; CSS transitions only, no Figma representation (gate Q10)',
    }
  - {
      cssVar: --ds-alias-motion-easing-move,
      figmaVariable: null,
      variableId: null,
      libraryKey: null,
      resolved: true,
      bind: false,
      note: 'motion alias, not in Base.tokens.json; CSS transitions only, no Figma representation (gate Q10)',
    }
  - {
      cssVar: null,
      figmaVariable: null,
      variableId: null,
      libraryKey: null,
      resolved: true,
      bind: false,
      literal: '(variant root).width=600',
      note: 'block-width stand-in: ds-tabs is display:block (full container width) in code; Figma has no container, so every Tabs* variant root is FIXED 600 wide, same stand-in as ds-steps (gate approved 14.12.2026)',
    }
  - {
      cssVar: null,
      figmaVariable: null,
      variableId: null,
      libraryKey: null,
      resolved: true,
      bind: false,
      literal: 'tablist.width=200 / 300 / 150 / 450 / 400 (vertical col size one third / half / one quarter / three quarters / two thirds; full = FILL)',
      note: 'col-size fraction of the 600 root; code sets #tablist width 33.3333% / 50% / 25% / 75% / 66.6667% / 100%, marked ds-token-check: intentional in tabs.host.scss (layout ratios, identical in every brand)',
    }
  - {
      cssVar: null,
      figmaVariable: null,
      variableId: null,
      libraryKey: null,
      resolved: true,
      bind: false,
      literal: 'scroll-button.height=42 (and a stale 14 on a hidden prev button)',
      note: 'the button stretches to the tablist height in code (align-items: stretch); the hidden layer keeps a stale height, every instance resolves to 42 (figma review 15.12.2026)',
    }
  - {
      cssVar: --ds-tab-panel-padding-x,
      figmaVariable: 🧩 Component/TabPanel/PaddingX,
      variableId: 'VariableID:13:3122',
      libraryKey: 78e4d01044e7798e0b5fa08391f8a14e2fc50dd4,
      resolved: true,
      binds: TabPanel left/right padding,
    }
  - {
      cssVar: --ds-tab-panel-padding-y,
      figmaVariable: 🧩 Component/TabPanel/PaddingY,
      variableId: 'VariableID:13:3123',
      libraryKey: 161afee6d421ed0f1c1c23e939c52fb40d56cc69,
      resolved: true,
      binds: TabPanel top/bottom padding,
    }
  - {
      cssVar: --ds-tabs-border-default,
      figmaVariable: 🧩 Component/Tabs/Border/Default (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3040', width: 'VariableID:13:3041', style: 'VariableID:13:3042' },
      libraryKey:
        {
          color: ffecfdbe2bdc4a38f1c4a3c0f51d1469784311a7,
          width: 46862f088bd2de77814bebcd46bd193809dcb9dc,
          style: d14f2f617bbae3a92845f53b8d32f40bce9ce22f,
        },
      resolved: true,
      binds: 'Tabs `tablist` bottom stroke (color), color=default',
    }
  - {
      cssVar: --ds-tabs-border-green,
      figmaVariable: 🧩 Component/Tabs/Border/Green (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3028', width: 'VariableID:13:3029', style: 'VariableID:13:3030' },
      libraryKey:
        {
          color: ec22f03b6dba67f0cc3b48d49de6f5aa67e4cbb6,
          width: 067493ec1a6525b990d8798fc058e6039e3e8dd3,
          style: 69624e76459a421a87fcbac4cdbea84b1f7a4729,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-border-inverted,
      figmaVariable: 🧩 Component/Tabs/Border/Inverted (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3044', width: 'VariableID:13:3045', style: 'VariableID:13:3046' },
      libraryKey:
        {
          color: 8c154f3965903cfaee13a2072c54e6c67f3e795c,
          width: 96892f82d936775c783ebf45b53a4879bf96c358,
          style: d5d992f955be8b3100761430fb9092362dbb049d,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-border-purple,
      figmaVariable: 🧩 Component/Tabs/Border/Purple (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3037', width: 'VariableID:13:3038', style: 'VariableID:13:3039' },
      libraryKey:
        {
          color: 196cae0df5b0c0eb39f7e940997aa583201bc14b,
          width: d138a407080fd5cefb9a5682c90b2b2b40772f3b,
          style: 7b8831094f962300f7725cb5bcc9f2c4afaa8979,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-border-red,
      figmaVariable: 🧩 Component/Tabs/Border/Red (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3031', width: 'VariableID:13:3032', style: 'VariableID:13:3033' },
      libraryKey:
        {
          color: 1ab6b05fb1e1064fc098874d426258a5cd871166,
          width: 62455380c407d4b730471cd8bf5a56decef2dc6c,
          style: 4c7f7c4fe5e1c9cf48c16594f8668601447fa01d,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-border-width,
      figmaVariable: 🧩 Component/Tabs/Border/Width,
      variableId: 'VariableID:13:3043',
      libraryKey: 85ad44597d710ddd76693dc9d567d087e57a588c,
      resolved: true,
      binds: Tabs `tablist` bottom padding and bottom stroke weight,
    }
  - {
      cssVar: --ds-tabs-border-yellow,
      figmaVariable: 🧩 Component/Tabs/Border/Yellow (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3034', width: 'VariableID:13:3035', style: 'VariableID:13:3036' },
      libraryKey:
        {
          color: bef55718330e53f2ce47faa7a3681da003ad0300,
          width: 4f720125330ed092ddfc8ca53dec99941a7a660f,
          style: c859280f05ba26272a5c49319bad0e7aa2acad8b,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-gap,
      figmaVariable: 🧩 Component/Tabs/Gap,
      variableId: 'VariableID:13:2961',
      libraryKey: f577c6b7d47e86deedac5476902c23b54cd5bdf0,
      resolved: true,
      binds: Tabs `tablist` item spacing (between Tab instances),
    }
  - {
      cssVar: --ds-tabs-indicator-default-selected-base,
      figmaVariable: 🧩 Component/Tabs/Indicator/Default/Selected/Base (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3054', width: 'VariableID:13:3055', style: 'VariableID:13:3056' },
      libraryKey:
        {
          color: 4cd986dfe3038385e8d5da08c7a174a1f8891c66,
          width: 7f3e50a4e73391d2f82e041110e211dde2e097e0,
          style: 1d0837f85fb120892ad7e3087363f541aca0e2d6,
        },
      resolved: true,
      binds: 'Tab `underline` fill (color) and height (width), selected=true, color=default',
    }
  - {
      cssVar: --ds-tabs-indicator-default-selected-hover,
      figmaVariable: 🧩 Component/Tabs/Indicator/Default/Selected/Hover (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3057', width: 'VariableID:13:3058', style: 'VariableID:13:3059' },
      libraryKey:
        {
          color: f6d73fd0181b127095cc00af446945e18ceb64e9,
          width: 6fff0329797383d84170e17ed3dcab0d07e55c34,
          style: ba83f78aa97833278141ed56c46438d511799a0b,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-indicator-default-unselected-base,
      figmaVariable: 🧩 Component/Tabs/Indicator/Default/Unselected/Base (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3048', width: 'VariableID:13:3049', style: 'VariableID:13:3050' },
      libraryKey:
        {
          color: 5e225d2550904357de87a7b226ebf01941285345,
          width: 1161fd5e0cf81656dbf6e45d731ea3d88edd5406,
          style: 195e70f8d603075439cbf8a9cac5a3539d394263,
        },
      resolved: true,
      binds: 'Tab `underline` fill (color) and height (width), selected=false',
    }
  - {
      cssVar: --ds-tabs-indicator-default-unselected-hover,
      figmaVariable: 🧩 Component/Tabs/Indicator/Default/Unselected/Hover (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3051', width: 'VariableID:13:3052', style: 'VariableID:13:3053' },
      libraryKey:
        {
          color: 56b62bc0d09cf173cf42f23d89859a7b96664e5f,
          width: ca434e7cfcee86d63e5f60717916ac5d79185875,
          style: 64b0914741e5e7aaf4b334a70a2d32691f4e484e,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-indicator-green-selected-base,
      figmaVariable: 🧩 Component/Tabs/Indicator/Green/Selected/Base (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3090', width: 'VariableID:13:3091', style: 'VariableID:13:3092' },
      libraryKey:
        {
          color: d8e723399de528f52a22a7b8e8a487d43fffa3ce,
          width: 1e171441a8a3ffd839181991c5a7d9198de95202,
          style: 4255b2a7aba7dfa00c1d118db8d82bdfe33b0e7f,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-indicator-green-selected-hover,
      figmaVariable: 🧩 Component/Tabs/Indicator/Green/Selected/Hover (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3093', width: 'VariableID:13:3094', style: 'VariableID:13:3095' },
      libraryKey:
        {
          color: 56e4427a4776c5e85067a2705029cb16c212d327,
          width: a231a5cf82094bd8d676618ecaace9960dee4a8b,
          style: cb617d43c8c5e4af04ddaeaa4630170d6171b921,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-indicator-green-unselected-base,
      figmaVariable: 🧩 Component/Tabs/Indicator/Green/Unselected/Base (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3084', width: 'VariableID:13:3085', style: 'VariableID:13:3086' },
      libraryKey:
        {
          color: 996404447427cf363c6966f9e6541a27547d4731,
          width: 2d7d02c534225f347bbec3e3806bd4f5f681454e,
          style: 2a3e32f98513d2dfb0c8b26f9e179c19d225d12f,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-indicator-green-unselected-hover,
      figmaVariable: 🧩 Component/Tabs/Indicator/Green/Unselected/Hover (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3087', width: 'VariableID:13:3088', style: 'VariableID:13:3089' },
      libraryKey:
        {
          color: 0a906dc71dd437d3c66c457861fed445ecb533eb,
          width: d13f105b6acd0c5fe8926d54c4e9abe4fbed40ec,
          style: e5709b13e5150635dcc8e04077e67dc9b292fa39,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-indicator-inverted-selected-base,
      figmaVariable: 🧩 Component/Tabs/Indicator/Inverted/Selected/Base (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3114', width: 'VariableID:13:3115', style: 'VariableID:13:3116' },
      libraryKey:
        {
          color: d4b9c2ef789e8a3271105440220f1eb9ce7d43ed,
          width: 1049c2bafd35f486c0a7f02b349fff0a5c680ec8,
          style: 6e84156cc1612924b87c67ff1581239a1c1fc61f,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-indicator-inverted-selected-hover,
      figmaVariable: 🧩 Component/Tabs/Indicator/Inverted/Selected/Hover (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3117', width: 'VariableID:13:3118', style: 'VariableID:13:3119' },
      libraryKey:
        {
          color: d3e095c83f484f628ccac55587667493c423e749,
          width: 3aaf293ef62a47997bdfb6fb11dc1c74cab52a04,
          style: d29c59a61d432eb1a87fc056a548e58c8ff80c39,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-indicator-inverted-unselected-base,
      figmaVariable: 🧩 Component/Tabs/Indicator/Inverted/Unselected/Base (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3108', width: 'VariableID:13:3109', style: 'VariableID:13:3110' },
      libraryKey:
        {
          color: 9a24ac289742eff57091ae4c620cb2bee1cb61d6,
          width: 6912e5e1a40eb2910b3d7e4a12de46e2acfec88c,
          style: 011d4be5aa3a41e3093b56349e64620914976f50,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-indicator-inverted-unselected-hover,
      figmaVariable: 🧩 Component/Tabs/Indicator/Inverted/Unselected/Hover (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3111', width: 'VariableID:13:3112', style: 'VariableID:13:3113' },
      libraryKey:
        {
          color: e5470c0b1263c518d37093194c653dfe9f0f8806,
          width: dd6e5d68d8a169580db8a1adf31d13d89c8f9c2f,
          style: 5aa18859d3992afe2edf584e0701e7fb69607eba,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-indicator-purple-selected-base,
      figmaVariable: 🧩 Component/Tabs/Indicator/Purple/Selected/Base (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3066', width: 'VariableID:13:3067', style: 'VariableID:13:3068' },
      libraryKey:
        {
          color: 4f4ac1c11ad8a1256885e6604965953800ae6dec,
          width: d6381de161b6c48a12514fdf2f6f6705bc6a903a,
          style: 60744c576ff6ca81cc082c01194b6745d567bd67,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-indicator-purple-selected-hover,
      figmaVariable: 🧩 Component/Tabs/Indicator/Purple/Selected/Hover (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3069', width: 'VariableID:13:3070', style: 'VariableID:13:3071' },
      libraryKey:
        {
          color: e0a54bd11ba0bcd09ab36b097c472fe93bf624ac,
          width: 295cf864c0f1a425d98d7668139377c64715dd2e,
          style: 29200a251e75800b4460cdbbdc0f1dda1e68c05c,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-indicator-purple-unselected-base,
      figmaVariable: 🧩 Component/Tabs/Indicator/Purple/Unselected/Base (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3063', width: 'VariableID:13:3064', style: 'VariableID:13:3065' },
      libraryKey:
        {
          color: c833727513fbcb41089111a9a73e965d394135fe,
          width: 09a38d57d2345abb53e37a1cabe81d3903f90a07,
          style: 1be5caab1a20be1dcca38d4a17b8423b9455fb86,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-indicator-purple-unselected-hover,
      figmaVariable: 🧩 Component/Tabs/Indicator/Purple/Unselected/Hover (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3060', width: 'VariableID:13:3061', style: 'VariableID:13:3062' },
      libraryKey:
        {
          color: 370cbd0e5a56b7214f7844eabf70beaee12bfb33,
          width: 197c197d3bbc6a4821942c8401f5c2176ec8989f,
          style: 1def4570ab5d80718219776a1a2b77dac1d3b39d,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-indicator-radius,
      figmaVariable: 🧩 Component/Tabs/Indicator/Radius,
      variableId: 'VariableID:13:3047',
      libraryKey: 1d3b536ba3636179c3a6d29c140314ce49a017fe,
      resolved: true,
      binds: Tab `underline` corner radius,
    }
  - {
      cssVar: --ds-tabs-indicator-red-selected-base,
      figmaVariable: 🧩 Component/Tabs/Indicator/Red/Selected/Base (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3102', width: 'VariableID:13:3103', style: 'VariableID:13:3104' },
      libraryKey:
        {
          color: fde992c03d3bd5cc95240d6d4a3a564f85ac89e2,
          width: 98532f465b2ade3fc157f80c21e186766f0ed177,
          style: c17e9526c6a5402b8c4147987c967ced47b1bc19,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-indicator-red-selected-hover,
      figmaVariable: 🧩 Component/Tabs/Indicator/Red/Selected/Hover (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3105', width: 'VariableID:13:3106', style: 'VariableID:13:3107' },
      libraryKey:
        {
          color: 2575f5791f5ef9db88cdaf17f39617cb91f4af5c,
          width: 4ab19d83b37f2d2138b3bb8692388b31d2a5b8c4,
          style: ce9394b731bbcad1a8db5cc5a8249c297f6211d2,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-indicator-red-unselected-base,
      figmaVariable: 🧩 Component/Tabs/Indicator/Red/Unselected/Base (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3096', width: 'VariableID:13:3097', style: 'VariableID:13:3098' },
      libraryKey:
        {
          color: 4582e075e374c0de1d31e69973655f1a467b5c67,
          width: bba531adadccd71bdda054e36723d599a080113b,
          style: 5905fbb7f170dc3938b1a863affb1f7abd63dd11,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-indicator-red-unselected-hover,
      figmaVariable: 🧩 Component/Tabs/Indicator/Red/Unselected/Hover (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3099', width: 'VariableID:13:3100', style: 'VariableID:13:3101' },
      libraryKey:
        {
          color: 4c7a5129a1e873e0dca1e31f731bb76cdcfcb4f2,
          width: fde2385d652eecd62838d58cd5fa3f943b88ded3,
          style: ab94b3861f79b0b9731af129b9b760526b957edb,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-indicator-yellow-selected-base,
      figmaVariable: 🧩 Component/Tabs/Indicator/Yellow/Selected/Base (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3078', width: 'VariableID:13:3079', style: 'VariableID:13:3080' },
      libraryKey:
        {
          color: d1e84579f0203585ac8f03ea4f76eb3d34c0b583,
          width: 1aa455a16eb2add4c665b973249e52b997506dee,
          style: 042fefbc74fb0b783123a55c324d9cc81b44b740,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-indicator-yellow-selected-hover,
      figmaVariable: 🧩 Component/Tabs/Indicator/Yellow/Selected/Hover (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3081', width: 'VariableID:13:3082', style: 'VariableID:13:3083' },
      libraryKey:
        {
          color: 8d741391f63ed5d220d51d121114082ba607f694,
          width: 83db815a126d3faa34e3dd1bfecfa9260559f366,
          style: 90aa8be096931c2d0c420c3775d9485a4a31f77e,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-indicator-yellow-unselected-base,
      figmaVariable: 🧩 Component/Tabs/Indicator/Yellow/Unselected/Base (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3072', width: 'VariableID:13:3073', style: 'VariableID:13:3074' },
      libraryKey:
        {
          color: 1a8353703f5ed2e237e6a68fdf58e92e71d5b410,
          width: c2090ed834e1207c9599f95ec39546ce712035f6,
          style: 03ddde18d4d5d12008648410893e726af760a58d,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-indicator-yellow-unselected-hover,
      figmaVariable: 🧩 Component/Tabs/Indicator/Yellow/Unselected/Hover (BorderColor / BorderWidth / BorderStyle),
      variableId: { color: 'VariableID:13:3075', width: 'VariableID:13:3076', style: 'VariableID:13:3077' },
      libraryKey:
        {
          color: 061af2b5021e963201c86f27b581d26c765a1c0f,
          width: 17d2bdb4c2d8509043cb09e20ff8a7d2349a334a,
          style: f382d3116cf67576dfe3913d610491277b87dc74,
        },
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-panel-min-height,
      figmaVariable: 🧩 Component/Tabs/Panel/MinHeight,
      variableId: 'VariableID:13:3026',
      libraryKey: a286b950e5d472147da14772c4cc5cf6a9311ea9,
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-panel-padding-x,
      figmaVariable: 🧩 Component/Tabs/Panel/PaddingX,
      variableId: 'VariableID:13:3024',
      libraryKey: fc647802ea24eebc666b2bb7820e95835db36d54,
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-panel-padding-y,
      figmaVariable: 🧩 Component/Tabs/Panel/PaddingY,
      variableId: 'VariableID:13:3025',
      libraryKey: 63d639941747098d4cd688bce10ed9b3fde68c26,
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-panel-vertical-padding-y,
      figmaVariable: 🧩 Component/Tabs/Panel/VerticalPaddingY,
      variableId: 'VariableID:13:3027',
      libraryKey: 20296a33e3ca79206fd3d751764428bcd47b9e83,
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-scroll-btn-color-active-background,
      figmaVariable: 🧩 Component/Tabs/Scroll/Btn/Color/Active/Background,
      variableId: 'VariableID:13:3018',
      libraryKey: ac11835ac63bea64b8f90fd71d0260386c2b8a8f,
      resolved: true,
      binds: 'recorded, not bound: the active state of the scroll button is not drawn',
    }
  - {
      cssVar: --ds-tabs-scroll-btn-color-active-text,
      figmaVariable: 🧩 Component/Tabs/Scroll/Btn/Color/Active/Text,
      variableId: 'VariableID:13:3017',
      libraryKey: e6871030e1a66f3362a33b1fec8af43f03ae8bd5,
      resolved: true,
      binds: 'recorded, not bound: the active state of the scroll button is not drawn',
    }
  - {
      cssVar: --ds-tabs-scroll-btn-color-base-text,
      figmaVariable: 🧩 Component/Tabs/Scroll/Btn/Color/Base/Text,
      variableId: 'VariableID:13:3014',
      libraryKey: 414f9d969eeb4c1565d0dcb9839e815ba5ee6369,
      resolved: true,
      binds: '`scroll-button` caret glyph fill (color), both buttons (Tabs, TabsNavigation)',
    }
  - {
      cssVar: --ds-tabs-scroll-btn-color-hover-background,
      figmaVariable: 🧩 Component/Tabs/Scroll/Btn/Color/Hover/Background,
      variableId: 'VariableID:13:3016',
      libraryKey: 6f500028bd64608ad972ec0ce10827b8a29190c4,
      resolved: true,
      binds: 'recorded, not bound: the hover state of the scroll button is not drawn',
    }
  - {
      cssVar: --ds-tabs-scroll-btn-color-hover-text,
      figmaVariable: 🧩 Component/Tabs/Scroll/Btn/Color/Hover/Text,
      variableId: 'VariableID:13:3015',
      libraryKey: d22d0d394a3a0da3f4e56b7b3b7acce1b5cd8616,
      resolved: true,
      binds: 'recorded, not bound: the hover state of the scroll button is not drawn',
    }
  - {
      cssVar: --ds-tabs-scroll-btn-inverted-color-active-background,
      figmaVariable: 🧩 Component/Tabs/Scroll/Btn/Inverted/Color/Active/Background,
      variableId: 'VariableID:13:3023',
      libraryKey: 5a19bb1dae70d0d879794bce959b85a059e5985c,
      resolved: true,
      binds: 'recorded, not bound: the active state of the scroll button is not drawn',
    }
  - {
      cssVar: --ds-tabs-scroll-btn-inverted-color-active-text,
      figmaVariable: 🧩 Component/Tabs/Scroll/Btn/Inverted/Color/Active/Text,
      variableId: 'VariableID:13:3022',
      libraryKey: 29f446832a4ae04086bfcef984f06f61598dd55e,
      resolved: true,
      binds: 'recorded, not bound: the active state of the scroll button is not drawn',
    }
  - {
      cssVar: --ds-tabs-scroll-btn-inverted-color-base-text,
      figmaVariable: 🧩 Component/Tabs/Scroll/Btn/Inverted/Color/Base/Text,
      variableId: 'VariableID:13:3019',
      libraryKey: 0cf91e1c4e0260b21ca1d9c1913bbaff20dd1334,
      resolved: true,
      binds: '`scroll-button` caret glyph fill (color), both buttons (TabsInverted, TabsNavigationInverted)',
    }
  - {
      cssVar: --ds-tabs-scroll-btn-inverted-color-hover-background,
      figmaVariable: 🧩 Component/Tabs/Scroll/Btn/Inverted/Color/Hover/Background,
      variableId: 'VariableID:13:3021',
      libraryKey: 4b9e12306fc83c7e783945c1ef7a51e3c5e3ef57,
      resolved: true,
      binds: 'recorded, not bound: the hover state of the scroll button is not drawn',
    }
  - {
      cssVar: --ds-tabs-scroll-btn-inverted-color-hover-text,
      figmaVariable: 🧩 Component/Tabs/Scroll/Btn/Inverted/Color/Hover/Text,
      variableId: 'VariableID:13:3020',
      libraryKey: bf8a03431e6a1c1868a1db5c016729d50f89840a,
      resolved: true,
      binds: 'recorded, not bound: the hover state of the scroll button is not drawn',
    }
  - {
      cssVar: --ds-tabs-scroll-btn-margin,
      figmaVariable: 🧩 Component/Tabs/Scroll/Btn/Margin,
      variableId: 'VariableID:13:3011',
      libraryKey: a0d2755d438e3c59f09e661bea068e7f0c297e98,
      resolved: true,
      binds: '`tablist-outer` item spacing (gap between a button and the tablist)',
    }
  - {
      cssVar: --ds-tabs-scroll-btn-opacity-inactive,
      figmaVariable: 🧩 Component/Tabs/Scroll/Btn/Opacity/Inactive,
      variableId: 'VariableID:13:3013',
      libraryKey: f6aeaf7a51e088951b013b0073fafa64b8612a81,
      resolved: true,
      binds: 'prev `scroll-button` opacity (cannot scroll left in the depicted overflow-right state)',
    }
  - {
      cssVar: --ds-tabs-scroll-btn-radius,
      figmaVariable: 🧩 Component/Tabs/Scroll/Btn/Radius,
      variableId: 'VariableID:13:3012',
      libraryKey: 40131dcb21b4032a3f4e7955b0997bb2bb34468f,
      resolved: true,
      binds: '`scroll-button` corner radius (all four corners)',
    }
  - {
      cssVar: --ds-tabs-scroll-btn-size,
      figmaVariable: 🧩 Component/Tabs/Scroll/Btn/Size,
      variableId: 'VariableID:13:3010',
      libraryKey: 030a141cba3b7d7e54136a788ee0bc4716d2db36,
      resolved: true,
      binds: '`scroll-button` width and `scroll-fade` width',
    }
  - {
      cssVar: --ds-tabs-scroll-fade-background,
      figmaVariable: 🧩 Component/Tabs/Scroll/Fade/Background,
      variableId: 'VariableID:13:3008',
      libraryKey: cf15dc6bad28845a2c51553e14fa7f477ce17093,
      resolved: true,
      binds: '`scroll-fade` gradient opaque stop (stop colour bound; the transparent end stop is an unbound alpha-0 literal, no token for transparent)',
    }
  - {
      cssVar: --ds-tabs-scroll-fade-inverted-background,
      figmaVariable: 🧩 Component/Tabs/Scroll/Fade/Inverted/Background,
      variableId: 'VariableID:13:3009',
      libraryKey: 59d692156982f873df09dd525296775412304f14,
      resolved: true,
      binds: '`scroll-fade` gradient opaque stop in the inverted sets (same note)',
    }
  - {
      cssVar: --ds-tabs-tab-badge-color-background-mix,
      figmaVariable: 🧩 Component/Tabs/Tab/Badge/Color/Background/Mix,
      variableId: null,
      libraryKey: null,
      resolved: false,
      note: 'STRING token (a mix share), not bindable; documented as a note on the badge override (gate Q8).',
    }
  - {
      cssVar: --ds-tabs-tab-badge-dot-ring-color,
      figmaVariable: 🧩 Component/Tabs/Tab/Badge/Dot/Ring/Color,
      variableId: null,
      libraryKey: null,
      resolved: false,
      deferred: true,
      note: 'deferred by gate decision (option A): no Figma variable until the CI sync after merge; the badge slot is empty by default, so no default fill binds it. Left unbound. Not created here.',
    }
  - {
      cssVar: --ds-tabs-tab-badge-dot-ring-size,
      figmaVariable: 🧩 Component/Tabs/Tab/Badge/Dot/Ring/Size,
      variableId: null,
      libraryKey: null,
      resolved: false,
      deferred: true,
      note: 'deferred by gate decision (option A): no Figma variable until the CI sync after merge; the badge slot is empty by default, so no default fill binds it. Left unbound. Not created here.',
    }
  - {
      cssVar: --ds-tabs-tab-gap,
      figmaVariable: 🧩 Component/Tabs/Tab/Gap,
      variableId: 'VariableID:13:2965',
      libraryKey: 390f15f6016695fc43d15eece35399269b7fb52e,
      resolved: true,
      binds: Tab item spacing (label to badge slot),
    }
  - {
      cssVar: --ds-tabs-tab-inverted-selected-color-text-active,
      figmaVariable: 🧩 Component/Tabs/Tab/Inverted/Selected/Color/Text/Active,
      variableId: 'VariableID:13:2997',
      libraryKey: 5e0211d095dd7f3fecf1028d4138c8c5c478600d,
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-tab-inverted-selected-color-text-base,
      figmaVariable: 🧩 Component/Tabs/Tab/Inverted/Selected/Color/Text/Base,
      variableId: 'VariableID:13:2995',
      libraryKey: 4468ce2f295b5e6cdc6075becf6dc4ee27f3e9ec,
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-tab-inverted-selected-color-text-hover,
      figmaVariable: 🧩 Component/Tabs/Tab/Inverted/Selected/Color/Text/Hover,
      variableId: 'VariableID:13:2996',
      libraryKey: 5950c344f797b3b919f7d223f91723c056f906ee,
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-tab-inverted-unselected-color-text-active,
      figmaVariable: 🧩 Component/Tabs/Tab/Inverted/Unselected/Color/Text/Active,
      variableId: 'VariableID:13:3007',
      libraryKey: 9e5ce428e7934b3b756736316674481398977868,
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-tab-inverted-unselected-color-text-base,
      figmaVariable: 🧩 Component/Tabs/Tab/Inverted/Unselected/Color/Text/Base,
      variableId: 'VariableID:13:3005',
      libraryKey: ab0175d8f7a930a973cd78d7709b31ade4a5a834,
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-tab-inverted-unselected-color-text-hover,
      figmaVariable: 🧩 Component/Tabs/Tab/Inverted/Unselected/Color/Text/Hover,
      variableId: 'VariableID:13:3006',
      libraryKey: ffaff624ddeb1390e66225a7c1ae17bd60548d34,
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-tab-min-height,
      figmaVariable: 🧩 Component/Tabs/Tab/MinHeight,
      variableId: 'VariableID:13:2964',
      libraryKey: 12cf8923ebb714fd95b61096e88774cb83ccf6fc,
      resolved: true,
      binds: Tab min height,
    }
  - {
      cssVar: --ds-tabs-tab-padding-x,
      figmaVariable: 🧩 Component/Tabs/Tab/PaddingX,
      variableId: 'VariableID:13:2962',
      libraryKey: 193dd18dad4a1f796139b930249d8cd6fd6e51c3,
      resolved: true,
      binds: Tab left/right padding,
    }
  - {
      cssVar: --ds-tabs-tab-padding-y,
      figmaVariable: 🧩 Component/Tabs/Tab/PaddingY,
      variableId: 'VariableID:13:2963',
      libraryKey: 223d34aa19a9a2dc67f15405408f770052f1ff13,
      resolved: true,
      binds: Tab top/bottom padding,
    }
  - {
      cssVar: --ds-tabs-tab-radius,
      figmaVariable: 🧩 Component/Tabs/Tab/Radius,
      variableId: 'VariableID:13:2966',
      libraryKey: 988e5404eaebb46a15b3545bd30384af8d27c1f9,
      resolved: true,
      binds: 'not drawn (focus ring radius, focus is never built)',
    }
  - {
      cssVar: --ds-tabs-tab-selected-color-text-active,
      figmaVariable: 🧩 Component/Tabs/Tab/Selected/Color/Text/Active,
      variableId: 'VariableID:13:2975',
      libraryKey: d5e7b1ca39c4c2701e7c2a2025609dea7685d923,
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-tab-selected-color-text-base,
      figmaVariable: 🧩 Component/Tabs/Tab/Selected/Color/Text/Base,
      variableId: 'VariableID:13:2976',
      libraryKey: 471f33ac6abbb01867777a5c8e0f358295605791,
      resolved: true,
      binds: 'Tab `label` fill, selected=true',
    }
  - {
      cssVar: --ds-tabs-tab-selected-color-text-hover,
      figmaVariable: 🧩 Component/Tabs/Tab/Selected/Color/Text/Hover,
      variableId: 'VariableID:13:2974',
      libraryKey: a2493a51a1267ef524d282231ab597340e243718,
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-tab-unselected-color-text-active,
      figmaVariable: 🧩 Component/Tabs/Tab/Unselected/Color/Text/Active,
      variableId: 'VariableID:13:2985',
      libraryKey: ca9ffa004a4589853b6293ec406d8be0014e808d,
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-tab-unselected-color-text-base,
      figmaVariable: 🧩 Component/Tabs/Tab/Unselected/Color/Text/Base,
      variableId: 'VariableID:13:2986',
      libraryKey: 44dd80e6f2716d799fb37bf28977457709aa2b6a,
      resolved: true,
      binds: 'Tab `label` fill, selected=false',
    }
  - {
      cssVar: --ds-tabs-tab-unselected-color-text-hover,
      figmaVariable: 🧩 Component/Tabs/Tab/Unselected/Color/Text/Hover,
      variableId: 'VariableID:13:2984',
      libraryKey: 4277d1134e0adcf812dc0cfe050ef58e476c0f55,
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-vertical-gap,
      figmaVariable: 🧩 Component/Tabs/Vertical/Gap,
      variableId: 'VariableID:13:3120',
      libraryKey: ae5f64184cb9acbc9c5dcc29d5775b9ce35c0ced,
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-vertical-gap-mobile,
      figmaVariable: 🧩 Component/Tabs/Vertical/GapMobile,
      variableId: 'VariableID:13:3121',
      libraryKey: d4b0ce2e023641ceaf0ee2f7040d1d9ff99b9a5e,
      resolved: true,
    }
  - {
      cssVar: --ds-tabs-tab-unselected-typo-*,
      figmaVariable: 🧩 Component/Tabs/Tab/Unselected/Typo/*,
      variableId:
        {
          fontFamily: 'VariableID:13:2977',
          fontSize: 'VariableID:13:2978',
          fontWeight: 'VariableID:13:2979',
          lineHeight: 'VariableID:13:2980',
          letterSpacing: 'VariableID:13:2981',
          textDecoration: 'VariableID:13:2982',
          textTransform: 'VariableID:13:2983',
        },
      libraryKey:
        {
          fontFamily: 9ce7fcab4de0605f5c70d463fffeda375e7343e5,
          fontSize: 8303c027de3d74dfa3b402130eb351436c6aa643,
          fontWeight: 719cfcc10ba64be64f790901cd5bdddc81f75e0f,
          lineHeight: d0279f807f31aea9f162a2d49ac5b633c0b3c22f,
          letterSpacing: a52ef0ef959066a2875fbb68f1f5a741a535c459,
          textDecoration: 776137da9ec29d15f9e3ceabd58e843bd2ede069,
          textTransform: 09a3b75503e5c2b2b6e980364ff2f8675fe07a64,
        },
      resolved: true,
      binds: 'Tab `label`, selected=false: fontFamily, fontSize, fontWeight (as fontStyle) bound; letterSpacing bound to the Alias FLOAT below; lineHeight, textDecoration, textTransform literal (STRING variables cannot be bound)',
    }
  - {
      cssVar: --ds-tabs-tab-selected-typo-*,
      figmaVariable: 🧩 Component/Tabs/Tab/Selected/Typo/*,
      variableId:
        {
          fontFamily: 'VariableID:13:2967',
          fontSize: 'VariableID:13:2968',
          fontWeight: 'VariableID:13:2969',
          lineHeight: 'VariableID:13:2970',
          letterSpacing: 'VariableID:13:2971',
          textDecoration: 'VariableID:13:2972',
          textTransform: 'VariableID:13:2973',
        },
      libraryKey:
        {
          fontFamily: 6320ddddca88c61e46ae6c0b8020f4fb16cd5fae,
          fontSize: 7c03436a8c26f678c738ad7ed00f15f2b13884e9,
          fontWeight: f91121e4bc192e130e43b6823d560adb3399639e,
          lineHeight: 1350f7f8239c2d9848a1b900015e3713a7ba5f34,
          letterSpacing: 23a650597080bbff195d0eae33fa03b63ad92110,
          textDecoration: 00a27173b93842a67396a2f826f2753e55336b73,
          textTransform: 736fbdd9da48f303333fc6c3fd25b8b8eb819331,
        },
      resolved: true,
      binds: 'Tab `label`, selected=true: fontFamily, fontSize, fontWeight (as fontStyle) bound; letterSpacing bound to the Alias FLOAT below; lineHeight, textDecoration, textTransform literal (STRING variables cannot be bound)',
    }
  - {
      cssVar: --ds-tabs-tab-inverted-selected-typo-*,
      figmaVariable: 🧩 Component/Tabs/Tab/Inverted/Selected/Typo/*,
      variableId:
        {
          fontFamily: 'VariableID:13:2988',
          fontSize: 'VariableID:13:2989',
          fontWeight: 'VariableID:13:2990',
          lineHeight: 'VariableID:13:2991',
          letterSpacing: 'VariableID:13:2992',
          textDecoration: 'VariableID:13:2993',
          textTransform: 'VariableID:13:2994',
        },
      libraryKey:
        {
          fontFamily: 624edef52430f93812ceaf48dddd2d739108a179,
          fontSize: 53b26d6fc7062eb5c7a5c1324f88d639d0e2eba4,
          fontWeight: 477a0c7f8fd46c62a17d174392ed80b47c7db1d5,
          lineHeight: fce73d6727b8536269032cf55b0bebb87c14021a,
          letterSpacing: 049d43689a6ec1c5b61db8b63ae21c36f516e484,
          textDecoration: 81e8e225c898ea693a12f62310e07281384b3dca,
          textTransform: e1c705a5ba691fb0d8a4fff0ebb8848ee92c86e4,
        },
      resolved: true,
      binds: 'TabInverted `label`, selected=true: fontFamily, fontSize, fontWeight (as fontStyle) bound; letterSpacing bound to the Alias FLOAT below; lineHeight, textDecoration, textTransform literal (STRING variables cannot be bound)',
    }
  - {
      cssVar: --ds-tabs-tab-inverted-unselected-typo-*,
      figmaVariable: 🧩 Component/Tabs/Tab/Inverted/Unselected/Typo/*,
      variableId:
        {
          fontFamily: 'VariableID:13:2998',
          fontSize: 'VariableID:13:2999',
          fontWeight: 'VariableID:13:3000',
          lineHeight: 'VariableID:13:3001',
          letterSpacing: 'VariableID:13:3002',
          textDecoration: 'VariableID:13:3003',
          textTransform: 'VariableID:13:3004',
        },
      libraryKey:
        {
          fontFamily: fa4c820dac8c79e3039f2f0ac227d28c08d60be0,
          fontSize: 62e8402ce2110e116639ce6dec6b868028d5a457,
          fontWeight: 39aaea63a2afb75ba8bfd1d6448f22f1da8d4862,
          lineHeight: cda7fa19314cc7304818a28c48b495cecbd4fc2f,
          letterSpacing: 7578f3380189716954e93c77cb8985a54f5ac2f7,
          textDecoration: b697341e839f29936e8335d2a972150af5810207,
          textTransform: 4a8fdabf0f85b497d8e90e0112b4c606f7606152,
        },
      resolved: true,
      binds: 'TabInverted `label`, selected=false: fontFamily, fontSize, fontWeight (as fontStyle) bound; letterSpacing bound to the Alias FLOAT below; lineHeight, textDecoration, textTransform literal (STRING variables cannot be bound)',
    }
  - {
      cssVar: --ds-alias-text-letter-spacing-text,
      figmaVariable: 🔗 Alias/🔤 Text/LetterSpacing/Text,
      variableId: 'VariableID:13:280',
      libraryKey: 71fe2529e3c342556d8860b5a91d676a31ab4ecb,
      resolved: true,
      binds: Tab `label` letterSpacing (every typography token of the family references this one),
    }

completeness: # every node the default build needs, each attribute → its token
  - {
      node: 'tablist',
      'item spacing': Tabs/Gap,
      'padding bottom': Tabs/Border/Width,
      'bottom stroke weight': Tabs/Border/Width,
      'bottom stroke color': Tabs/Border/Default/BorderColor,
    }
  - {
      node: 'tab (Tab, selected=false / true)',
      'padding X': Tab/PaddingX,
      'padding Y': Tab/PaddingY,
      'min height': Tab/MinHeight,
      'item spacing': Tab/Gap,
    }
  - {
      node: 'label',
      fill: 'Tab/Unselected|Selected/Color/Text/Base',
      font: 'Tab/Unselected|Selected/Typo/*',
      'letter spacing': 'Alias/Text/LetterSpacing/Text',
    }
  - {
      node: 'underline',
      fill: 'Indicator/Default/Unselected|Selected/Base/BorderColor',
      height: 'Indicator/Default/Unselected|Selected/Base/BorderWidth',
      radius: Indicator/Radius,
    }
  - { node: 'tab panel (TabPanel)', 'padding X': TabPanel/PaddingX, 'padding Y': TabPanel/PaddingY }
  - {
      node: 'tablist-outer, scroll-button, scroll-fade (horizontal variants, show scroll buttons)',
      'outer item spacing': Tabs/Scroll/Btn/Margin,
      'button width': Tabs/Scroll/Btn/Size,
      'button radius': Tabs/Scroll/Btn/Radius,
      'prev button opacity': Tabs/Scroll/Btn/Opacity/Inactive,
      'caret fill': 'Tabs/Scroll/Btn/Color/Base/Text (inverted: Scroll/Btn/Inverted/Color/Base/Text)',
      'fade width': Tabs/Scroll/Btn/Size,
      'fade gradient': 'Tabs/Scroll/Fade/Background (inverted: Scroll/Fade/Inverted/Background)',
    }

measurements: # measured 14.12.2026 on the dev server (localhost:4000, tabs.visual.html `basic` and `vertical`, Chrome 1200 and 375 wide). Every px matches its token.
  options: [] # no size axis
  drawnState: default
  drawnColor: default # the grey track and the navy selected underline both show; no ask
  behavior:
    Tabs: { width: fill, overflow: scroll } # wrapper 600 → 553.6 (block), 0 → 0, 160 → 113.6 (min-content of the tabs); overflow scrolls horizontally (carousel buttons appear)
    Tab: { width: hug }
  rows:
    - {
        property: Gap (between tabs),
        set: Tabs,
        kind: spacing,
        group: inner spacing,
        show: drawn,
        instance: main,
        source: 'tabs.host.scss:303',
        values: { default: { px: 2, token: 🧩 Component/Tabs/Gap } },
      }
    - {
        property: Border width (track),
        set: Tabs,
        kind: shape,
        group: fixed,
        show: drawn,
        instance: main,
        source: 'tabs.host.scss:325',
        values: { default: { px: 2, token: 🧩 Component/Tabs/Border/Width } },
      }
    - {
        property: Padding X,
        set: Tab,
        kind: spacing,
        group: inner spacing,
        show: drawn,
        instance: main,
        source: 'tab.host.scss:21',
        values: { default: { px: 16, token: 🧩 Component/Tabs/Tab/PaddingX } },
      }
    - {
        property: Padding Y,
        set: Tab,
        kind: spacing,
        group: inner spacing,
        show: drawn,
        instance: main,
        source: 'tab.host.scss:21',
        values: { default: { px: 4, token: 🧩 Component/Tabs/Tab/PaddingY } },
      }
    - {
        property: Min height,
        set: Tab,
        kind: size,
        group: limit,
        show: drawn,
        instance: main,
        source: 'tab.host.scss:19',
        values: { default: { px: 40, token: 🧩 Component/Tabs/Tab/MinHeight } },
      } # binds: padding 4 + 4 + line 24 = 32 < 40
    - {
        property: Text (label),
        set: Tab,
        kind: type,
        group: typography,
        show: drawn,
        instance: main,
        source: 'tab.host.scss:29',
        values:
          {
            default:
              {
                px: 16,
                token: 🧩 Component/Tabs/Tab/Unselected/Typo/FontSize,
                weight: 700,
                lineHeight: 1.5,
                family: Baloise Create Headline,
              },
          },
      }
    - {
        property: Padding Y,
        set: TabPanel,
        kind: spacing,
        group: inner spacing,
        show: drawn,
        instance: main,
        source: 'tab-panel.host.scss:12',
        values: { default: { px: 16, token: 🧩 Component/TabPanel/PaddingY } },
      }
    - {
        property: Padding X,
        set: TabPanel,
        kind: spacing,
        group: inner spacing,
        show: skip,
        reason: 'zero (0px); nothing to draw',
        source: 'tab-panel.host.scss:12',
        values: { default: { px: 0, token: 🧩 Component/TabPanel/PaddingX } },
      }
    - {
        property: Gap (label to badge),
        set: Tab,
        kind: spacing,
        group: inner spacing,
        show: skip,
        reason: 'no badge or icon in the default instance, nothing to measure',
        source: 'tab.host.scss:22',
        values: { default: { px: 8, token: 🧩 Component/Tabs/Tab/Gap } },
      }
    - {
        property: Underline height,
        set: Tab,
        kind: shape,
        group: fixed,
        show: skip,
        reason: 'same 2px token family as the track; the underline sits on the track, so a second marker would overlap the border-width one',
        source: 'tab.host.scss:41',
        values: { default: { px: 2, token: 🧩 Component/Tabs/Indicator/Default/Selected/Base/BorderWidth } },
      }
    - {
        property: Radius (indicator),
        set: Tab,
        kind: shape,
        group: fixed,
        show: skip,
        reason: 'pill (9999px), the shape says it all',
        source: 'tab.host.scss:40',
        values: { default: { px: 9999, token: 🧩 Component/Tabs/Indicator/Radius } },
      }
    - {
        property: Radius (focus ring),
        set: Tab,
        kind: shape,
        group: fixed,
        show: skip,
        reason: 'focus ring only, focus is never built',
        source: 'tab.host.scss:67',
        values: { default: { px: 4, token: 🧩 Component/Tabs/Tab/Radius } },
      }
    - {
        property: Size (scroll button),
        set: Tabs,
        kind: size,
        group: fixed,
        show: skip,
        reason: 'conditional part: only on horizontal overflow, not in the default instance (drawn in the sets behind show scroll buttons since 14.12.2026, off by default; triage kept)',
        source: 'tabs.host.scss:225',
        values: { default: { px: 40, token: 🧩 Component/Tabs/Scroll/Btn/Size } },
      }
    - {
        property: Margin (scroll button),
        set: Tabs,
        kind: spacing,
        group: inner spacing,
        show: skip,
        reason: 'conditional part, see Size (scroll button)',
        source: 'tabs.host.scss:239',
        values: { default: { px: 4, token: 🧩 Component/Tabs/Scroll/Btn/Margin } },
      }
    - {
        property: Radius (scroll button),
        set: Tabs,
        kind: shape,
        group: fixed,
        show: skip,
        reason: 'conditional part, see Size (scroll button)',
        source: 'tabs.host.scss:217',
        values: { default: { px: 4, token: 🧩 Component/Tabs/Scroll/Btn/Radius } },
      }
    - {
        property: Vertical gap (tablist to panel),
        set: Tabs,
        kind: spacing,
        group: context-dependent,
        show: table,
        reason: 'only on vertical=true, not in the default set (gate Q9). Figma binds the token Tabs/Vertical/Gap = 24px (intended value); the code render shows 16px at every width because of a token-build defect (GapMobile overrides Gap), tracked for a separate fix. Not drawn',
        source: 'tabs.host.scss:408',
        values: { default: { px: 24, token: 🧩 Component/Tabs/Vertical/Gap } },
      }
    - {
        property: Vertical gap,
        mobile (tablist to panel),
        set: Tabs,
        kind: spacing,
        group: context-dependent,
        show: table,
        reason: 'gate Q9: its own row, no responsive cell. Not drawn (vertical only)',
        source: 'tabs.host.scss:408',
        values: { default: { px: 16, token: 🧩 Component/Tabs/Vertical/GapMobile } },
      }
    - {
        property: Margin,
        set: Tab,
        kind: spacing,
        group: outer margin,
        show: skip,
        reason: 'none set on the host, nothing to report',
        source: 'tab.host.scss',
        values: { default: { px: 0 } },
      }
    - {
        property: Height,
        set: Tab,
        kind: size,
        group: derived,
        show: skip,
        reason: 'min height already covers it (40px)',
        source: 'measured',
        values: { default: { px: 40 } },
      }
  hitArea: 'the tab is the whole host: 73 × 40 px at the default width, never below 24 × 24 — no row'
  ask: [] # none unresolved; see ## Open questions for the defaults taken
```

## Open questions

The default taken is in brackets; each is for a later gate.

- **Selected underline lives in `Tab`, not in `Tabs`.** In code the selected line is the `indicator` part of
  `ds-tabs` (an absolutely positioned element JS slides under the selected tab); `ds-tab` only draws the unselected
  hover underline. A Figma overlay in `Tabs` would need a hardcoded width and x for the first tab. [Default: the
  `underline` layer inside `Tab` shows the selected indicator colour for `selected=true`, the unselected one for
  `selected=false`; `Tabs` colour variants re-bind it on their `Tab` instances. The anatomy diagram still labels the
  line with the `indicator` part.]
- **`Tab` needs a `selected=true` variant for the `Tabs` default.** The plan's default fill is "first tab
  `selected=true`" but the `Tab` code default is `selected=false`. [Default: the `review` frame also holds
  `Tab · selected=true` (all other axes at default) next to the default variant, so the `Tabs` default instance
  can show the first tab selected. Both fold into the full set at the fan-out.]
- **Scroll buttons (resolved 14.12.2026, gate decision).** Drawn behind the BOOLEAN `show scroll buttons` (default
  false) in the horizontal variants of all four sets; not in the default look. Open: the property was created after
  `tabs` / `tab panels`, so the panel lists it last while the target `propertyOrder` has it first (the API cannot
  reorder; the human drags it). The hover and active scroll-button colour tokens stay recorded, not bound (states not
  drawn). The fade's transparent end stop is an unbound alpha-0 literal.
- **Badge ring tokens stay unbound.** `--ds-tabs-tab-badge-dot-ring-color` and `--ds-tabs-tab-badge-dot-ring-size`
  have no Figma variable yet (gate decision, option A: pushed by the CI sync after merge). The badge slot is empty by
  default, so no default fill binds them. [Default: the inverted dot-badge ring override stays unbound and is noted
  here as an open item.] `--ds-tabs-tab-badge-color-background-mix` is a STRING token and is not bindable (gate Q8: a
  note on the badge override).
- **Typography is Heading Bold for both `selected` states.** `Unselected/Typo` and `Selected/Typo` resolve to the same
  family, size, weight and line height (`Baloise Create Headline` 700, 16px, 150%); only the colour differs. [Default:
  both are built from their own typography token so a later token change flows through.]
