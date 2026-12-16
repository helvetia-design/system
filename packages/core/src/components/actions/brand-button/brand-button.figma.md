# brand-button → Figma mapping

> **Status:** built, confirmed by dev (07.12.2026); awaiting UX designer sign-off; Measurements drawn and reviewed (see Notes → Open items). Code: `brand-button.tsx`, `brand-button.style.scss`, `brand-button.host.scss` (forwards the
> `.ds-button` stylesheet). Token check: `docs/plans/components/brand-button.token-check.md`. Validation:
> `brand-button.figma-validation.md`.
>
> - Build checkpoint (update, layout C) — 16.12.2026: `label` of all 40 variants of `6645:2413` set to FILL horizontal / `textAutoResize` HEIGHT / centred, roots stay HUG, bindings unchanged; long-label line appended to the set description; Playground examples `7052:2643` / `7052:2644` label overrides reset, instance width 204 only. Waits for `ds-figma-review` and the gate.

```yaml
figmaFileKey: NzMFv5HwO14Mmro8bWyvlO
sets:
  - name: BrandButton
    figmaComponentKey: 8193ba2946cb1231efa102d0ce659a0c35b5c0e7
    figmaMasterNodeId: '6645:2413'
figmaPage: Core / Actions
figmaDocFrameNodeId: '7783:2918' # "Brand Button Documentation"
figmaDocSections:
  setStack: '6646:1621' # BrandButton stack inside Sets 7783:2928; size lane 6646:1625
  sets: '7783:2928'
  copyMe: '7783:2922' # instance 7813:2619 (I7783:2922;2192:5887;2192:7499;7813:2619), verified 08.12.2026
  anatomy: '7783:2924' # diagram instances 7817:2363 (default), 7817:2370 (loading)
  measurements: '7783:2925'
owner: null # family of one

anatomy: # every @part matches a part="…" in render(); descriptions = Figma legend text (Storybook ComponentParts)
  - letter: A
    part: native
    presence: always
    description: 'The native button or link element; stacks the brand icon above the label. Always present.' # brand-button.tsx:415
  - letter: B
    part: icon
    presence: always (hidden while loading)
    description: 'The brand icon above the label. Always present; hidden while loading.' # brand-button.tsx:442 (ds-brand-icon)
  - letter: C
    part: label
    presence: always
    description: 'The text label wrapper. Always present.' # brand-button.tsx:449
  - letter: D
    part: spinner
    presence: conditional (loading)
    description: 'The loading spinner, shown in place of the brand icon. Only while loading.' # brand-button.tsx:438

props:
  - name: size
    type: enum
    options: [lg] # BRAND_BUTTON_SIZES (brand-button.interfaces.ts:2)
    default: '(unset → base)'
    figmaProperty: size
    figmaPropertyType: variant
    figmaOptions: [base, lg] # base = unset; drives ds-brand-icon size (brand-button.tsx:446) and .has-icon-lg spinner size (:420)
    note: 'Label typography, gap and radius are Button Base for both sizes — the tile has no Button size class.'
    figmaDescription: "size: Brand icon size (base 80 / lg 176).\nChange the icon: select the brand-icon layer → icon.\nLong labels: set the width on the instance — the label wraps. The width is kept per size: check it after switching size." # set description of 6645:2413; icon line 08.12.2026 (comments #6 + #7), long-label line 16.12.2026 (topic 6, layout C); Plugin API allows per-property descriptions only on SLOT properties
  - name: color
    type: enum
    options: [purple, red, yellow, green] # BRAND_BUTTON_COLORS (brand-button.interfaces.ts:1)
    default: purple
    figmaProperty: color
    figmaPropertyType: variant
    figmaOptions: [purple, red, yellow, green] # class is-brand-<color> (brand-button.tsx:419) → Button/Color/Brand<Color>/*; ds-brand-icon color=<color> (:447)
  - name: icon
    type: string # required; URL or raw <svg>
    figmaProperty: icon
    figmaPropertyType: nested instance swap # since 08.12.2026 (comment #7): BrandButton's own icon#6645:0 deleted; not exposed (user option 2) — the panel shows only BrandButton's properties. Swap the glyph by selecting the nested `brand-icon` layer and setting its `icon#6628:0` (default BrandIconCar 6627:694, preferred = the same 4 brand glyphs)
  - name: label # default slot, text only
    type: slot
    figmaProperty: label
    figmaPropertyType: text # label#6645:145
    node: label
    layout: 'FILL horizontal, textAutoResize HEIGHT, centred; variant root stays HUG (layout C, 16.12.2026: docs/plans/figma-batch3-decisions.md topic 6)'
    default: Label # no `show label`: an empty label (a11yLabel required) is not modeled
  - name: disabled
    type: boolean
    default: false
    figmaProperty: disabled
    figmaPropertyType: component state (blocked) # true only with state=default
  - name: loading
    type: boolean
    default: false
    figmaProperty: loading
    figmaPropertyType: component state (blocked) # true only with state=default, disabled=false; spinner replaces the icon, label stays
  - name: '[excluded]'
    figmaPropertyType: excluded
    props: [elementType, href, target, rel, download, a11yControls, a11yCurrent, a11yLabel, a11yHaspopup]
    note: 'no visual effect (element type, link and ARIA attributes)'

