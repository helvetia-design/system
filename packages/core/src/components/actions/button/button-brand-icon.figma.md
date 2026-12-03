# button-brand-icon → Figma mapping

> **Status: done (03.12.2026) — 40 variants (`sm` removed, gate 17; axis `brand size`, gate 18), review `pass`, Copy me, Anatomy (approved, gate 12) and Measurements (approved by the user 03.12.2026) filled; header `status=approved`.** Figma-only split of `ds-button`, no `.tsx` —
> the `ButtonBrandIcon` set (a rule-1 split of `ds-button`, added 23.11.2026 in
> `button.figma.md`) promoted to its own component and doc frame (brief gate decision 2).
> Brief: `docs/plans/components/ds-button-brand-icon-brief.md`; plan:
> `docs/plans/components/ds-button-brand-icon-figma-plan.md`.
>
> **ADR-0036 exception (gate decision 6, 03.12.2026):** ADR-0036 and `conventions/families.md`
> §2/§7 say one doc frame per Storybook page and one mapping file per `.tsx`. This file has no
> `.tsx` and its doc frame has no Storybook page of its own (the docs live on the Button page,
> `BrandIcon` story). Accepted by the user; documentation-engineer adds an ADR-0036 addendum
> ("Figma-only split sets may get their own frame").
>
> **Tooling gap (gate decision 8):** `check-mapping-coverage.mjs` and `figma-check-set.mjs` find
> mapping files only as `<member>.figma.md` per `.tsx` (`lib/mapping.mjs`), so they don't see this
> file — this set gets manual checks; issue to be filed.
>
> **Measured on the dev server 03.12.2026; triage confirmed (gates 13–15), Measurements drawn
> 03.12.2026.** (`libraryKey` per token: done 03.12.2026.) Values below come from the tokens and
> the 18.11 / 23.11.2026 measurements recorded in `button.figma.md`.

