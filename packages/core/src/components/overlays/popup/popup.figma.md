# popup → Figma mapping

> **Status: default variant approved (human, 15.12.2026): node `8933:628`, now `arrow=none, closable=false` after the rework (the panel is unchanged, its arrow layer is gone); every binding live.**
> Foundation is published with `Popup/Closable/PaddingEnd/Device` and `Popup/Offset`. Figma build done 16.12.2026 (set `9022:666`), reworked to 10 variants 16.12.2026 (see `build:`). Next: figma review.
> Figma review (isolated, first run) 16.12.2026: see `popup.figma-validation.md`. 1 repair (Variations slot clipping), 1 check blocked (property panel order, human).
> Figma docs (isolated) 16.12.2026: Copy me, Anatomy `8932:230`, Measurements `8932:231` built; review-status stays `review`. Next: the gate approve the Figma sections.
> **Rework approved (human, 16.12.2026), built 16.12.2026 (isolated figma run):** one `arrow` axis replaces `placement` + `show arrow` (10 variants, all different), and a trigger button in Variations and Measurements only. Set, Variations, Copy me, Anatomy, Measurements and the Behavior card are on the new axis. Figma review re-run done 16.12.2026 (`popup.figma-validation.md`): no fail, property panel order confirmed in the editor 17.12.2026. Waits for: the gate approve the Figma sections. See Notes → Arrow axis.
> Plan: `docs/plans/components/ds-popup-figma-plan.md`. Gate decisions: `docs/plans/components/ds-popup-brief.md`.