states:
  figmaProperty: state
  options: [default, hover, active] # focus ignored
  sources:
    hover: ':hover / .is-hovered (button.style.scss, forwarded by brand-button.host.scss:3)'
    active: ':active / .is-pressed (button.style.scss)'
  reactions: # per row with disabled=false, loading=false: 8 rows × 3 = 24
    - { from: default, trigger: ON_HOVER, to: hover }
    - { from: default, trigger: ON_PRESS, to: active }
    - { from: hover, trigger: ON_PRESS, to: active }
componentStates:
  disabled:
    {
      figmaProperty: disabled,
      options: [false, true],
      interactive: false,
      source: '.is-disabled → Button disabled tokens; disabled passed to ds-brand-icon (brand-button.tsx:421, :443)',
    }
  loading:
    {
      figmaProperty: loading,
      options: [false, true],
      interactive: false,
      source: '.is-loading → Button disabled tokens; spinner in place of the icon (brand-button.tsx:422, :436–441; brand-button.style.scss:32–41)',
    }
# Grid: rows size (base · lg) › color (4) = 8; columns default · hover · active · disabled · loading = 40 variants.
# Default variant: size=base, color=purple, state=default, disabled=false, loading=false, glyph BrandIconCar, label Label.

figmaCheck:
  conditionalLayers:
    - name: spinner # loading=true only; brand-icon layer hidden there
      when: { loading: ['true'] }
  allowedCombos: []

nested:
  - childTag: ds-brand-icon # BrandIcon set 6628:1214 instance per variant, layer `brand-icon`, exposed: false (08.12.2026, comment #7; exposed briefly, then un-exposed per user option 2; was a bare BrandIconCar glyph instance with size + fill overrides)
    childMappingFile: ../../media/brand-icon/brand-icon.figma.md
    figmaComponentKey: 8bcd39edd2f3b7d17f96b98e62793b7827660bd0 # BrandIcon set; glyph library node 6627:685
    figmaMasterNodeId: '6628:1214'
    childMapping: # BrandButton variant → BrandIcon variant; only override is the layer name
      size: 'size=base → size=base · size=lg → size=lg'
      color: 'color=<c> → color=<c>; disabled=true → color=purple, disabled=true (BrandIcon has disabled variants only for purple; the Disabled colors do not depend on color)'
      disabled: 'disabled → disabled'
      invalid: 'false always'
      icon: 'icon#6628:0 on the nested brand-icon layer (not exposed)'
      loading: 'loading=true → brand-icon hidden (index 1, after spinner), as before'
    glyphs:
      {
        BrandIconCar: '6627:694',
        BrandIconRocket: '6627:705',
        BrandIconGarage: '6627:717',
        BrandIconLightBulb: '6627:729',
      }
    size: 'w = h bound to BrandIcon/Size/<Base|LG> inside the BrandIcon variant (no override on BrandButton)'
    colorSource: # carried by the BrandIcon variant (no fill overrides on BrandButton)
      enabled: 'BrandIcon/Color/<Purple|Red|Yellow|Green>/Level1–3'
      disabled: 'BrandIcon/Color/Disabled/Level1–3'
  - childTag: ds-spinner
    childMappingFile: ../../indicators/spinner/spinner.figma.md
    figmaComponentKey: 8c6b86b1d794f09808f16b3759bf486e6a1b83b8 # Spinner (logo)
    note: 'loading=true only, in the icon position; rescaled to 80 / 176, not bound to BrandButton/Spinner/Size/* (a width/height binding resets the HUG instance to its 64 master size; FIXED + binding sizes the box but not the inner logo); logo fill → Button/Color/Disabled/Base/Text.'

