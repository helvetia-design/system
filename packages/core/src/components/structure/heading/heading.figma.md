# heading → Figma mapping

> **Status (03.12.2026):** tokens resolved, measurements triage confirmed, shadow = option (a) (layer 1
> only, human decision). Default variant approved; fan-out built: `Heading` (32) + `HeadingInverted` (32)
> in doc frame `7730:6888` (cells sized for desktop, 359×136). Awaiting approval of the sets; then
> Phase 4+ (review, Copy me, Anatomy, Measurements). No variations section (no `show` boolean) —
> placeholder deleted.
> Plan: `docs/plans/components/heading-plan.md` · gate: `docs/plans/components/heading-brief.md`.

```yaml
sets: # filled in by ds-figma-component-set — default set first
  - name: Heading
    figmaComponentKey: 655f536123119d4a3f753ac5edb3b861684b98e3
    figmaMasterNodeId: '7751:127'
  - name: HeadingInverted
    figmaComponentKey: 6dd96a64e643c283ed77d68d2b5ca28f6149aab9
    figmaMasterNodeId: '7751:574'
figmaPage: Core / Structure
figmaDocFrameNodeId: '7730:6888'
checkpoints:
  copy-me: confirmed 03.12.2026 (instance of default variant, width Fill, section 7730:6892)
  anatomy: confirmed 03.12.2026 (section 7730:6894, marker A on the heading text, legend A)
  measurements: built 03.12.2026 (section 7730:6895: drawing 3xl in Desktop mode, sizes table 8 options × 1 row, behavior card) — confirmed
  frame: approved by the human 03.12.2026 (`review-status` = `status=approved`)

anatomy: # @part heading ↔ part="heading" (heading.tsx:20 ↔ :190) — match
  - letter: A
    part: heading
    description: 'The heading element that holds the text — h1 to h5, or span/p when level is span or p.'

props:
  - name: visualLevel
    type: enum
    options: [display, display-2, h1, h2, h3, h4, h5, 5xl, 4xl, 3xl, 2xl, xl, lg, md, base]
    default: '(unset → look follows level; level=h1 → 3xl)'
    figmaProperty: visual level
    figmaPropertyType: variant
    figmaOptions: [3xl, base, md, lg, xl, 2xl, 4xl, 5xl] # code default first, then small→large; 15 values collapse to 8 looks (gate Q1/Q2)
    optionDescriptions: # h-alias in the property description (gate Q1)
      3xl: h1 (default — level h1 without visual-level)
      base: h5
      md: no h-alias
      lg: h4
      xl: h3
      2xl: h2
      4xl: display-2
      5xl: display
    description: 'level sets the tag; without visual-level the look follows level (h1→3xl, h2→2xl, h3→xl, h4→lg, h5→base, display-2→4xl, display→5xl).'
  - name: subtitle
    type: boolean
    default: false
    figmaProperty: subtitle
    figmaPropertyType: variant
    figmaOptions: ['false', 'true']
    note: 'Light weight; no light token for lg/md/base (heading.style.scss:173) → those cells = subtitle=false look, kept (gate Q8). Description: "no light weight below xl".'
  - name: shadow
    type: boolean
    default: false
    figmaProperty: shadow
    figmaPropertyType: variant # effect, not visibility → variant, not BOOLEAN (gate Q3a, both sets)
    figmaOptions: ['false', 'true']
  - name: inverted
    type: boolean
    default: false
    figmaPropertyType: top-level-split (rule 2) # → HeadingInverted
  - name: heading # default slot, text-only, inside part="heading"
    type: string
    figmaProperty: heading
    figmaPropertyType: text
    node: heading
    default: Heading
  - name: '[excluded]'
    figmaPropertyType: excluded
    props: [level, autoLevel, noWrap, space]
    note: 'level = semantic tag only (look covered by visual level); autoLevel = runtime fit loop, behavior line; noWrap = behavior line (Wraps / no-wrap: Truncates); space = outer margin (layout). Gate Q4/Q5/Q7.'

states: [] # no pseudo-classes in heading.host.scss / heading.style.scss
componentStates: {}
nested: [] # render is one tag + <slot />
# variations: none — no render-guarded part, no `show …` boolean

tokens: # variableId from Base.tokens.json (css-token-lookup.mjs, 03.12.2026) — all match the plan.
  # Foundation keys (03.12.2026): Color/Primary dc5a89c4…629b · Color/Inverted 5b95378c…97fd · Level/1/FontSize e7044e1d…c4db
  # (aliases 📱 Device/…/3XL/Device — responsive checked) · Level/1/{FontFamily 3f2d20a9…, FontWeight f105d28d…, LineHeight f0afc116…}
  # LetterSpacing: bound Alias 🔗 Alias/🔤 Text/LetterSpacing/Heading (FLOAT, key 824c7b05…); lineHeight literal 130%.
  - { cssVar: --ds-heading-color-primary, figmaVariable: 🧩 Component/Heading/Color/Primary, variableId: 'VariableID:13:893', libraryKey: null, resolved: true }
  - { cssVar: --ds-heading-color-inverted, figmaVariable: 🧩 Component/Heading/Color/Inverted, variableId: 'VariableID:13:894', libraryKey: null, resolved: true }
  - cssVar: --ds-heading-shadow
    figmaVariable: '🧩 Component/Heading/Shadow/{OffsetX,OffsetY,Blur,Spread,Color}'
    variableId: { offsetX: 'VariableID:13:887', offsetY: 'VariableID:13:888', blur: 'VariableID:13:889', spread: 'VariableID:13:890', color: 'VariableID:13:891' }
    libraryKey: null
    resolved: partial
    note: >-
      Token is a 3-layer shadow (Global/Font/Shadow/1: 0 0 4px #000/15%, 0 4px 12px #000/25%, 0 0 80px #000/50%;
      measured identical in the browser). Figma has no multi-layer shadow variable; the sync binds layer 1 only
      (figma-value.mjs:278-293). Open question for the human — see notes.
  - { cssVar: --ds-heading-space, figmaVariable: 🧩 Component/Heading/Space, variableId: 'VariableID:13:892', libraryKey: null, resolved: true, note: 'outer margin, not built' }
  - { cssVar: --ds-heading-emphasis-font-weight, figmaVariable: 🧩 Component/Heading/Emphasis/FontWeight, variableId: 'VariableID:13:986', libraryKey: null, resolved: true, note: 'reference only — inline b/strong' }
  # Typography (composite → family, size, weight, lineHeight, letterSpacing, decoration, transform ids, consecutive)
  - { cssVar: --ds-heading-level-1, figmaVariable: 🧩 Component/Heading/Level/1, variableId: 'VariableID:13:895–901', libraryKey: null, resolved: true } # 3xl
  - { cssVar: --ds-heading-level-light1, figmaVariable: 🧩 Component/Heading/Level/Light1, variableId: 'VariableID:13:937–943', libraryKey: null, resolved: true } # 3xl subtitle
  - { cssVar: --ds-heading-level-5, figmaVariable: 🧩 Component/Heading/Level/5, variableId: 'VariableID:13:923–929', libraryKey: null, resolved: true } # base (both subtitle)
  - { cssVar: --ds-heading-level-md, figmaVariable: 🧩 Component/Heading/Level/Md, variableId: 'VariableID:13:930–936', libraryKey: null, resolved: true } # md (both)
  - { cssVar: --ds-heading-level-4, figmaVariable: 🧩 Component/Heading/Level/4, variableId: 'VariableID:13:916–922', libraryKey: null, resolved: true } # lg (both)
  - { cssVar: --ds-heading-level-3, figmaVariable: 🧩 Component/Heading/Level/3, variableId: 'VariableID:13:909–915', libraryKey: null, resolved: true } # xl
  - { cssVar: --ds-heading-level-light3, figmaVariable: 🧩 Component/Heading/Level/Light3, variableId: 'VariableID:13:944–950', libraryKey: null, resolved: true }
  - { cssVar: --ds-heading-level-2, figmaVariable: 🧩 Component/Heading/Level/2, variableId: 'VariableID:13:902–908', libraryKey: null, resolved: true } # 2xl
  - { cssVar: --ds-heading-level-light2, figmaVariable: 🧩 Component/Heading/Level/Light2, variableId: 'VariableID:13:979–985', libraryKey: null, resolved: true }
  - { cssVar: --ds-heading-level-display2, figmaVariable: 🧩 Component/Heading/Level/Display2, variableId: 'VariableID:13:951–957', libraryKey: null, resolved: true } # 4xl
  - { cssVar: --ds-heading-level-light-display2, figmaVariable: 🧩 Component/Heading/Level/LightDisplay2, variableId: 'VariableID:13:965–971', libraryKey: null, resolved: true }
  - { cssVar: --ds-heading-level-display1, figmaVariable: 🧩 Component/Heading/Level/Display1, variableId: 'VariableID:13:958–964', libraryKey: null, resolved: true } # 5xl
  - { cssVar: --ds-heading-level-light-display1, figmaVariable: 🧩 Component/Heading/Level/LightDisplay1, variableId: 'VariableID:13:972–978', libraryKey: null, resolved: true }
  # Responsive font sizes: Component fontSize aliases 📱 Device/🔤 Text/Size/* (device ids 13:783 Base, 795 MD, 823 LG,
  # 819 XL, 803 2XL, 807 3XL, 811 4XL, 815 5XL). Unverified: that the Foundation library's Component fontSize
  # variables alias the …/Device routing variable (as badge/radio) — check with the library-key lookup.

measurements: # TRIAGE — proposed, NOT yet confirmed by the human. Measured 03.12.2026, dev server :4010,
  # viewports mobile 375 / tablet 800 / desktop 1280. Every measured value = its token (no drift).
  drawnOption: 3xl
  options: [3xl, base, md, lg, xl, 2xl, 4xl, 5xl]
  behavior:
    width: fill # 600px wrapper → 600; display:block
    overflow: wrap # 160px wrapper, long text → wraps (hyphens:auto, overflow-wrap:break-word, text-wrap:balance)
    labels: ['Fill ↔', 'Wraps (no-wrap: Truncates)', 'Shrinks to fit one line (auto-level: down to <level>)']
  rows:
    - property: Text (heading)
      kind: type
      group: typography # + context-dependent (Device font size)
      show: drawn
      instance: main
      source: heading.style.scss:168-170, 254-274 (typo.mod heading-level-<x>)
      common: { family: Baloise Create Headline, lineHeight: 1.3, letterSpacing: 0, weight: '700 (subtitle 300 on 3xl/xl/2xl/4xl/5xl)' }
      values:
        3xl: { px: { mobile: 28, tablet: 40, desktop: 40 }, token: 🧩 Component/Heading/Level/1 }
        base: { px: { mobile: 16, tablet: 16, desktop: 16 }, token: 🧩 Component/Heading/Level/5 }
        md: { px: { mobile: 16, tablet: 18, desktop: 18 }, token: 🧩 Component/Heading/Level/Md }
        lg: { px: { mobile: 18, tablet: 18, desktop: 18 }, token: 🧩 Component/Heading/Level/4 }
        xl: { px: { mobile: 20, tablet: 24, desktop: 24 }, token: 🧩 Component/Heading/Level/3 }
        2xl: { px: { mobile: 24, tablet: 32, desktop: 32 }, token: 🧩 Component/Heading/Level/2 }
        4xl: { px: { mobile: 32, tablet: 48, desktop: 48 }, token: 🧩 Component/Heading/Level/Display2 }
        5xl: { px: { mobile: 48, tablet: 80, desktop: 80 }, token: 🧩 Component/Heading/Level/Display1 }
    - property: Height
      kind: size
      group: derived
      show: skip
      reason: 'line-height 1.3 × font size (one line); no SCSS height'
      values: { 3xl: { px: { mobile: 36.4, tablet: 52, desktop: 52 } } }
    - property: Padding
      kind: spacing
      group: inner spacing
      show: skip
      reason: 'measured 0 on host and #heading — nothing to draw'
      values: { 3xl: { px: 0 } }
    - property: Margin
      kind: spacing
      group: outer margin
      show: skip
      reason: 'space prop → margin on :host, 8px (Device/Space/XS, all modes); 0 by default — layout''s job (gate Q7)'
      values: { 3xl: { px: 8, token: 🧩 Component/Heading/Space } }
    - property: Shadow
      kind: type
      group: fixed
      show: skip
      reason: 'not a measurement kind — Dev Mode shows the bound Heading/Shadow/* variables (tooltip precedent)'
      values: { 3xl: { token: 🧩 Component/Heading/Shadow } }
```

## Notes

- **Shadow (ask before fan-out):** code renders 3 text-shadow layers; Foundation has variables for layer 1 only
  (`0 0 4px #000 15%`). Options: (a) one DROP_SHADOW bound to `Heading/Shadow/*` — lossy, visually much
  weaker than code; (b) layer 1 bound + layers 2–3 hardcoded — breaks "never hardcode"; (c) token-engineer adds
  per-layer variables first. Does not block the default variant (shadow=false).
- Behavior probe: `0px` wrapper wraps per character (no min width); `no-wrap` in 160px → scrollWidth 756 >
  160, ellipsis → truncates.
- Missing snapshot cases (gate Q9, after sign-off): `visual-level="md"`, `inverted subtitle`, `inverted shadow`.