```yaml
sets:
  - name: ButtonBrandIcon # migrated in place (gate decision 7): same set node, size=base variants kept (axis renamed `brand size`, gate 18)
    figmaComponentKey: 8193ba2946cb1231efa102d0ce659a0c35b5c0e7
    figmaMasterNodeId: '6645:2413'
figmaPage: Core / Actions
figmaDocFrameNodeId: '7783:2918' # "Button Brand Icon Documentation", Core / Actions › Documentation Frames (3rd); stack `ButtonBrandIcon` 6646:1621 in its Sets; Copy me section 7783:2922 (instance 7813:2612)
owner: null # Figma-only: no code member; code owner is ds-button (button.figma.md keeps brandIcon / brandSize props for coverage)

anatomy: # @parts rendered by a brand-icon button (button.tsx:47–51, render :543–595); letters by dot position (ds-figma-anatomy 03.12.2026). Descriptions = Figma legend text verbatim, reused by Storybook ComponentParts.
  - letter: A
    part: native
    presence: always
    description: 'The native button or link element; stacks the brand icon above the label. Always present.' # part="native" button.tsx:548
  - letter: B
    part: icon
    presence: always (hidden while loading)
    description: 'The brand icon wrapper. Always present; hidden while loading.' # part="icon" button.tsx:573 (ds-brand-icon)
  - letter: C
    part: label
    presence: always
    description: 'The text label wrapper. Always present.'
  - letter: D
    part: spinner
    presence: conditional (loading)
    description: 'The loading spinner, shown in place of the brand icon. Only while loading.' # part="spinner" button.tsx:562
# icon-right is never rendered with brandIcon (button.tsx:580, :596) → not in this anatomy.
# Figma: Anatomy section 7783:2924 › diagram-area — instances `ButtonBrandIcon` 7817:2363 (default variant; markers A native, B icon, C label) and
# `ButtonBrandIcon (loading)` 7817:2370 (loading variant 7803:2538; marker D spinner), label override "Car insurance" on both.
# Deviation from "dot centred on the part" (awaiting human confirmation): icon, spinner and label share one centre x (column layout),
# so C sits on the label glyphs right of the icon (x 276.5–289), not the label centre; the longer label makes that space.

props:
  - name: brandSize
    type: enum
    options: [lg] # BUTTON_BRAND_SIZES (button.interfaces.ts:21)
    default: '(unset → BrandIcon/Size/Base)'
    figmaProperty: brand size # merged axis (gate decision 3); named after code `brandSize` (gate 18, was `size`)
    figmaPropertyType: variant
    figmaOptions: [base, lg] # 80 / 176 → BrandIcon/Size/{Base,LG}
    note: 'base = unset, lg = lg — matches code brandSize 1:1 (gate 17 removed the Figma-only sm). Label typography, gap, radius are Base for every brand size (gate decision 5): code drops the size class when brandIcon is set (button.tsx:503).'
  - name: color
    type: enum
    options:
      [
        primary,
        secondary,
        tertiary,
        ghost,
        brand-purple,
        brand-red,
        brand-yellow,
        brand-green,
        info,
        success,
        warning,
        danger,
        link,
      ]
    default: primary
    figmaProperty: color
    figmaPropertyType: variant
    figmaOptions: [brand-purple, brand-red, brand-yellow, brand-green] # the other 9 fall back to the purple icon (button.tsx:427–430)
  - name: brandIcon
    type: string
    figmaProperty: brand icon
    figmaPropertyType: instance swap # default BrandIconCar (6627:694), preferred = the 4 brand glyphs; glyph nested directly (no BrandIcon wrapper)
  - name: label # default slot, text only
    type: slot
    figmaProperty: label
    figmaPropertyType: text
    node: label
    default: Label # no `show label`
  - name: disabled
    figmaPropertyType: component state (blocked) # disabled=true only with state=default; brand icon fills → BrandIcon/Color/Disabled/Level1–3 (button.tsx:574)
  - name: loading
    figmaPropertyType: component state (blocked) # loading=true only with state=default, disabled=false; spinner replaces the brand icon at the brand icon size, label stays (button.tsx:557–572, button.style.scss:182–193)
  - name: size
    figmaPropertyType: excluded
    note: 'ignored when brandIcon is set (button.tsx:104, :503)'
  - {
      name: wide,
      figmaPropertyType: excluded,
      note: 'width only — measurements.behavior width: fill (resize the instance)',
    }
  - name: '[excluded]'
    figmaPropertyType: excluded
    props:
      [
        icon,
        iconRight,
        a11yTitle,
        tooltipPlacement,
        inverted,
        square,
        flat,
        shadow,
        iconTurn,
        elementType,
        href,
        target,
        rel,
        download,
        name,
        value,
        noWrap,
        a11yControls,
        a11yCurrent,
        a11yLabel,
        a11yHaspopup,
      ]
    note: 'icon / iconRight not rendered with brandIcon (button.tsx:580, :596); tooltip excluded (23.11 decision); brand colors have no inverted tokens; square / flat / shadow / iconTurn meaningless in the column layout; rest as button.figma.md.'

states:
  figmaProperty: state
  options: [default, hover, active] # focus ignored (as Button)
  sources:
    hover: ':hover / .is-hovered (button.style.scss:120)'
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
      source: 'button-disabled() (button.style.scss); disabled passed to ds-brand-icon (button.tsx:574)',
    }
  loading:
    {
      figmaProperty: loading,
      options: [false, true],
      interactive: false,
      source: ':host(.is-loading) #button → button-disabled(); spinner in place of the brand icon (button.style.scss:182–193)',
    }
# Grid (gate decisions 4, 17, 18): rows brand size (base · lg) › color (4) = 8; columns state default · hover · active · disabled · loading = 40 variants (budget 500).
# Default variant: brand size=base, color=brand-purple, state=default, disabled=false, loading=false, glyph BrandIconCar, label Label.

figmaCheck: # manual this run — the scripts don't see this file (gate decision 8)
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
    size: 'w = h bound to BrandIcon/Size/<brand size>'
    colorSource:
      enabled: 'BrandIcon/Color/<Purple|Red|Yellow|Green>/Level1–3 per color'
      disabled: 'BrandIcon/Color/Disabled/Level1–3'
  - childTag: ds-spinner
    childMappingFile: ../../indicators/spinner/spinner.figma.md
    figmaComponentKey: 8c6b86b1d794f09808f16b3759bf486e6a1b83b8 # Spinner (logo)
    note: 'loading=true only, in the brand icon position; scaled (rescale) to the brand icon size 80 / 176 — Figma ignores a size binding on the Spinner instance (button.figma.md Notes); logo fill → Button/Color/Disabled/Base/Text.'

variations: [] # no show boolean in the set → Variations placeholder deleted (03.12.2026)

tokens: # resolved locally (css-token-lookup.mjs, Base.tokens.json, 03.12.2026); libraryKey = Foundation variable key for importVariableByKeyAsync (search_design_system 03.12.2026, variableSetKey b563ad0f… = Design Tokens; every variableId re-checked against css-token-lookup.mjs, all current)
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
      cssVar: --ds-button-brand-icon-padding-mobile,
      figmaVariable: 🧩 Component/Button/BrandIcon/Padding/Mobile,
      variableId: 'VariableID:13:1341',
      libraryKey: 54b643347b5630c3832d8ee67f67178a56024038,
    } # 12, all 4 sides, static (known gap 1)
  - {
      cssVar: --ds-button-brand-icon-padding-tablet,
      figmaVariable: 🧩 Component/Button/BrandIcon/Padding/Tablet,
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
  # Button colors per color × state — already bound on the existing variants (button.figma-validation.md 4a pass); ids [Text, Background, Border color / width / style]:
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
# All ids above are `VariableID:<id>`. No token gap: every value resolves. Standing, accepted (23.11.2026): padding is responsive with no `/Device` id → static Mobile binding (known gap 2).

measurements: # MEASURED on the dev server 03.12.2026 (playground.html, viewport 375 + 1024; all px = token px) — triage confirmed (gates 13, 15, 16); table numbers: 1 brand icon size, 2 spinner size, 3 padding, 4 gap, 5 border width (table only), 6 radius, 7 text
  drawnOption: base
  drawnColor: brand-purple # default kept: border = fill on all 4 brand colors (and disabled / loading) → no option shows the border (gate 15)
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
        source: 'button.tsx:577 (brandSize → ds-brand-icon size)',
        values:
          {
            base: { px: 80, token: 🧩 Component/BrandIcon/Size/Base },
            lg: { px: 176, token: 🧩 Component/BrandIcon/Size/LG },
          },
      }
    - {
        property: Padding,
        kind: spacing,
        group: context-dependent, # measured 12 @375, 24 @1024 (--ds-button-brand-icon-padding)
        show: drawn,
        instance: main,
        source: button.style.scss:179,
        note: 'all four sides; drawn once with the Mobile value 12 (gate 13, Figma binds Mobile only — known gap 1), table cell M 12 · T 24, no extra card; the 2 px border is its own row 5 (gate 16, replaces gate 14)',
        values: { base: { px: { M: 12, T: 24 }, token: '🧩 Component/Button/BrandIcon/Padding/{Mobile,Tablet}' } },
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
        source: button.style.scss:182–193,
        values:
          {
            base: { px: 80, token: 🧩 Component/BrandIcon/Size/Base },
            lg: { px: 176, token: 🧩 Component/BrandIcon/Size/LG },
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

## Guidelines copy (ds-design-guidelines, 03.12.2026) — handoff to documentation-engineer

For the Button page (`apps/storybook/src/components/actions/button/2-Usage.mdx`, a new
`### Brand Icon Buttons` group; this set has no page of its own, gate decision 6) and its
`ComponentParts`. Placed by the documentation-engineer (`ds-manage-stories`); nothing written under
`apps/storybook/**` here. Markup uses only existing props (`color`, `brand-icon`, `brand-size`) and
assets in `apps/storybook/public/assets/images/brand-icons/`.

