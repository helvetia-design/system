# brand-button → Figma mapping

> **Status: realigned (07.12.2026)** — set renamed `BrandButton` in place (set key + 40 variant keys unchanged, 13 / 13 instances resolve), doc frame header / lanes / Anatomy / Measurements updated, review `pass` (`brand-button.figma-validation.md`); header `review-status` = `review` until the human re-approves. `ds-brand-button` (`brand-button.tsx`, merged #494) is the
> code component of the former Figma-only `ButtonBrandIcon` set; this file replaces
> `button/button-brand-icon.figma.md` (deleted). Brief: `docs/plans/components/ds-button-brand-icon-brief.md`
> § "Realign to ds-brand-button", decisions 19–25 (override everything earlier); plan:
> `docs/plans/components/ds-button-brand-icon-figma-plan.md`. Token check: `brand-button.token-check.md`.
>
> Set, variant keys, doc frame, Anatomy and Measurements are reused in place (keys kept, decision 19).
> Measured on the dev server 03.12.2026 against `ds-button brand-icon`; `ds-brand-button` renders the
> same `.ds-button` stylesheet with `--ds-brand-button-padding` in place of the old brand padding
> (same values, ids 13:1341 / 13:1342) — measurements carried over unchanged.

```yaml
sets:
  - name: BrandButton # code-derived (ds-brand-button); was ButtonBrandIcon — renamed in place 07.12.2026
    figmaComponentKey: 8193ba2946cb1231efa102d0ce659a0c35b5c0e7
    figmaMasterNodeId: '6645:2413'
figmaPage: Core / Actions
figmaDocFrameNodeId: '7783:2918' # "Brand Button Documentation"; stack 6646:1621 in its Sets 7783:2928; Copy me 7783:2922 (instance 7813:2612); Anatomy 7783:2924; Measurements 7783:2925
owner: null # family of one (no sub-components)

anatomy: # every @part matches a part="…" in render() (brand-button.tsx:58–62); letters by dot position (ds-figma-anatomy 03.12.2026). Descriptions = Figma legend text, reused by Storybook ComponentParts.
  - letter: A
    part: native
    presence: always
    description: 'The native button or link element; stacks the brand icon above the label. Always present.' # part="native" brand-button.tsx:415
  - letter: B
    part: icon
    presence: always (hidden while loading)
    description: 'The brand icon above the label. Always present; hidden while loading.' # part="icon" brand-button.tsx:442 (ds-brand-icon)
  - letter: C
    part: label
    presence: always
    description: 'The text label wrapper. Always present.' # part="label" brand-button.tsx:449
  - letter: D
    part: spinner
    presence: conditional (loading)
    description: 'The loading spinner, shown in place of the brand icon. Only while loading.' # part="spinner" brand-button.tsx:438
# Figma: Anatomy section 7783:2924 › diagram-area — instances 7817:2363 (default variant; markers A native, B icon, C label) and
# 7817:2370 (loading variant 7803:2538; marker D spinner), label override "Car insurance" on both.
# C sits on the label glyphs right of the icon (shared centre x), approved 03.12.2026 (gate 12).

props:
  - name: size
    type: enum
    options: [lg] # BRAND_BUTTON_SIZES (brand-button.interfaces.ts:2)
    default: '(unset → base)'
    figmaProperty: size
    figmaPropertyType: variant
    figmaOptions: [base, lg] # base = unset; 80 / 176 → BrandIcon/Size/{Base,LG} (brand-button.tsx:446)
    note: 'Label typography, gap, radius are Button Base for both sizes (.ds-button has no size class here, brand-button.tsx:416–423).'
  - name: color
    type: enum
    options: [purple, red, yellow, green] # BRAND_BUTTON_COLORS (brand-button.interfaces.ts:1)
    default: purple
    figmaProperty: color
    figmaPropertyType: variant
    figmaOptions: [purple, red, yellow, green] # class is-brand-<color> → Button/Color/Brand<Color>/*; ds-brand-icon color=<color>
  - name: icon
    type: string # required; URL or raw <svg>
    figmaProperty: icon
    figmaPropertyType: instance swap # default BrandIconCar (6627:694), preferred = the 4 brand glyphs; glyph nested directly (no BrandIcon wrapper)
  - name: label # default slot, text only
    type: slot
    figmaProperty: label
    figmaPropertyType: text
    node: label
    default: Label # no `show label` (empty label = icon-only, a11yLabel required — not modeled)
  - name: disabled
    type: boolean
    default: false
    figmaProperty: disabled
    figmaPropertyType: component state (blocked) # disabled=true only with state=default; glyph fills → BrandIcon/Color/Disabled/Level1–3 (brand-button.tsx:443)
  - name: loading
    type: boolean
    default: false
    figmaProperty: loading
    figmaPropertyType: component state (blocked) # loading=true only with state=default, disabled=false; spinner replaces the icon at the icon size, label stays (brand-button.tsx:436–441)
  - name: '[excluded]'
    figmaPropertyType: excluded
    props: [elementType, href, target, rel, download, a11yControls, a11yCurrent, a11yLabel, a11yHaspopup]
    note: 'no visual effect (element type, link and ARIA attributes); width = fit-content, consumer resizes via --button-width (behavior card).'

states:
  figmaProperty: state
  options: [default, hover, active] # focus ignored (as Button)
  sources:
    hover: ':hover / .is-hovered (button.style.scss:120, forwarded by brand-button.host.scss:3)'
    active: ':active / .is-pressed (button.style.scss:129)'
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
# Grid: rows size (base · lg) › color (4) = 8; columns state default · hover · active · disabled · loading = 40 variants (budget 500).
# Default variant: size=base, color=purple, state=default, disabled=false, loading=false, glyph BrandIconCar, label Label.

figmaCheck:
  conditionalLayers:
    - name: spinner # present only on loading=true; brand icon layer hidden there
      when: { loading: ['true'] }
  allowedCombos: []

nested:
  - childTag: ds-brand-icon # glyphs nested directly, not the BrandIcon wrapper set
    childMappingFile: ../../media/brand-icon/brand-icon.figma.md
    figmaComponentKey: 8bcd39edd2f3b7d17f96b98e62793b7827660bd0 # BrandIcon set (reference); glyph library node 6627:685
    glyphs:
      {
        BrandIconCar: '6627:694',
        BrandIconRocket: '6627:705',
        BrandIconGarage: '6627:717',
        BrandIconLightBulb: '6627:729',
      }
    size: 'w = h bound to BrandIcon/Size/<size>'
    colorSource:
      enabled: 'BrandIcon/Color/<Purple|Red|Yellow|Green>/Level1–3 per color'
      disabled: 'BrandIcon/Color/Disabled/Level1–3'
  - childTag: ds-spinner
    childMappingFile: ../../indicators/spinner/spinner.figma.md
    figmaComponentKey: 8c6b86b1d794f09808f16b3759bf486e6a1b83b8 # Spinner (logo)
    note: 'loading=true only, in the icon position; scaled (rescale) to 80 / 176 — Figma ignores a size binding on the Spinner instance (button.figma.md Notes); code token BrandButton/Spinner/Size/* (interim BrandIcon/Size/*, decision 25); logo fill → Button/Color/Disabled/Base/Text.'

variations: [] # no show boolean in the set → no Variations section

tokens: # resolved locally (css-token-lookup.mjs, Base.tokens.json; re-checked 07.12.2026 against brand-button: all variableIds unchanged); libraryKey = Foundation variable key for importVariableByKeyAsync (search_design_system 03.12.2026, variableSetKey b563ad0f… = Design Tokens; every variableId re-checked against css-token-lookup.mjs, all current)
  - {
      cssVar: --ds-brand-icon-size-base,
      figmaVariable: 🧩 Component/BrandIcon/Size/Base,
      variableId: 'VariableID:13:1619',
      libraryKey: 5d25bef34af6721039646f31d963055541ded2b5,
    } # 80 — brand icon w = h, size=base (ds-brand-icon size unset, brand-button.tsx:446)
  - {
      cssVar: --ds-brand-icon-size-lg,
      figmaVariable: 🧩 Component/BrandIcon/Size/LG,
      variableId: 'VariableID:13:1620',
      libraryKey: 6bd64dbbb2e8e36412e236d945045cf856a3deab,
    } # 176 — brand icon w = h, size=lg
  - {
      cssVar: --ds-brand-button-spinner-size-base,
      figmaVariable: 🧩 Component/BrandButton/Spinner/Size/Base,
      variableId: null, # not synced yet (brief decision 25)
      interimBinding: { figmaVariable: 🧩 Component/BrandIcon/Size/Base, variableId: 'VariableID:13:1619' },
    } # 80, aliases BrandIcon/Size/Base (brand-button.style.scss:33)
  - {
      cssVar: --ds-brand-button-spinner-size-lg,
      figmaVariable: 🧩 Component/BrandButton/Spinner/Size/LG,
      variableId: null, # not synced yet (brief decision 25)
      interimBinding: { figmaVariable: 🧩 Component/BrandIcon/Size/LG, variableId: 'VariableID:13:1620' },
    } # 176, aliases BrandIcon/Size/LG (brand-button.style.scss:39)
  # TODO (brief decision 25): after the next full token sync gives BrandButton/Spinner/Size/{Base,LG} variable ids,
  # record id + libraryKey here and rebind the 8 loading variants' spinner width / height from BrandIcon/Size/* to them.
  - cssVar: --ds-button-size-base-label-typo
    figmaVariable: 🧩 Component/Button/Size/Base/Label/Typo/*
    variableId: { fontFamily: 'VariableID:13:1309', fontSize: 'VariableID:13:1310', fontWeight: 'VariableID:13:1311' } # fontWeight binds via the text node's fontStyle; lineHeight 13:1312 (130 %) / textDecoration 13:1314 (NONE) / textTransform 13:1315 (ORIGINAL) literal (STRING vars, not bindable — PHASE-3-BUILD.md); letterSpacing → Alias row below, not the STRING 13:1313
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
    } # FLOAT 0, setRangeBoundVariable (PIXELS) on every label (gate decision 11, ADR-0035); the typo token references it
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
      bind: false,
    } # 48, never binds
  - {
      cssVar: --ds-brand-button-padding-mobile,
      figmaVariable: 🧩 Component/BrandButton/Padding/Mobile, # Figma name still `Button/BrandIcon/Padding/Mobile` (token-check #3, rename on next sync)
      variableId: 'VariableID:13:1341',
      libraryKey: 54b643347b5630c3832d8ee67f67178a56024038,
    } # 12, all 4 sides, static (known gap 1)
  - {
      cssVar: --ds-brand-button-padding-tablet,
      figmaVariable: 🧩 Component/BrandButton/Padding/Tablet, # Figma name still `Button/BrandIcon/Padding/Tablet`
      variableId: 'VariableID:13:1342',
      libraryKey: b5efec960d0e1752433294c17989c759f243e52d,
      bind: false,
    } # 24, not modeled — no /Device routing variable
  # Brand icon fills (Level1 / Level2 / Level3):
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
    } # on the 8 disabled variants
  # Button colors per color × state — from `Button/*` (token-check #1: .ds-button stylesheet forwarded, brand-button.host.scss:3; class is-brand-<color>, brand-button.tsx:419); ids [Text, Background, Border color / width / style]:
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
    } # disabled + loading; Text also = spinner logo fill
# All ids above are `VariableID:<id>`. Gap: BrandButton/Spinner/Size/* unsynced → interim BrandIcon/Size/* (decision 25). Standing, accepted (23.11.2026): padding is responsive with no `/Device` id → static Mobile binding (known gap 2).

measurements: # MEASURED on the dev server 03.12.2026 (playground.html, viewport 375 + 1024; all px = token px) — triage confirmed (gates 13, 15, 16); table numbers: 1 brand icon size, 2 spinner size, 3 padding, 4 gap, 5 border width (table only), 6 radius, 7 text
  drawnOption: base
  drawnColor: purple # default kept: border = fill on all 4 brand colors (and disabled / loading) → no option shows the border (gate 15)
  options: [base, lg] # sm column removed (gate 17)
  behavior:
    width: hug # wide: fill
    overflow: wrap # label wraps, centred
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
        property: Padding,
        kind: spacing,
        group: context-dependent, # measured 12 @375, 24 @1024 (--ds-brand-button-padding)
        show: drawn,
        instance: main,
        source: brand-button.style.scss:29,
        note: 'all four sides; drawn once with the Mobile value 12 (gate 13, Figma binds Mobile only — known gap 1), table cell M 12 · T 24, no extra card; the 2 px border is its own row 5 (gate 16, replaces gate 14)',
        values: { base: { px: { M: 12, T: 24 }, token: '🧩 Component/BrandButton/Padding/{Mobile,Tablet}' } },
      }
    - {
        property: Gap,
        kind: spacing,
        group: inner spacing,
        show: drawn,
        instance: main,
        source: 'button.style.scss:39, :91',
        values: { base: { px: 8, token: 🧩 Component/Button/Size/Base/Gap } },
      }
    - {
        property: Border width,
        kind: shape,
        group: fixed,
        show: table,
        reason: 'gate 16 (replaces gate 14): invisible (border color = fill on every color option) but reserves 2 px (108 = 80 + 2×12 + 2×2) → table row 5 (shape, before Radius, as Button row 6), no drawn marker',
        note: 'in the fill colour (table footnote: "Border width: in the fill colour.")',
        values:
          {
            base: { px: 2, token: 🧩 Component/Button/Color/BrandPurple/Base/Border/BorderWidth },
            lg: { px: 2, token: 🧩 Component/Button/Color/BrandPurple/Base/Border/BorderWidth },
          },
      } # follows drawnColor
    - {
        property: Radius,
        kind: shape,
        group: fixed,
        show: drawn,
        instance: main,
        source: button.style.scss:23,
        values: { base: { px: 4, token: 🧩 Component/Button/Size/Base/Radius } },
      }
    - {
        property: Text (label),
        kind: type,
        group: typography,
        show: drawn,
        instance: main,
        source: 'button.style.scss:22, :84',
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
        property: Spinner size,
        kind: size,
        group: fixed,
        show: drawn,
        instance: loading,
        source: brand-button.style.scss:32–41,
        note: 'table token names = code tokens; Figma binding interim BrandIcon/Size/* (decision 25)',
        values:
          {
            base: { px: 80, token: 🧩 Component/BrandButton/Spinner/Size/Base },
            lg: { px: 176, token: 🧩 Component/BrandButton/Spinner/Size/LG },
          },
      }
    - {
        property: Min height,
        kind: size,
        group: limit,
        show: skip,
        reason: 'never binds: measured box 136.8 = 2 + 12 + 80 + 8 + 20.8 + 12 + 2 > 48 (finding)',
        values: { base: { px: 48, token: 🧩 Component/Button/Size/Base/MinHeight } },
      }
    - {
        property: Min width,
        kind: size,
        group: limit,
        show: skip,
        reason: 'never binds: 0px-wrapper probe → 108 = 2 + 12 + 80 + 12 + 2 > 48 (finding; min-width 48 measured = --ds-button-size-base-min-width, button.style.scss:41, :89)',
      }
    # derived, skipped: box 108 × 136.8 (base, mobile) / 228 × 256.8 (lg, tablet) — content + padding.
    # behavior probe: 600 px → 108 (hug), 0 px → 108, long label in 160 px → wraps (h 220, no ellipsis), wide → fill.
```

## Notes

### Known Figma ⇄ code gaps (accepted — `ds-figma-review` must not "repair" these)

1. **Padding tablet+**: static `BrandButton/Padding/Mobile` (12); tablet value 24 not modeled — no
   `/Device` routing variable (user decision 23.11.2026, `docs/CODE_TO_FIGMA_TODOS.md`).
2. **Figma variable names stale** (token-check #3): ids 13:1341 / 13:1342 are still named
   `Button/BrandIcon/Padding/*` in Figma until the next full token sync renames them in place.
3. **Spinner interim binding** (decision 25): spinner sized from `BrandIcon/Size/*` (same values)
   until `BrandButton/Spinner/Size/*` has Figma ids — see the TODO in `tokens:`.

### Visual-test reference

Snapshots `brand-button-{basic,colors,sizes,states,link,stress}` (`test/brand-button.visual.play.ts-snapshots`).

### Guidelines copy

The 03.12.2026 do's / don'ts were written for the old `ds-button brand-icon` API (in git history of
`button/button-brand-icon.figma.md`). Decision 23: carry to the brand-button docs only if missing
there — documentation-engineer.

### History

- **23.11.2026:** built as the third set of `button.figma.md` (`ButtonBrandIcon`, 144 variants).
- **03.12.2026:** split into its own frame / mapping `button/button-brand-icon.figma.md` (brief gates
  1–18): `sm` removed (40 variants), loading included, disabled glyph fills, axis `brand size`.
- **07.12.2026:** realigned to the code component `ds-brand-button` (#494, brief decisions 19–25):
  mapping moved here; set renamed `BrandButton`, axes `size` / `color` (purple · red · yellow · green) /
  `icon`; keys kept.
