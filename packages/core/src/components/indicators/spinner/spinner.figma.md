# spinner → Figma mapping

> **Re-sync in progress (10.12.2026, plan `docs/plans/components/ds-spinner-figma-plan.md`):**
>
> - Default variant `Spinner` / `size=base, label position=right` (`6195:249`): approved by the human 10.12.2026.
> - Fan-out (component sets): done, **awaiting human approval**. Bottom labels CENTER (`6199:327`, `6199:331`, `6199:273`, `6199:277`, `6199:359`, `6199:364`); `progress` rebuilt in place as a 72° ROUND-cap arc from 3 o'clock, clockwise, in all 8 circle variants (`6199:334`, `6199:337`, `6199:340`, `6199:343`, `6199:348`, `6199:353`, `6199:358`, `6199:363`; node ids and bindings kept). Component keys unchanged.
> - Review: `pass`, 0 repairs (`spinner.figma-validation.md` → Re-sync review 10.12.2026). Header LAST UPDATED → 10.12.2026.
> - 👉 Copy me (`6193:552`): checked, unchanged — one `Spinner` default instance, no property overrides. **Awaiting human approval.**
> - 📐 Anatomy (`6193:554`): not regenerated (plan §5/§7: same parts, logo instance).
> - 📏 Measurements (`6193:555`): re-measured on the dev server 10.12.2026, all shown values unchanged; row 5 → `Stroke width (circle)`, sm `Thickness/SM · 3`. **Awaiting human approval**; `docs/component-status.md` untouched until then.
>
> **Status: done (18.11.2026)** — Phases 1–8 built and confirmed by the user — rebuild of the Spinner component in the DS Core
> Components file, tokens from the DS Foundation library.