### When to use

- Let users pick a product, insurance line or topic from a short set of entry points (e.g. "Car",
  "Home", "Travel"), where the illustration helps recognition at a glance
- Give a landing or overview page a prominent, branded call-to-action that starts a flow

### When NOT to use

- For a regular action (save, submit, next) — use `ds-button` without `brand-icon`, optionally with
  `icon` / `icon-right`
- For a persistent choice the user can review before submitting — use `ds-radio` (the brand-icon
  button acts on click; it keeps no selected state)
- For a tile with more than a short label (description, price, links) — use `ds-card` with a
  `ds-brand-icon` inside
- For a purely decorative illustration — use `ds-brand-icon` on its own
- In dense UI (tables, toolbars, forms) — the 80 px icon is too large; use `ds-button` with `icon`

### Do's and Don'ts

#### Brand Icon Buttons — color

Use one of the four `brand-*` colors. Only they color the illustration to match; every other color
falls back to the purple illustration.

```tsx
{
  type: 'correct',
  title: 'Correct: Brand color',
  content: (
    <ds-button color="brand-red" brand-icon="/assets/images/brand-icons/motorbike-red.svg">Motorbike</ds-button>
  ),
  description: 'Button and illustration share the same brand color',
},
{
  type: 'incorrect',
  title: 'Incorrect: Non-brand color',
  content: (
    <ds-button color="primary" brand-icon="/assets/images/brand-icons/motorbike-red.svg">Motorbike</ds-button>
  ),
  description: 'The illustration falls back to purple and clashes with the primary button',
},
```