variations: [] # no show boolean in the set — the Variations section is intentionally absent (placeholder deleted, PHASE-3-BUILD-SET.md → Variations step 2)

tokens: # variableId from Base.tokens.json (css-token-lookup.mjs); libraryKey = DS - Foundation key (variableSetKey b563ad0f… = Design Tokens). All ids prefixed VariableID:.
  - {
      cssVar: --ds-brand-icon-size-base,
      figmaVariable: 🧩 Component/BrandIcon/Size/Base,
      variableId: 'VariableID:13:1619',
      libraryKey: 5d25bef34af6721039646f31d963055541ded2b5,
    } # 80
  - {
      cssVar: --ds-brand-icon-size-lg,
      figmaVariable: 🧩 Component/BrandIcon/Size/LG,
      variableId: 'VariableID:13:1620',
      libraryKey: 6bd64dbbb2e8e36412e236d945045cf856a3deab,
    } # 176
  - {
      cssVar: --ds-brand-button-spinner-size-base,
      figmaVariable: 🧩 Component/BrandButton/Spinner/Size/Base,
      variableId: 'VariableID:471:996',
      libraryKey: ffbc07846cfc159751da436af4dcec2b93da6b5e,
      bind: false,
    } # 80, aliases BrandIcon/Size/Base (brand-button.style.scss:33); not bindable, rescaled (see nested)
  - {
      cssVar: --ds-brand-button-spinner-size-lg,
      figmaVariable: 🧩 Component/BrandButton/Spinner/Size/LG,
      variableId: 'VariableID:471:997',
      libraryKey: 0c3986e9edfeb15eafe5a07bd495bd8dbb7e9b9a,
      bind: false,
    } # 176, aliases BrandIcon/Size/LG (brand-button.style.scss:39); not bindable, rescaled (see nested)
  - {
      cssVar: --ds-brand-button-padding-mobile,
      figmaVariable: 🧩 Component/BrandButton/Padding/Mobile,
      variableId: 'VariableID:13:1341',
      libraryKey: 54b643347b5630c3832d8ee67f67178a56024038,
    } # 12, all four sides, static
  - {
      cssVar: --ds-brand-button-padding-tablet,
      figmaVariable: 🧩 Component/BrandButton/Padding/Tablet,
      variableId: 'VariableID:13:1342',
      libraryKey: b5efec960d0e1752433294c17989c759f243e52d,
      bind: false,
    } # 24, not modeled (no /Device routing variable)
  - cssVar: --ds-button-size-base-label-typo
    figmaVariable: 🧩 Component/Button/Size/Base/Label/Typo/*
    variableId: { fontFamily: 'VariableID:13:1309', fontSize: 'VariableID:13:1310', fontWeight: 'VariableID:13:1311' } # fontWeight via the text node's fontStyle; lineHeight 13:1312 / textDecoration 13:1314 / textTransform 13:1315 are STRING vars, set literal
    libraryKey:
      {
        fontFamily: 7d1c52c987a8007487511c3f695e73089e5db9ce,
        fontSize: b4458d877e786a94156f793a232e4d3ffef9c2bd,
        fontWeight: 8816c386f69f185a9d664e0b73622f4765945cf6,
      }
  - {
      cssVar: '--ds-button-size-base-label-typo (letterSpacing)',
      figmaVariable: 🔗 Alias/🔤 Text/LetterSpacing/Heading,
      variableId: 'VariableID:13:281',
      libraryKey: 824c7b05b0c436b5682f05e5c275d89961d86ed1,
    } # FLOAT 0, setRangeBoundVariable (PIXELS) on every label; the typo token references it
  - {
      cssVar: --ds-button-size-base-gap,
      figmaVariable: 🧩 Component/Button/Size/Base/Gap,
      variableId: 'VariableID:13:1304',
      libraryKey: c4aaedf4b34a2932bbef209c91f5eb347b1038eb,
    } # 8
  - {
      cssVar: --ds-button-size-base-radius,
      figmaVariable: 🧩 Component/Button/Size/Base/Radius,
      variableId: 'VariableID:13:1308',
      libraryKey: 2228f7d67635ecf41a59dadc4b71ad74f9538422,
    } # 4
  - {
      cssVar: --ds-button-size-base-min-height,
      figmaVariable: 🧩 Component/Button/Size/Base/MinHeight,
      variableId: 'VariableID:13:1305',
      libraryKey: 81de2660c92e49e35234fe84314f96c120a88ae6,
    } # 48, bound on the variant root; never reached (content is taller)
  - {
      cssVar: --ds-button-size-base-min-width,
      figmaVariable: 🧩 Component/Button/Size/Base/MinWidth,
      variableId: 'VariableID:13:1306',
      libraryKey: 2d3f080ac97869968ce5fa43ffa3912116eb2d61,
    } # 48, bound on the variant root; never reached (content is wider)
  # Brand icon glyph fills, [Level1, Level2, Level3]:
  - {
      figmaVariable: 🧩 Component/BrandIcon/Color/Purple/Level1–3,
      variableId: ['VariableID:13:1634', 'VariableID:13:1635', 'VariableID:13:1636'],
      libraryKey:
        [
          d81893b7ecb83352ffaae1025ebb233f7ca13910,
          8626fb3a5e2d7351b8e607bcb9f689ef6af5404b,
          e1ffa2aea90ea7f3a602ef4bdde6f2a66e608c18,
        ],
    }
  - {
      figmaVariable: 🧩 Component/BrandIcon/Color/Red/Level1–3,
      variableId: ['VariableID:13:1638', 'VariableID:13:1639', 'VariableID:13:1640'],
      libraryKey:
        [
          511ee0b34c4ca0b6a5697cbeae2bd2135b814c37,
          978f3dc2e7eaf7c7c5cea2db5bf3a55cc7152f75,
          5b51c57fc8639bcfd847753fd5c703ae56b76f5a,
        ],
    }
  - {
      figmaVariable: 🧩 Component/BrandIcon/Color/Yellow/Level1–3,
      variableId: ['VariableID:13:1642', 'VariableID:13:1643', 'VariableID:13:1644'],
      libraryKey:
        [
          51380800b6f42151419d78c7851032c88bb4f0e8,
          1218ea9bb74967e8b9ecafed7e17fc2dcbb81ded,
          b3ef9853eda2ad433fc0d586267580b671fd4209,
        ],
    }
  - {
      figmaVariable: 🧩 Component/BrandIcon/Color/Green/Level1–3,
      variableId: ['VariableID:13:1622', 'VariableID:13:1623', 'VariableID:13:1624'],
      libraryKey:
        [
          9d2efd255400dbc4a687eff2312ade26ba66b162,
          f0da00dcae57473b43c6ffc95f3da60e16bdf7f0,
          afd624cab548416572453bb3bbed0c31f65e58ef,
        ],
    }
  - {
      figmaVariable: 🧩 Component/BrandIcon/Color/Disabled/Level1–3,
      variableId: ['VariableID:13:1629', 'VariableID:13:1630', 'VariableID:13:1631'],
      libraryKey:
        [
          73df2219e6407f1964ea6c7bae6e61ddcb5587b3,
          f0e10c349d40b00ea2b87d837ace97cd92c3df89,
          7bbf97b73f40d624b26e89e5c9a26cf9f0d42329,
        ],
    } # the 8 disabled variants
  # Tile colors per color × state, from the forwarded .ds-button stylesheet (token-check #1).
  # ids [Text, Background, Border color, Border width, Border style]:
  - {
      figmaVariable: 🧩 Component/Button/Color/BrandPurple/Base/*,
      variableId: ['13:1088', '13:1089', '13:1090', '13:1091', '13:1092'],
    }
  - {
      figmaVariable: 🧩 Component/Button/Color/BrandPurple/Hover/*,
      variableId: ['13:1093', '13:1094', '13:1095', '13:1096', '13:1097'],
    }
  - {
      figmaVariable: 🧩 Component/Button/Color/BrandPurple/Active/*,
      variableId: ['13:1098', '13:1099', '13:1100', '13:1101', '13:1102'],
    }
  - {
      figmaVariable: 🧩 Component/Button/Color/BrandRed/Base/*,
      variableId: ['13:1103', '13:1104', '13:1105', '13:1106', '13:1107'],
    }
  - {
      figmaVariable: 🧩 Component/Button/Color/BrandRed/Hover/*,
      variableId: ['13:1108', '13:1109', '13:1110', '13:1111', '13:1112'],
    }
  - {
      figmaVariable: 🧩 Component/Button/Color/BrandRed/Active/*,
      variableId: ['13:1113', '13:1114', '13:1115', '13:1116', '13:1117'],
    }
  - {
      figmaVariable: 🧩 Component/Button/Color/BrandYellow/Base/*,
      variableId: ['13:1118', '13:1119', '13:1120', '13:1121', '13:1122'],
    }
  - {
      figmaVariable: 🧩 Component/Button/Color/BrandYellow/Hover/*,
      variableId: ['13:1123', '13:1124', '13:1125', '13:1126', '13:1127'],
    }
  - {
      figmaVariable: 🧩 Component/Button/Color/BrandYellow/Active/*,
      variableId: ['13:1128', '13:1129', '13:1130', '13:1131', '13:1132'],
    }
  - {
      figmaVariable: 🧩 Component/Button/Color/BrandGreen/Base/*,
      variableId: ['13:1133', '13:1134', '13:1135', '13:1136', '13:1137'],
    }
  - {
      figmaVariable: 🧩 Component/Button/Color/BrandGreen/Hover/*,
      variableId: ['13:1138', '13:1139', '13:1140', '13:1141', '13:1142'],
    }
  - {
      figmaVariable: 🧩 Component/Button/Color/BrandGreen/Active/*,
      variableId: ['13:1143', '13:1144', '13:1145', '13:1146', '13:1147'],
    }
  - {
      figmaVariable: 🧩 Component/Button/Color/Disabled/Base/*,
      variableId: ['13:1208', '13:1209', '13:1210', '13:1211', '13:1212'],
    } # disabled + loading; Text = spinner logo fill

measurements: # measured on the dev server (brand-button.visual.html, viewports 375 + 1024). Numbers 1–7 = drawn markers / table rows.
  drawnOption: base
  drawnColor: purple # default; border = fill on every color option, so no option shows the border
  options: [base, lg]
  behavior:
    width: hug # fit-content; fill only via the consumer's --button-width (no wide prop). Card caption: "Hug ↔ (Fill via --button-width) · Wraps"
    overflow: wrap # label wraps, centred (overflow-wrap: anywhere)
  rows:
    - {
        property: Brand icon size,
        kind: size,
        group: fixed,
        show: drawn,
        instance: main,
        source: 'brand-button.tsx:446 (size → ds-brand-icon size)',
        values:
          {
            base: { px: 80, token: 🧩 Component/BrandIcon/Size/Base },
            lg: { px: 176, token: 🧩 Component/BrandIcon/Size/LG },
          },
      }
    - {
        property: Spinner size,
        kind: size,
        group: fixed,
        show: drawn,
        instance: loading,
        source: 'brand-button.style.scss:32–41',
        note: 'table shows the code tokens; the Figma spinner is rescaled to 80 / 176 (= BrandButton/Spinner/Size/*), not variable-bound',
        values:
          {
            base: { px: 80, token: 🧩 Component/BrandButton/Spinner/Size/Base },
            lg: { px: 176, token: 🧩 Component/BrandButton/Spinner/Size/LG },
          },
      }
    - {
        property: Padding,
        kind: spacing,
        group: context-dependent,
        show: drawn,
        instance: main,
        source: 'brand-button.style.scss:29',
        note: 'all four sides; drawn with the Mobile value 12, table cell "M 12 · T 24"',
        values:
          {
            base: { px: { M: 12, T: 24 }, token: '🧩 Component/BrandButton/Padding/{Mobile,Tablet}' },
            lg: { px: { M: 12, T: 24 }, token: '🧩 Component/BrandButton/Padding/{Mobile,Tablet}' },
          },
      }
    - {
        property: Gap,
        kind: spacing,
        group: inner spacing,
        show: drawn,
        instance: main,
        source: 'button.style.scss (forwarded)',
        values: { base: { px: 8, token: 🧩 Component/Button/Size/Base/Gap } },
      }
    - {
        property: Border width,
        kind: shape,
        group: fixed,
        show: table,
        reason: 'invisible (border color = fill) but reserves 2 px per side; table row only',
        note: 'table footnote: in the fill colour',
        values:
          {
            base: { px: 2, token: 🧩 Component/Button/Color/BrandPurple/Base/Border/BorderWidth },
            lg: { px: 2, token: 🧩 Component/Button/Color/BrandPurple/Base/Border/BorderWidth },
          },
      }
    - {
        property: Radius,
        kind: shape,
        group: fixed,
        show: drawn,
        instance: main,
        source: 'button.style.scss (forwarded)',
        values: { base: { px: 4, token: 🧩 Component/Button/Size/Base/Radius } },
      }
    - {
        property: Text (label),
        kind: type,
        group: typography,
        show: drawn,
        instance: main,
        source: 'button.style.scss (forwarded)',
        note: 'Base typography for every size',
        values:
          {
            base:
              {
                px: 16,
                weight: 700,
                lineHeight: 1.3,
                family: BaloiseCreateHeadline,
                token: 🧩 Component/Button/Size/Base/Label/Typo,
              },
          },
      }
    - {
        property: Min height,
        kind: size,
        group: limit,
        show: skip,
        reason: 'never binds: tile 136.8 (base, mobile) = 2 + 12 + 80 + 8 + 20.8 + 12 + 2 > 48',
        values: { base: { px: 48, token: 🧩 Component/Button/Size/Base/MinHeight } },
      }
    - {
        property: Min width,
        kind: size,
        group: limit,
        show: skip,
        reason: 'pending code fix: in a container narrower than the tile it currently binds (0 px wrapper → tile 48 at 375 / 52 at 1024, icon overflows) — a code defect, not drawn',
        values: { base: { px: 48, token: 🧩 Component/Button/Size/Base/MinWidth } },
      }
    # derived, skipped: tile 108 × 136.8 (base, 375) · 132 × 160.8 (base, 1024) · 204 × 232.8 (lg, 375) · 228 × 256.8 (lg, 1024).
    # behavior probe: 600 px container → 108 / 132 (hug); --button-width: 100% → fills; long label in 160 px → wraps (no ellipsis).
```

## Notes

### Known Figma ⇄ code gaps (accepted — `ds-figma-review` must not "repair" these)

1. **Padding tablet+ not modeled.** Figma binds `BrandButton/Padding/Mobile` (12) statically; code
   switches to 24 from tablet, and there is no `/Device` routing variable for it.
2. **Spinner size not variable-bound.** A width / height binding on the Spinner instance resets it
   to its 64 master size (HUG wins); with FIXED sizing the box takes 80 / 176 but the inner logo
   stays 64. A wrapper frame is not allowed (nested DS components stay plain instances), so the 8
   loading variants rescale the instance to 80 / 176 — the values of
   `BrandButton/Spinner/Size/{Base,LG}` (`VariableID:471:996` / `471:997`).
3. **Long label wraps at the icon width.** Code sizes the tile `fit-content`: it grows with the
   label until its container stops it. Figma cannot express "grow with the text, wrap at the
   container", so the root hugs the brand icon and the label fills that width (layout C). A long
   label wraps at the icon width plus padding (tile 108 / 204) until the designer sets the
   instance width. Figma keeps that width per `size` value. Test:
   `docs/plans/figma-brandbutton-wrap-test.md`.

### Open items

- **Narrow container:** tile shrinks below its content and the icon overflows — code fix pending on
  a separate branch; re-run `ds-figma-review` after it lands.

### Visual-test reference

Snapshots `brand-button-{basic,colors,sizes,states,link,stress}` (`test/brand-button.visual.play.ts-snapshots`).