```yaml
sets:
  - name: Popup
    figmaComponentKey: e6bbc82af80bbfde650b8305e35b49e6947c2e69
    figmaMasterNodeId: '9022:666'
    defaultVariantNodeId: '8933:628'
figmaPage: Core / Overlays
figmaDocFrameNodeId: '8932:224' # "Popup Documentation", appended last to Documentation Frames 6350:1382
header:
  lead: 'Popup displays anchored overlay content positioned relative to a trigger element. Serves as a primitive for dropdowns, hints, menus, datepickers, and autocompletes.' # popup.tsx JSDoc lead
  links:
    storybook: https://helvetia-design.vercel.app/?path=/docs/components-overlays-popup-popup--popup # POPUP_DOC_CONFIG.tabs[0].storyId
    toky: https://helvetia-toky.vercel.app?filter=popup
    github: https://github.com/helvetia-design/system/tree/main/packages/core/src/components/overlays/popup
checkpoints:
  mapping: approved # human, 15.12.2026 — measurements triage as proposed, drawn on `arrow=placement bottom, closable=true`, Desktop
  defaultVariant: approved # human, 15.12.2026 — node 8933:628, incl. the arrow and its faint extra shadow
  build: 'reworked 16.12.2026 (figma build, isolated run, in place): set Popup 9022:666 (key unchanged), 10 variants in a 5 x 2 grid (288 x 152 cells, set 1440 x 304), axes `arrow` (none · placement bottom · placement top · placement right · placement left) x `closable`; `show arrow` and `placement` removed, `content` is a native slot on all 10; `arrow` layer on the 8 placement variants, always visible, on the edge opposite the placement; `none` has no arrow layer; close-inset + close on the 5 closable variants. Option order kept by renaming the old values in place (bottom > none, top > placement bottom, right > placement top, left > placement right) and adding the 2 `placement left` variants (9032:537, 9032:541). Waits for: figma review (re-run), then the playbook gate approve the Figma sections.'
copyMe: 'checked 16.12.2026 (figma build rework): still an instance of the default variant `8933:628` (now `arrow=none, closable=false`) in the Copy me Preview slot (`I8932:228;2192:5887;2192:7499;9026:636`), nothing overridden, no arrow, no trigger. Waits for: the playbook gate approve the Figma sections.'
anatomyDoc: 'reworked 16.12.2026 (figma docs, isolated run): section `8932:230`, diagram instance `9027:642` re-pointed to `arrow=placement bottom, closable=true` (the only variant showing arrow and close; arrow on the top edge, markers A panel / B arrow / C close unchanged and still on their parts), D backdrop legend only, no trigger. Waits for: the playbook gate approve the Figma sections.'
measurementsDoc: 'reworked 16.12.2026 (figma docs, isolated run): section `8932:231`. Drawing (Desktop mode on the instances) on `arrow=placement bottom, closable=true`, title `Drawing — arrow · placement bottom, closable · Desktop`; second smaller example below it (`popup-with-trigger` `9033:568`: Button `trigger` `9033:590` above Popup `9033:599`, gap bound to Popup/Offset, centered) with only marker 6 (`9033:608`, 8px, trigger edge to panel edge, not to the arrow tip) and caption `caption-with-trigger` `9033:610`; sizes table unchanged (7 rows); behavior card popup `9029:591` on `arrow=none, closable=true`, six lines, shadow visible. Waits for: the playbook gate approve the Figma sections.'
layoutFix: 'set grid 16.12.2026 (rework): cell 288 x 152 = largest variant in Desktop (256 x 120) + 16 on every side; panels centered on their Desktop height (open row y 28, closable row y 16 within the cell), so Desktop has 16 px above and below the closable panel and Mobile 16 above, 24 below; shadows (blur 10) and arrows (5.7 out) stay inside the cell. Checked in Mobile and Desktop.'
# review frames deleted at the fan-out (16.12.2026); unused Inverted template stack deleted, Primary stack kept as the set's stack

anatomy: # letters follow the drawing (left to right by dot position). Drawn on `arrow=placement bottom, closable=true`
  - letter: A
    part: panel
    description: 'The floating panel container.'
  - letter: B
    part: arrow
    description: 'The arrow indicator (when arrow is true).'
  - letter: C
    part: close
    description: 'The optional close button (visible when closable).'
  - letter: D
    part: backdrop
    description: 'The optional full-screen backdrop overlay.'
    marker: false # legend entry without a marker (gate Q2): the backdrop is a viewport layer, not part of the component

props: # property order in the panel: arrow, closable, content
  - name: placement
    type: enum
    options:
      [
        top,
        top-start,
        top-end,
        right,
        right-start,
        right-end,
        bottom,
        bottom-start,
        bottom-end,
        left,
        left-start,
        left-end,
      ]
    default: bottom
    figmaPropertyType: excluded # merged into the `arrow` axis (human, 16.12.2026): without the arrow the placements look identical, as on Tooltip
    note: 'side → `arrow=placement <side>`. -start / -end left out (gate Q1): they move the panel along the trigger, the look is the same'
  - name: arrow # code: `arrow` (boolean) + the side of `placement`
    type: boolean
    default: false
    figmaProperty: arrow
    figmaPropertyType: variant
    figmaOptions: [none, placement bottom, placement top, placement right, placement left] # none = arrow false (code default); `placement <side>` = arrow true + placement, code's naming: the arrow sits on the opposite edge
  - name: closable
    type: boolean
    default: false
    figmaProperty: closable
    figmaPropertyType: variant # also changes the end padding, which a Figma boolean can't
    figmaOptions: [false, true]
  - name: '[excluded]'
    figmaPropertyType: excluded
    props: [open, trigger, offset, panelRole, backdropDismiss, backdrop, group, label, trapFocus]
    note: 'open: Figma shows the open popup · offset: trigger distance, measurements row · backdrop: viewport layer, gate Q2 · label: aria-label only · the rest is wiring or behavior'

# No interaction states, no component-state props, no inverted set.

nested:
  - childTag: ds-close
    childMappingFile: ../../actions/close/close.figma.md
    figmaComponentKey: 3a6f692ed8c74f3916fda1b6fa72d2c357b274db # checked 15.12.2026: node 6387:1415, 12 variants, published and current
    props: { size: base, state: default, disabled: false } # ds-popup passes none
    exposed: false
    shownWhen: closable=true # not part of the default variant
    note: 'create instances from the local node 6387:1415 (same file), layer name `close`, inside the transparent absolute frame `close-inset`'

slots:
  - codeSlot: ''
    figmaSlot: content
    part: panel
    position: first
    content: open
    preferred: [Button] # add Input once it has a mapping file
    defaultFill: 'text node `text`: "Lorem ipsum dolor sit amet, consectetur adipisicing elit." in Paragraph typography (gate Q4); a Text instance later'
    shownWhen: always # no show boolean
    figmaPropertyKey: 'content#9022:1' # on the set, read 16.12.2026 (was 8933:1 on the single component)

variations:
  figmaSectionNodeId: '8932:229'
  trigger: 'each entry shows the popup next to a real Button instance (documentation only), gap bound to Popup/Offset (8), on the side the code puts it: placement bottom = trigger above the popup' # human, 16.12.2026
  sets:
    - set: Popup
      previewNodeId: 'I8932:229;2192:7515;2192:5066;8932:380'
      entries: # snapshots: test/popup-arrow.visual.html (PR 614); entries wrap: bottom and top share row 1 (2 x 256 fit the 656 slot), right and left (trigger 76 + 8 + 256 = 340) each get a row; each entry holds a `popup-with-trigger` auto-layout frame (gap bound to Popup/Offset, cross axis centered; frames `9032:1997` bottom, `9032:2027` top, `9032:2050` right, `9032:2073` left) with a Button instance `trigger` (secondary, sm, label `Trigger`; `9032:2019`, `9032:2045`, `9032:2065`, `9032:2091`) on the side the arrow points to; clipping off on entry/entries/variations-set AND on the Preview slot `I8932:229;2192:7515;2192:5066;8932:380;2192:7499` (it cut the left shadow and the `right` arrow; fixed in review 16.12.2026) so arrows and shadows show
        - {
            caption: 'arrow · placement bottom',
            props: { arrow: placement bottom },
            snapshot: popup-arrow-bottom,
            nodeId: '9022:695',
          }
        - {
            caption: 'arrow · placement top',
            props: { arrow: placement top },
            snapshot: popup-arrow-top,
            nodeId: '9022:700',
          }
        - {
            caption: 'arrow · placement right',
            props: { arrow: placement right },
            snapshot: popup-arrow-right,
            nodeId: '9022:708',
          }
        - {
            caption: 'arrow · placement left',
            props: { arrow: placement left },
            snapshot: popup-arrow-left,
            nodeId: '9022:716',
          }

propertyOrder:
  all: [content]

figmaCheck:
  conditionalLayers:
    - name: close-inset
      when: { closable: ['true'] }
    - name: arrow # no arrow layer at arrow=none
      when: { arrow: ['placement bottom', 'placement top', 'placement right', 'placement left'] }

device:
  responsiveBindings:
    - cssVar: [--ds-popup-padding] # Popup/Padding → 📱 Device/↔️ Space/MD/Device, checked in the library 15.12.2026
      routingVariable: 📱 Device/↔️ Space/MD/Device # reached through the alias; nodes bind Popup/Padding itself
      modes:
        mobile: 📱 Device/↔️ Space/MD/Mobile # 20
        tablet: 📱 Device/↔️ Space/MD/Tablet # 20
        desktop: 📱 Device/↔️ Space/MD/Desktop # 24
      exists: true
    - cssVar:
        [
          --ds-popup-closable-padding-end-mobile,
          --ds-popup-closable-padding-end-tablet,
          --ds-popup-closable-padding-end-desktop,
        ]
      routingVariable: 🧩 Component/Popup/Closable/PaddingEnd/Device
      modes:
        mobile: 🧩 Component/Popup/Closable/PaddingEnd/Mobile # 40
        tablet: 🧩 Component/Popup/Closable/PaddingEnd/Tablet # 40
        desktop: 🧩 Component/Popup/Closable/PaddingEnd/Desktop # 48
      exists: true # synced and published 16.12.2026

tokens: # variableId = Base.tokens.json (css-token-lookup.mjs), libraryKey = DS - Foundation `Design Tokens`; looked up 15.12.2026
  - {
      cssVar: --ds-popup-color-background,
      figmaVariable: 🧩 Component/Popup/Color/Background,
      variableId: 'VariableID:13:3267',
      libraryKey: f57134cc9d9e0808825a74e6c31eac48dee315cb,
      binds: 'panel fill, arrow fill',
      resolved: true,
    }
  - {
      cssVar: --ds-popup-radius,
      figmaVariable: 🧩 Component/Popup/Radius,
      variableId: 'VariableID:13:3256',
      libraryKey: 44fd608eec063c50c3e9f5269f378cb0ffdfb100,
      binds: 'panel corner radius (4)',
      resolved: true,
    }
  - {
      cssVar: --ds-popup-shadow,
      figmaVariable: 🧩 Component/Popup/Shadow/OffsetX,
      variableId: 'VariableID:13:3257',
      libraryKey: f74cafc232197ad268dac9bab989259ff07c1d52,
      binds: 'panel drop shadow x (0)',
      resolved: true,
    }
  - {
      cssVar: --ds-popup-shadow,
      figmaVariable: 🧩 Component/Popup/Shadow/OffsetY,
      variableId: 'VariableID:13:3258',
      libraryKey: 5187e999543ac455af308a6416cb0d0375c664ce,
      binds: 'panel drop shadow y (0)',
      resolved: true,
    }
  - {
      cssVar: --ds-popup-shadow,
      figmaVariable: 🧩 Component/Popup/Shadow/Blur,
      variableId: 'VariableID:13:3259',
      libraryKey: 8eee4e2d5225359b9f7c68622d6be6be990245ab,
      binds: 'panel drop shadow blur (10)',
      resolved: true,
    }
  - {
      cssVar: --ds-popup-shadow,
      figmaVariable: 🧩 Component/Popup/Shadow/Spread,
      variableId: 'VariableID:13:3260',
      libraryKey: 88ed67add2d474be8ccc4494e0a3a2d147c8db19,
      binds: 'panel drop shadow spread (0)',
      resolved: true,
    }
  - {
      cssVar: --ds-popup-shadow,
      figmaVariable: 🧩 Component/Popup/Shadow/Color,
      variableId: 'VariableID:13:3261',
      libraryKey: 91bb639231869aa1f672fb3e63fbd6ffa80f7344,
      binds: 'panel drop shadow color (navy 15 %)',
      resolved: true,
    }
  - {
      cssVar: --ds-popup-padding,
      figmaVariable: 🧩 Component/Popup/Padding,
      variableId: 'VariableID:13:3264',
      libraryKey: 8c849db87e656fafb69fdd8333891d8424321de1,
      binds: 'panel padding, all sides; not right when closable=true',
      resolved: true,
    }
  - {
      cssVar: --ds-popup-min-width,
      figmaVariable: 🧩 Component/Popup/MinWidth,
      variableId: 'VariableID:13:3262',
      libraryKey: bcd7cce7c5ff6231d01ccd27346b3bbe9c4897fe,
      binds: 'panel min width and default width (256), gate Q7',
      resolved: true,
    }
  - {
      cssVar: --ds-popup-arrow-size,
      figmaVariable: 🧩 Component/Popup/Arrow/Size,
      variableId: 'VariableID:13:3268',
      libraryKey: a4a8f2b63b0384428b705057a5246a88a2e104f9,
      binds: 'arrow width / height (8)',
      resolved: true,
    }
  - {
      cssVar: --ds-popup-close-inset,
      figmaVariable: 🧩 Component/Popup/Close/Inset,
      variableId: 'VariableID:13:3269',
      libraryKey: 3aa9cc49fe3e9bd3699f045cfa049abe20b47a52,
      binds: 'close-inset padding top / right (8), closable=true only',
      resolved: true,
    }
  - {
      cssVar: --ds-popup-closable-padding-end,
      figmaVariable: 🧩 Component/Popup/Closable/PaddingEnd/Device,
      variableId: 'VariableID:737:1382',
      libraryKey: aa43293626357076c2529d3f3bee1728d6f80a49,
      binds: 'panel padding right, closable=true only (M 40 · T 40 · D 48)',
      resolved: true,
    }
  - {
      cssVar: --ds-popup-offset,
      figmaVariable: 🧩 Component/Popup/Offset,
      variableId: 'VariableID:737:1381',
      libraryKey: 445313491cf6c9b9185680d2ec90bf13e2338af8,
      bind: false,
      resolved: true,
      note: 'bound to no node of the component; only the gap of the documentation frames `popup-with-trigger` (Variations, Measurements) binds it, and the Offset row names it',
    }
  - {
      cssVar: --ds-popup-z-index,
      figmaVariable: 🧩 Component/Popup/ZIndex,
      variableId: 'VariableID:13:3263',
      libraryKey: 9cf13784624fe9dd353c221c2bc7b11ec964b1e3,
      bind: false,
      resolved: true,
    } # no Figma equivalent
  - {
      cssVar: --ds-popup-backdrop-color-background,
      figmaVariable: 🧩 Component/Popup/Backdrop/Color/Background,
      variableId: 'VariableID:13:3266',
      libraryKey: c2c1fa538bdf1fcdd075ac2b1c9e2b52d2d921a5,
      bind: false,
      resolved: true,
    } # backdrop not built (gate Q2)
  - {
      cssVar: --ds-popup-backdrop-opacity,
      figmaVariable: 🧩 Component/Popup/Backdrop/Opacity,
      variableId: 'VariableID:13:3265',
      libraryKey: 043367aed9703b19f195b1ffc8159d07f5876657,
      bind: false,
      resolved: true,
    } # backdrop not built (gate Q2)
  # Slot placeholder text: inherited context, the popup sets no typography (gate Q4)
  - {
      cssVar: --ds-text-typo-paragraph,
      figmaVariable: 🧩 Component/Text/Typo/Paragraph/FontFamily,
      variableId: 'VariableID:13:3356',
      libraryKey: ba88122c1af86af1b39e9b0bf7e143a690f97f78,
      binds: 'text font family',
      resolved: true,
    }
  - {
      cssVar: --ds-text-typo-paragraph,
      figmaVariable: 🧩 Component/Text/Typo/Paragraph/FontSize,
      variableId: 'VariableID:13:3357',
      libraryKey: d223147adff3e1fb37e968fab88cac259c7fba63,
      binds: 'text font size (16)',
      resolved: true,
    }
  - {
      cssVar: --ds-text-typo-paragraph,
      figmaVariable: 🧩 Component/Text/Typo/Paragraph/FontWeight,
      variableId: 'VariableID:13:3358',
      libraryKey: 1627fec33fb881b3a72809d4b65d42177e1ce4e8,
      binds: 'text font style (Regular)',
      resolved: true,
    }
  - {
      cssVar: --ds-text-typo-paragraph,
      figmaVariable: '🧩 Component/Text/Typo/Paragraph/{LineHeight,TextDecoration,TextTransform}',
      variableId: ['VariableID:13:3359', 'VariableID:13:3361', 'VariableID:13:3362'],
      libraryKey:
        [
          b8c603902d100dc70c59d0cecf805c6828ef097b,
          b487a1d99b60a6a317cc5072fb7dcd8de096e961,
          44888ff8b545ef606b039a1ddf420d7ac7153372,
        ],
      bind: false,
      resolved: true,
    } # STRING variables, not bindable: literals 150 % / NONE / ORIGINAL
  - {
      cssVar: --ds-alias-text-letter-spacing-text,
      figmaVariable: 🔗 Alias/🔤 Text/LetterSpacing/Text,
      variableId: 'VariableID:13:280',
      libraryKey: 71fe2529e3c342556d8860b5a91d676a31ab4ecb,
      binds: 'text letter spacing (0)',
      resolved: true,
    }
  - {
      cssVar: --ds-alias-text-color-primary,
      figmaVariable: 🔗 Alias/🔤 Text/Color/Primary,
      variableId: 'VariableID:13:256',
      libraryKey: f1caa13dfa2652ab89e6df7b4bca547a76aca452,
      binds: 'text fill',
      resolved: true,
    }

hardcoded: # no variable can be bound
  - 'arrow rotation 45°: literal in popup.host.scss:127 too'
  - 'arrow position: center on the panel edge, (size / -2) in code; Figma cannot bind x / y. Re-place it if Arrow/Size changes'
  - 'text line height 150 %, decoration none, case original: STRING variables'

measurements: # triage approved by the human 15.12.2026. Measured on the dev server 15.12.2026 at 375 / 800 / 1280
  drawnOption: base
  drawnVariant: { arrow: placement bottom, closable: true } # the default variant can't show 4 of the rows
  drawnVariantReason: 'arrow, close inset and end padding only exist on this variant; Desktop mode'
  anatomyVariant: { arrow: placement bottom, closable: true } # also the Anatomy diagram
  options: [] # no table axis; one column `Popup`, responsive rows as one `M · T · D` cell (gate Q5)
  behavior:
    width: hug # 256 for short text, 463 for the placeholder sentence at 1280
    overflow: wrap # only at the viewport edge: long text fills 1280 of 1280 (max-width: none)
    label: 'Hug ↔ · Wraps'
  rows:
    - property: Min width
      kind: size
      group: limit
      show: drawn
      instance: main
      source: popup.host.scss:75
      reason: 'binds: short content renders at 256; includes the padding (border-box)'
      values: { base: { px: 256, token: 🧩 Component/Popup/MinWidth } }
    - property: Arrow size
      kind: size
      group: fixed
      show: drawn
      instance: main
      source: popup.host.scss:123
      values: { base: { px: 8, token: 🧩 Component/Popup/Arrow/Size } } # 11.31 wide when rotated
    - property: Padding (top, bottom, left)
      kind: spacing
      group: context-dependent
      show: drawn
      instance: main
      source: popup.host.scss:74
      values: { base: { px: { mobile: 20, tablet: 20, desktop: 24 }, token: 🧩 Component/Popup/Padding } }
    - property: Padding right (closable)
      kind: spacing
      group: context-dependent
      show: drawn
      instance: main
      source: popup.host.scss:116
      reason: 'without closable the right side uses Padding'
      values:
        { base: { px: { mobile: 40, tablet: 40, desktop: 48 }, token: 🧩 Component/Popup/Closable/PaddingEnd/Device } }
    - property: Close inset
      kind: spacing
      group: inner spacing
      show: drawn
      instance: main
      source: popup.host.scss:111
      values: { base: { px: 8, token: 🧩 Component/Popup/Close/Inset } }
    - property: Offset
      kind: spacing
      group: outer margin
      show: drawn # human, 16.12.2026 (was table only)
      instance: with-trigger # second drawn instance next to a Button (`popup-with-trigger` 9033:567, marker 9033:600); the main instance stays free of the trigger
      source: popup.tsx resolveTokenOffset
      reason: 'trigger edge to panel edge; the trigger is not part of the component'
      values: { base: { px: 8, token: 🧩 Component/Popup/Offset } }
    - property: Radius
      kind: shape
      group: fixed
      show: drawn
      instance: main
      source: popup.host.scss:72
      values: { base: { px: 4, token: 🧩 Component/Popup/Radius } }
    - property: Close size
      kind: size
      group: fixed
      show: skip
      reason: 'documented on Close'
      values: { base: { px: 24, token: 🧩 Component/Close/Size/Base } }
    - property: Height
      kind: size
      group: derived
      show: skip
      reason: 'padding + content'
      values: { base: { px: { mobile: 88, tablet: 88, desktop: 96 } } }
    - property: Text
      kind: type
      group: typography
      show: skip
      reason: 'slot content; the popup sets no typography'
      values: { base: { px: 16, weight: 400, lineHeight: 1.5, family: BaloiseCreateText } }
    - property: Shadow
      kind: shape
      group: fixed
      show: skip
      reason: 'not a measurement kind; Dev Mode shows the bound variables (precedent: Tooltip)'
      values: { base: { token: 🧩 Component/Popup/Shadow } }
```