#### Brand Icon Buttons — label

The label names the product or topic in one or two words; the illustration does the rest. Long
labels wrap into a ragged block under the icon.

```tsx
{
  type: 'correct',
  title: 'Correct: Short topic label',
  content: (
    <ds-button color="brand-purple" brand-icon="/assets/images/brand-icons/electric-car-ins-purple.svg">Car insurance</ds-button>
  ),
  description: 'Readable at a glance, sits neatly under the icon',
},
{
  type: 'incorrect',
  title: 'Incorrect: Sentence as label',
  content: (
    <ds-button color="brand-purple" brand-icon="/assets/images/brand-icons/electric-car-ins-purple.svg">Calculate your personal premium for electric car insurance now</ds-button>
  ),
  description: 'Wraps over several lines and buries the topic',
},
```

#### Brand Icon Buttons — groups

Brand-icon buttons usually appear as a set of options. Give every button in the set the same
`brand-size` so icons and labels line up.

```tsx
{
  type: 'correct',
  title: 'Correct: One size per group',
  content: (
    <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
      <ds-button color="brand-purple" brand-icon="/assets/images/brand-icons/electric-car-ins-purple.svg">Car</ds-button>
      <ds-button color="brand-purple" brand-icon="/assets/images/brand-icons/ecosystem-home-purple.svg">Home</ds-button>
      <ds-button color="brand-purple" brand-icon="/assets/images/brand-icons/camper-purple.svg">Camper</ds-button>
    </div>
  ),
  description: 'Equal icon sizes read as one set of equal options',
},
{
  type: 'incorrect',
  title: 'Incorrect: Mixed sizes in one group',
  content: (
    <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
      <ds-button color="brand-purple" brand-icon="/assets/images/brand-icons/electric-car-ins-purple.svg" brand-size="lg">Car</ds-button>
      <ds-button color="brand-purple" brand-icon="/assets/images/brand-icons/ecosystem-home-purple.svg">Home</ds-button>
      <ds-button color="brand-purple" brand-icon="/assets/images/brand-icons/camper-purple.svg">Camper</ds-button>
    </div>
  ),
  description: 'One large icon suggests a hierarchy the options do not have',
},
```

### Anatomy (`ComponentParts`)

Verbatim from the Figma legend (`anatomy:` above): A `native`, B `icon`, C `label`, D `spinner`.
`ComponentParts` binds to `ds-button`'s `@part` data, whose JSDoc covers every `ds-button` (incl.
`icon-right`); these four descriptions are for a brand-icon-specific parts list, if the docs agent
adds one.

### Findings routed elsewhere

- **a11y-expert:** brand illustration should stay decorative (the label carries the name); confirm
  `ds-brand-icon` inside `ds-button` is hidden from assistive tech — not verified here, no a11y claim
  made in the copy.
- **Architect (feature, not guideline):** a non-`brand-*` `color` silently gives a purple
  illustration (`button.tsx:427–430`); a dev warning or restricting `color` when `brandIcon` is set
  would make the "color" don't unnecessary.

## Notes

### Known Figma ⇄ code gaps (accepted — `ds-figma-review` must not "repair" these)