```yaml
sets: # default set first
  - name: Spinner # variation=logo
    figmaComponentKey: 8c6b86b1d794f09808f16b3759bf486e6a1b83b8
    figmaMasterNodeId: '6198:242'
  - name: SpinnerInverted
    figmaComponentKey: 7e4bea555e88f91af5b15cbcdc22195b0113e322
    figmaMasterNodeId: '6199:315'
  - name: SpinnerCircle # variation=circle
    figmaComponentKey: 2f13ce3e2214a1a16224a9de0b7e430676d24aa4
    figmaMasterNodeId: '6199:261'
  - name: SpinnerCircleInverted
    figmaComponentKey: e890a8ec0239d735efea07dfbc89752c5ae688bf
    figmaMasterNodeId: '6199:344'
figmaPage: Core / Indicators
figmaDocFrameNodeId: '6193:548'

anatomy: # DOM order in render(); both @part tags match a part="…" attribute
  - letter: A
    part: inner
    description: 'The spinner animation container element.'
  - letter: B
    part: label
    description: 'The visible label rendered next to the spinner.'

props:
  - name: variation
    type: enum
    options: [logo, circle]
    default: logo
    figmaPropertyType: top-level-split (rule 1) # logo and circle have different layers → Spinner / SpinnerCircle
  - name: inverted
    type: boolean
    default: false
    figmaPropertyType: top-level-split (rule 2) # → …Inverted sets
  - name: size
    type: enum
    options: [sm]
    default: '(unset → MD tokens)'
    figmaProperty: size
    figmaPropertyType: variant
    figmaOptions: [base, sm] # implicit default named `base`
  - name: label
    type: string # code default '' (the Figma default is `default:` below)
    figmaProperty: label
    figmaPropertyType: text
    node: label
    default: Label # property name in sentence case (PHASE-2-PROPOSE.md → Naming); was `Loading` until 23.11.2026
    showBoolean: show label # hasValue(this.label) && <span part="label"> → `show label`, default false
  - name: labelPosition
    type: enum
    options: [right, bottom]
    default: right
    figmaProperty: label position
    figmaPropertyType: variant
    figmaOptions: [right, bottom]
    dependsOn: show label # .is-label-right / .is-label-bottom only apply when a label is set
    labelAlign: { bottom: CENTER, right: LEFT } # spinner.host.scss:175-183 — .label inherits text-align center from the host, .is-label-right .label left (plan 6.4). All 16 variants correct since 10.12.2026 (fan-out set the 6 open bottom variants to CENTER)
  - name: deactivated
    type: boolean
    figmaPropertyType: excluded
    note: 'Stops the animation only — no static visual effect.'
  # Generated: the translated aria-label ("Laden") is not rendered — no property.

states: [] # no pseudo-classes in spinner.host.scss
componentStates: {}

nested: [] # none — the logo glyph and the circle are this component's own shapes

variations:
  figmaSectionNodeId: '6193:553'
  sets:
    - set: Spinner
      previewNodeId: 'I6193:553;2192:7515;2192:5066;6193:767'
      entries:
        - caption: 'show label · right'
          props: { show label: true, label position: right }
          snapshot: spinner-label # <ds-spinner label="Loading..."> (spinner.visual.html:26)
          nodeId: 'I6193:553;2192:7515;2192:5066;6193:767;2192:7499;6199:377'
        - caption: 'show label · bottom'
          props: { show label: true, label position: bottom }
          snapshot: spinner-label # label-position="bottom" (spinner.visual.html:27)
          nodeId: 'I6193:553;2192:7515;2192:5066;6193:767;2192:7499;6199:391'
    - set: SpinnerCircle
      previewNodeId: 'I6193:553;2192:7515;2192:5066;6199:424'
      entries:
        - caption: 'show label · right'
          props: { show label: true, label position: right }
          snapshot: spinner-circle-label # spinner.visual.html:53 (was spinner-circle-variation, renamed)
          nodeId: 'I6193:553;2192:7515;2192:5066;6199:424;2192:7499;6199:436'
        - caption: 'show label · bottom'
          props: { show label: true, label position: bottom }
          snapshot: spinner-circle-label # label-position="bottom" (spinner.visual.html:54)
          nodeId: 'I6193:553;2192:7515;2192:5066;6199:424;2192:7499;6199:452'

tokens: # ids re-resolved from Base.tokens.json (css-token-lookup.mjs) and library keys read from DS - Foundation (variableSetKey b563ad0f…) 10.12.2026
  # logo
  - {
      cssVar: --ds-spinner-logo-size-md,
      figmaVariable: 🧩 Component/Spinner/Logo/Size/MD,
      variableId: 'VariableID:13:2420',
      libraryKey: 6c913729afe3b15c03c024472853f805fddac09a,
      resolved: true,
    } # 64
  - {
      cssVar: --ds-spinner-logo-size-sm,
      figmaVariable: 🧩 Component/Spinner/Logo/Size/SM,
      variableId: 'VariableID:13:2421',
      libraryKey: 60a1ce5bb51479655626d47b21a33ec4cd3ba3b9,
      resolved: true,
    } # 32
  - {
      cssVar: --ds-spinner-logo-color-primary,
      figmaVariable: 🧩 Component/Spinner/Logo/Color/Primary,
      variableId: 'VariableID:13:2423',
      libraryKey: 32e665cfd7c40d8c2fca0ba322c22fb0ffec1a04,
      resolved: true,
    } # read by getColor() in spinner.tsx, not by SCSS
  - {
      cssVar: --ds-spinner-logo-color-inverted,
      figmaVariable: 🧩 Component/Spinner/Logo/Color/Inverted,
      variableId: 'VariableID:13:2422',
      libraryKey: dfef04ab1875804e71c693ab361ddf9423ce9b9c,
      resolved: true,
    }
  - {
      cssVar: --ds-spinner-logo-enabled,
      figmaVariable: 🧩 Component/Spinner/Logo/Enabled,
      variableId: 'VariableID:471:998',
      libraryKey: 0038a0580b4945f48a0e19ccf56af4c6dbbf2493,
      resolved: true,
      bind: false,
    } # NUMBER, scopes [] — read by JS (spinner.tsx logoEnabled), drives structure (0 → circle); doc note only, no axis, no binding (plan Q3)
  # circle
  - {
      cssVar: --ds-spinner-circle-size-md,
      figmaVariable: 🧩 Component/Spinner/Circle/Size/MD,
      variableId: 'VariableID:13:2406',
      libraryKey: bea1d1166cc9e72094eed3ea842729c69b80d723,
      resolved: true,
    } # 24
  - {
      cssVar: --ds-spinner-circle-size-sm,
      figmaVariable: 🧩 Component/Spinner/Circle/Size/SM,
      variableId: 'VariableID:13:2405',
      libraryKey: de6a5838d58da29a1f49db00e5ff6e9cad082888,
      resolved: true,
    } # 16
  - {
      cssVar: --ds-spinner-circle-thickness-md,
      figmaVariable: 🧩 Component/Spinner/Circle/Thickness/MD,
      variableId: 'VariableID:13:2408',
      libraryKey: fffe87c7c274be0350650b02cc79436b7ed27741,
      resolved: true,
    } # 4
  - {
      cssVar: --ds-spinner-circle-thickness-sm,
      figmaVariable: 🧩 Component/Spinner/Circle/Thickness/SM,
      variableId: 'VariableID:13:2407',
      libraryKey: 38172b5c6998cba42b48a702ebca48d697490bda,
      resolved: true,
    } # 3 (= Global/Dimension/Size/3; Figma resolves 3, checked 10.12.2026)
  - {
      cssVar: --ds-spinner-circle-primary-background,
      figmaVariable: 🧩 Component/Spinner/Circle/Primary/Background,
      variableId: 'VariableID:13:2401',
      libraryKey: 0fea3f92ef03958b147ddf027c47f9062d2a4547,
      resolved: true,
    } # ring
  - {
      cssVar: --ds-spinner-circle-primary-progress,
      figmaVariable: 🧩 Component/Spinner/Circle/Primary/Progress,
      variableId: 'VariableID:13:2402',
      libraryKey: 21078a79acdb31536ede12996639fbd10ae400ce,
      resolved: true,
    } # arc
  - {
      cssVar: --ds-spinner-circle-inverted-background,
      figmaVariable: 🧩 Component/Spinner/Circle/Inverted/Background,
      variableId: 'VariableID:13:2403',
      libraryKey: 479e158f7bd2cc8291cf0cc22cf34c968587382b,
      resolved: true,
    } # WhiteAlpha/40
  - {
      cssVar: --ds-spinner-circle-inverted-progress,
      figmaVariable: 🧩 Component/Spinner/Circle/Inverted/Progress,
      variableId: 'VariableID:13:2404',
      libraryKey: 2c61271e614a25d9c1d1b3858a893c62cf72f654,
      resolved: true,
    } # = Text/Color/InvertedPrimary (white); Figma resolves #FFFFFF, checked 10.12.2026
  # --ds-spinner-circle-border-style: removed 09.12.2026 (plan Q6) — deprecated in Base.tokens.json, no longer read by
  # spinner.host.scss; never bound in Figma (STRING, 0 bindings verified on all four sets)
  # not added: --ds-alias-motion-easing-linear (animation easing via --spinner-animation-easing) — cubicBezier,
  # no com.figma.variableId, not bindable; motion is a doc note only
  # label
  - {
      cssVar: --ds-spinner-label-gap,
      figmaVariable: 🧩 Component/Spinner/Label/Gap,
      variableId: 'VariableID:13:2409',
      libraryKey: c4ec8eb7bbdf989f26a6564ee3fd530590501835,
      resolved: true,
    } # 8, label right
  - {
      cssVar: --ds-spinner-label-gap-bottom,
      figmaVariable: 🧩 Component/Spinner/Label/GapBottom,
      variableId: 'VariableID:13:2410',
      libraryKey: 444806bba9ac10bc26a245479d2cb44e7fb679cf,
      resolved: true,
    } # 4, label bottom
  - {
      cssVar: --ds-spinner-label-color-primary,
      figmaVariable: 🧩 Component/Spinner/Label/Color/Primary,
      variableId: 'VariableID:13:2418',
      libraryKey: 07620089b320a62f1ef0b40442d01de66cc720ae,
      resolved: true,
    }
  - {
      cssVar: --ds-spinner-label-color-inverted,
      figmaVariable: 🧩 Component/Spinner/Label/Color/Inverted,
      variableId: 'VariableID:13:2419',
      libraryKey: 9ca35994a06f63315e9dbda3698216c055b54bc3,
      resolved: true,
    }
  # label typography: composite --ds-spinner-label-typo, split by the token sync into seven Foundation variables
  - {
      cssVar: --ds-spinner-label-typo-font-family,
      figmaVariable: 🧩 Component/Spinner/Label/Typo/FontFamily,
      variableId: 'VariableID:13:2411',
      libraryKey: 7526e7223a199ab899cfd26c59b889396fe64862,
      resolved: true,
    } # bound (Figma font name `Baloise Create Text` synced 24.11.2026)
  - {
      cssVar: --ds-spinner-label-typo-font-size,
      figmaVariable: 🧩 Component/Spinner/Label/Typo/FontSize,
      variableId: 'VariableID:13:2412',
      libraryKey: 9aded6eea321de80b59d55f6419c8c7dc9249344,
      resolved: true,
    } # → 📱 Device/🔤 Text/Size/Base/Device (16 on M / T / D)
  - {
      cssVar: --ds-spinner-label-typo-font-weight,
      figmaVariable: 🧩 Component/Spinner/Label/Typo/FontWeight,
      variableId: 'VariableID:13:2413',
      libraryKey: 977bfb3ac14dfa98d838f9d6510b014a5e9a61be,
      resolved: true,
    } # 400
  - {
      cssVar: --ds-spinner-label-typo-line-height,
      figmaVariable: 🧩 Component/Spinner/Label/Typo/LineHeight,
      variableId: 'VariableID:13:2414',
      libraryKey: null,
      resolved: true,
      bind: false,
    } # STRING — applied as a literal (1.5), PHASE-3-BUILD-DEFAULT.md exception; not bound → no key needed
  - {
      cssVar: --ds-spinner-label-typo-letter-spacing,
      figmaVariable: 🧩 Component/Spinner/Label/Typo/LetterSpacing,
      variableId: 'VariableID:13:2415',
      libraryKey: null,
      resolved: true,
      bind: false,
    } # STRING "0%" — applied as a literal
  - {
      cssVar: --ds-spinner-label-typo-text-decoration,
      figmaVariable: 🧩 Component/Spinner/Label/Typo/TextDecoration,
      variableId: 'VariableID:13:2416',
      libraryKey: null,
      resolved: true,
      bind: false,
    } # STRING — literal NONE
  - {
      cssVar: --ds-spinner-label-typo-text-transform,
      figmaVariable: 🧩 Component/Spinner/Label/Typo/TextTransform,
      variableId: 'VariableID:13:2417',
      libraryKey: null,
      resolved: true,
      bind: false,
    } # none — nothing to apply
# No breakpoint mixins → no device: section (the font size routes through Device by alias).

completeness:
  - node: wrapper (component root, per set) # host: flex row / column
    gap: Label/Gap (right) · Label/GapBottom (bottom)
  - node: inner (logo) # Spinner / SpinnerInverted
    width: Logo/Size/MD | SM
    height: Logo/Size/MD | SM (square — user decision 18.11.2026; live 70.5 / 38.5 is inline-SVG empty space)
    glyph fill: Logo/Color/Primary | Inverted
  - node: inner (circle) # SpinnerCircle / SpinnerCircleInverted
    width / height: Circle/Size/MD | SM
    ring stroke: Circle/<Primary|Inverted>/Background, weight Circle/Thickness/MD | SM, stroke align INSIDE (= centred on r = (size − t)/2, the SVG geometry)
    progress arc stroke: Circle/<Primary|Inverted>/Progress, same weight, stroke cap ROUND, arc 72° (20 % of the path, stroke-dasharray 20 80 / pathLength 100) + caps, same centre line as ring, starts at 3 o’clock clockwise (plan 6.1, Q1)
  - node: label (text)
    family: Label/Typo/FontFamily (Baloise Create Text)
    size / weight: Label/Typo/FontSize / FontWeight (fontStyle)
    line-height / letter-spacing / decoration: literal from Label/Typo/* (not bindable)
    color: Label/Color/Primary | Inverted
# No gaps.

measurements: # confirmed by the user 18.11.2026, measured on the dev server. Plan 7.1 edits applied 10.12.2026 (rename, sources, sm stroke, arc skip row); re-measured on the dev server 10.12.2026 (computed styles: logo 64/32, circle 24/16, r 10/6.5, stroke 4/3, dasharray 20 80, cap round, gap 8/4, label 16/400/24px, left on right, center on bottom)
  drawnOption: base
  options: [base, sm]
  # behavior: none (spinner)
  rows:
    - property: Logo width
      kind: size
      group: fixed
      show: drawn
      instance: main # logo, show label on, label right
      source: spinner.host.scss:70
      values:
        base: { px: 64, token: 🧩 Component/Spinner/Logo/Size/MD }
        sm: { px: 32, token: 🧩 Component/Spinner/Logo/Size/SM }
    - property: Circle size (w = h)
      kind: size
      group: fixed
      show: drawn
      instance: circle # structural split → extra instance
      source: spinner.host.scss:82-83
      values:
        base: { px: 24, token: 🧩 Component/Spinner/Circle/Size/MD }
        sm: { px: 16, token: 🧩 Component/Spinner/Circle/Size/SM }
    - property: Gap (label right)
      kind: spacing
      group: inner spacing
      show: drawn
      instance: main
      source: spinner.host.scss:164
      values:
        base: { px: 8, token: 🧩 Component/Spinner/Label/Gap }
        sm: { px: 8, token: 🧩 Component/Spinner/Label/Gap }
    - property: Gap (label bottom)
      kind: spacing
      group: inner spacing
      show: drawn
      instance: label-bottom # other layout → extra instance
      source: spinner.host.scss:171
      values:
        base: { px: 4, token: 🧩 Component/Spinner/Label/GapBottom }
        sm: { px: 4, token: 🧩 Component/Spinner/Label/GapBottom }
    - property: Stroke width (circle) # was Border width (circle) — SVG stroke since 10.12.2026
      kind: shape
      group: fixed
      show: drawn
      instance: circle
      source: spinner.host.scss:91
      values:
        base: { px: 4, token: 🧩 Component/Spinner/Circle/Thickness/MD }
        sm: { px: 3, token: 🧩 Component/Spinner/Circle/Thickness/SM } # was 2; token now Size/3
    - property: Text (label)
      kind: type
      group: typography
      show: drawn
      instance: main
      source: spinner.host.scss:176
      values:
        base:
          {
            px: 16,
            token: 🧩 Component/Spinner/Label/Typo/FontSize,
            weight: 400,
            lineHeight: 1.5,
            family: BaloiseCreateText,
          }
        sm:
          {
            px: 16,
            token: 🧩 Component/Spinner/Label/Typo/FontSize,
            weight: 400,
            lineHeight: 1.5,
            family: BaloiseCreateText,
          }
    - property: Logo height
      kind: size
      group: derived
      show: skip
      reason: 'inline-SVG empty space (3.25 above and below the square logo) — not a spinner value; Figma logo is square (user decision 18.11.2026)'
      values:
        base: { px: 71 } # 70.5 on 18.11.2026; 71 with the `#inner::before` line box (re-measured 10.12.2026)
        sm: { px: 39 } # was 38.5
    - property: Radius (circle)
      kind: shape
      group: fixed
      show: skip
      reason: '50% — a circle (no radius on a circle)'
      values:
        base: { px: 12 }
    - property: Arc length (circle)
      kind: shape
      group: fixed
      show: skip
      reason: '20 % of the path (`stroke-dasharray: 20 80`, `pathLength 100`) + round caps — shape geometry, not a token (plan Q2)'
      values:
        base: { px: 12.6 } # path length on r = 10; + 2 × 2 caps
        sm: { px: 8.2 } # r = 6.5; + 2 × 1.5 caps
    - property: Width (logo, no label)
      kind: size
      group: derived
      show: skip
      reason: 'host is display:flex and fills its container (881 on the test page) — layout, not a spinner value'
      values:
        base: { px: 881.61 }