## Notes

- **Arrow axis (human, 16.12.2026):** code has `arrow` (boolean) and `placement`; Figma has one `arrow` axis, because `placement`
  alone changes nothing you can see. `arrow=placement bottom` = `arrow` + `placement="bottom"`, arrow on the top edge.
  `arrow=none` = no arrow, any placement. The trigger is never part of the component, only of the documentation.

- **Measurements drawing (figma docs 16.12.2026):** Desktop mode set on the drawing instance only. Rows 1-5 and 7 are drawn on the main instance; row 6 (Offset) is drawn on the second example below it (Button `trigger` above the popup, centered so the arrow points at it; the marker sits left of the panel, its ticks level with the trigger's bottom edge and the panel's top edge; the arrow tip is not measured). Top and bottom padding lines (3) sit on the left, not the right: the right side holds the close inset line (5) and the two pills would collide. Radius (7) is on the bottom-right corner (top-left pill touched the padding pill). The close inset tints sit inside the right padding area; the padding tints are carved around them so nothing overlaps.
- **Arrow size (2):** the line is drawn along the rotated arrow's bounds (11.31 wide) but reads `8px`, the variable value; the 8 is the side of the rotated square.
- **Behavior card:** the popup (`arrow=none, closable=true`) is shown at its fixed Figma width 256 with the placeholder sentence twice (6 lines), which wraps; clipping is off on the wrappers around it so the shadow and arrow show (gate Q7). Code hugs up to the viewport edge; the label `Hug ↔ · Wraps` is the mapping text.