1. **Padding tablet+**: static `Button/BrandIcon/Padding/Mobile` (12); tablet value 24 not
   modeled — no `/Device` routing variable (user decision 23.11.2026,
   `docs/CODE_TO_FIGMA_TODOS.md`).
   (The former `size=sm` and `size=sm, loading=true` gaps went with the `sm` size, gate 17.)

Seed this as `## Accepted deviations` in `button-brand-icon.figma-validation.md` at review.

### Visual-test reference

Snapshot `button-brand-icons-states` (desktop + mobile, `test/button.visual.play.ts-snapshots`).

### Build progress (`ds-figma-component-set` → `ds-figma-review` → `ds-figma-copy-me`, 03.12.2026)

Done:

- **`libraryKey`** for every token row (Foundation `Design Tokens`, `variableSetKey`
  `b563ad0f…`); all recorded `variableId`s still match `css-token-lookup.mjs`.
- **Doc frame** `Button Brand Icon Documentation` `7783:2918` cloned from `🗂️ Template / Category`
  into `Core / Actions` › `Documentation Frames` (appended last). Header: kicker `Core / Actions`,
  component `Button Brand Icon`, lead = `brandIcon` JSDoc, `status=review`, `v0.1.0`,
  `03.12.2026`; links Storybook `?path=/story/components-actions-button-variants--brand-icon`
  (no doc-config of its own — the Button `Variants` story, not a `/docs/` id), Toky
  `?filter=button`, GitHub `…/actions/button`.
- **Key-survival test (gate decision 7): PASS**, and again after the migration: set key
  `8193ba29…` / node `6645:2413` unchanged, 0 of the 48 kept variant keys changed (default
  variant `6643:1056` key `8be24e1f…`).
- **Default variant** `6643:1056` approved (gate decision 9).
- **Playground swap (gate decision 10):** `7052:2643`, `7044:8769` (`size=sm, brand size=lg`,
  purple, default) and `7052:2642`, `7044:8776` (`size=lg, brand size=lg`, purple, active) swapped
  to `size=base, brand size=lg` (same color / state; label overrides kept) before the delete →
  now `size=lg`. All 9 instances of the set in the file resolve.
- **Fan-out (in place):** 96 `size=sm|lg` variants deleted; the 48 kept renamed (`brand size` →
  `size`, `loading=false` added); 12 disabled variants' glyph `level 1–3` fills →
  `BrandIcon/Color/Disabled/Level1–3`; label `letterSpacing` bound to `🔗 Alias/🔤 Text/LetterSpacing/Heading`
  on all 60 (gate decision 11); 12 `loading=true` variants (cloned from the disabled ones,
  `state=default`, `disabled=false`): `brand-icon` hidden, `Spinner` instance (`size=base`,
  `show label` off, master `6195:249`) inserted in its place, rescaled to 80 / 40 / 176, logo fill
  `Button/Color/Disabled/Base/Text`. Axes `size` base · sm · lg › `color` × `state` default · hover
  · active + `disabled` + `loading` = **60 variants**.
- **Layout:** stack `6646:1621` (renamed `ButtonBrandIcon`, `sub-label` removed — family of one)
  moved from Button's `Sets` into this frame's `Sets` `7783:2928`; template stacks `Primary` /
  `Inverted` and the `review` frame deleted. Fixed grid 12 × 5, cell 236 × 265, set 1180 × 3180;
  lanes `size` (3 + 3 brackets) › `color` (12); column labels `default · hover · active · disabled ·
loading`; dividers 4 col + 11 row. Reactions 36 (12 rows × 3).
- **Variations:** no `show` boolean → placeholder section `7783:2923` deleted.
- **Review:** `button-brand-icon.figma-validation.md` — `pass` after 2 repair iterations.
- **Copy me:** section `7783:2922`, instance `7813:2612` of the default variant, no overrides.

- **Anatomy (03.12.2026, awaiting human confirmation):** section `7783:2924` filled — instances
  `7817:2363` (default) + `7817:2370` (loading), markers A–D (`marker-D` `7817:2383`), legend 4 items
  (`D · spinner` `7817:2388`); `diagram-area` height 203. Letters / text in `anatomy:` above.