```

## Notes

- **Logo height (user decision 18.11.2026):** square, width and height bound to `Logo/Size/MD | SM`.
  Live, the Lottie SVG is an inline element in a 64 × 70.5 / 32 × 38.5 box: the square drawing sits
  centered with 3.25px empty space above and below (the same 6.5px at both sizes — not a
  proportion). Possible code follow-up: `display: block` on the SVG.
- **Logo glyph:** traced from the live Lottie frame that matches the visual test snapshot (9
  rotated squares → one unioned vector `logo`, 88.6% of `inner`, centered).
- **Circle on inverted:** arc white (`Text/Color/InvertedPrimary`) on a 40 % white ring (`WhiteAlpha/40`). Was navy and invisible before 10.12.2026.
- **Typography:** the label uses the composite token `🧩 Component/Spinner/Label/Typo`; the token
  sync splits it into seven Foundation variables. Foundation has no text styles.
- **SSR fallback (09.12.2026):** `spinner.tsx` `getColor()` now falls back to the generated
  `DsComponentSpinnerLogoColorPrimary` / `-Inverted` token values (was hardcoded hex). No Figma change.
- **Drift check 09.12.2026:** the header lead and the Spinner / SpinnerInverted set descriptions now
  use the new JSDoc lead ("…as a logo or a circle, in two sizes, with an optional label."). The
  border-style token is dropped from `tokens:` (deprecated, unbound). The new local
  `--spinner-animation-duration` / `-easing` are motion only, with no static Figma value. Open: the
  Foundation variable `🧩 Component/Spinner/Circle/Border/Style` (`VariableID:13:2400`) keeps its old
  description until the next token sync.
- **Label default (23.11.2026):** `Label` (the naming rule) on all four sets, was `Loading`. Found
  by `scripts/check-mapping-coverage.mjs`. The label is hidden by default (`show label` off), so no
  variant changed size. Header LAST UPDATED → 23.11.2026.
- **Re-sync 10.12.2026 (plan gate approved Q1–Q6):**
  - Checks (plan §9): `Circle/Thickness/SM` resolves to 3 in Figma (sm ring and progress weight 3);
    `Circle/Inverted/Progress` resolves to `#FFFFFF`, and the stored paint on the inverted progress is white.
  - Default variant `6195:249` unchanged: logo bound to `Logo/Size/MD` and `Logo/Color/Primary`, gap
    `Label/Gap`, label hidden (`show label` false), LEFT-aligned, typography bound.
  - Circle sets (plan 6.1), done at fan-out: `progress` was the old border-top quarter VECTOR
    (14.14 × 2.93, cap NONE). Its path is now one cubic Bézier arc on r = (S − t)/2 from 3 o'clock,
    clockwise 72°, cap ROUND, align CENTER (base 6.91 × 9.51 at 15.09, 12; sm 4.49 × 6.18 at
    10.01, 8). `ring` is unchanged: an ELLIPSE with stroke align INSIDE. Matches `spinner-circle-sizes` (Desktop).
  - **Brand: logo disabled.** `Logo/Enabled` (number, scopes `[]`) is 1 in Base and 0 in OrangeVacations.
    At 0 the code renders the circle even for `variation="logo"`, so designers on that brand use
    `SpinnerCircle*` only (plan Q3, doc note).
  - **Motion:** a 1.6 s linear rotation loop. Reduced motion slows it rather than stopping it: circle
    6.4 s, logo Lottie at 0.25×. **Forced colors:** ring `GrayText`, arc `CanvasText`, logo `CanvasText`
    (F5). Doc notes only (plan Q4).