- **Width deviation (gate Q7):** code hugs its content from 256 up. The Figma default is a fixed 256
  (width and min width bound to `Popup/MinWidth`) and the text wraps. Designers resize the instance;
  the arrow stays centered.
- **Arrow shadow (kept, human 15.12.2026):** in code only the panel casts a shadow. Figma adds the arrow to the panel's
  shadow, because the panel doesn't clip its content. The difference is up to 5 of 255 levels around
  the tip. A fix needs the fill and shadow on a separate layer behind the content.
- **Arrow position:** code moves the arrow along the edge to follow the trigger, Figma keeps it centered.
- **Layer order:** DOM order is arrow, close, slot. In Figma `content` comes first, because the
  positioned arrow and close button paint above the slot in the browser.
- **`showShadowBehindNode = true`**, same as Tooltip.
- **Modes:** the page shows Mobile (padding 20, height 88). Checked on an instance: Tablet 20 / 88,
  Desktop 24 / 96, same as the browser.
- **Finding (code follow-up):** no max width. Long text fills the whole viewport, edge to edge
  (1280 of 1280, 375 of 375).
- **Finding (tests):** the dev server renders 24 / 48 padding at 1280. The plan read about 20 / 40 off
  the committed desktop snapshots (F6); those baselines were not checked again here.