- **Anatomy approved** (gate 12, incl. C marker off the label centre).
- **Measurements (03.12.2026, `ds-figma-measurements`, gates 13, 15, 16):** section `7783:2925`. Drawing
  (`stage` `I7783:2925;2192:7515;2192:5066;7783:3098;2192:7499;7783:3104`, 656 × 478, title
  `Drawing — base · brand-purple`): `ButtonBrandIcon` `7878:2357` (default variant, x 274–382,
  centre 328) with ① 80px icon overlay + top dimension, ③ 12px insets ×4 + dimensions (left / right
  below, top / bottom right), ④ 8px gap hatch + right dimension, ⑥ 4px radius top-left, ⑦
  `16 / 700 / 1.3` text box + leader left; `ButtonBrandIcon (loading)` `7878:2365` (centre 328,
  caption `Loading`) with ② 80px spinner overlay + top dimension. Sizes table rows 1–7 (row 5 Border width `2` ×3, table only, `7955:2395`), columns
  `base · sm · lg`, sm cells `40*`, padding `M 12 · T 24`, token names in the cell layer names;
  footnote `Border width: in the fill colour.` (gate 16) and `* Figma only`. Behavior: `7878:2661`, label
  `Insurance for electric cars` at 160 px (wraps to 2 lines), caption `Hug ↔ (wide: Fill) · Wraps`.
  Template examples, `padding-clip` and `<caption>` prototype removed; no overlaps (screenshot).

- **Measurements approved** by the user (03.12.2026); header `review-status` `I7783:2919;2389:15014`
  → `status=approved` (read back).

- **`sm` removed (03.12.2026, gate 17):** 0 instances of `size=sm` in the file (none to swap); the
  20 `size=sm` variants deleted → **40 variants**; set key `8193ba29…` / node `6645:2413` unchanged.
  Grid relaid 8 × 5 (set 1180 × 2120): `lg` rows moved up 1060, `divider-row-8–11`, lane label
  `sm`, `bracket-3` and the last 4 color labels deleted, `lg` label to y 1639; reactions 24 (8 rows
  × 3). Measurements: `sm` column (header + 7 cells) and footnote line
  `* Figma only: …` removed. Copy me / Anatomy use `size=base`, unaffected. Review Run 4 `pass`,
  0 repairs. Header `status=approved` kept.

- **Axis renamed `size` → `brand size` (03.12.2026, gate 18):** `editComponentProperty` on set
  `6645:2413` — set key `8193ba29…` and all 40 variant keys unchanged (default `6643:1056`
  `8be24e1f…`); 19 / 19 instances in the file (Copy me, Anatomy, Measurements, playground) resolve
  to the same variants with the same values. Lane label `6646:1626` → `brand size`, lane
  `6646:1625` → `lane-brand size` (62 wide, brackets x 70, `lane-color` x 92, `Row Labels` 168).
  No other doc-frame text names the axis (Measurements `Sizes` title and row names are property
  names). Review Run 5 `pass`, 0 repairs.

Open: guideline copy
placement (documentation-engineer). Cross-file consumers of the deleted `size=sm|lg` variants
can't be listed → library publish note (also the 20 `size=sm` variants, gate 17).

### History

- **23.11.2026:** built as the third set of `button.figma.md` (144 variants, `size` × `brand size`
  × `color`). That file's "Brand icon — Phase 2 proposal" holds the original design record.
- **Code follow-up closed:** the 23.11 follow-up "disabled brand-icon button keeps the colored
  icon" is fixed in code — `disabled` is passed to the nested `ds-brand-icon` (`button.tsx:574`,
  test `button.component.play.ts:169–182`). The disabled variants rebind to
  `BrandIcon/Color/Disabled/Level1–3` in this rebuild.
- **Loading now included:** the 23.11 exclusion ("spinner and brand icon together, no real use")
  is stale — the spinner replaces the brand icon at the same footprint and the label stays
  (`button.tsx:557–572`, `button.style.scss:182–193`, test `button.component.play.ts:185`).
- **03.12.2026:** split into this file (brief gate decisions 1–8).
- **03.12.2026:** `size=sm` removed to match code `brandSize` (unset | lg) — 60 → 40 variants (brief gate 17).
- **03.12.2026:** variant property `size` renamed `brand size` to match code `brandSize` and the docs; keys unchanged (brief gate 18).
