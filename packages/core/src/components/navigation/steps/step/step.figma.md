# step → Figma mapping

Sub-component of `ds-steps` (owner `../steps/steps.figma.md`, contained in the owner's `step` slot).
Plan: `docs/plans/components/ds-steps-figma-plan.md` (gate Q1–Q11 approved 07.12.2026). Sets in build
order: `Step` → `StepVertical`. Token ids, library keys and measurements live in the owner's file
(`tokens:`, `measurements:`); this file lists only what the Step layers bind.

```yaml
owner: ../steps/steps.figma.md
sets:
  - name: Step # 75 variants (5 cols × filled 3 × color 5), stack 8387:2647, cell 232 × 93
    axes: [filled, color] # + component-state columns default · disabled · done · invalid · selected
    figmaComponentKey: cb5ab4206c0e7bbb8dfa7761ba0024863d5ed850
    figmaMasterNodeId: '8386:3348'
    defaultVariantNodeId: '8378:2643' # the approved default, top-left cell, first layer
    propertyKeys: {
        label: 'label#8386:0',
        show label: 'show label#8386:1',
        show connector in: 'show connector in#8386:2',
        show connector out: 'show connector out#8386:3',
      } # re-keyed by combineAsVariants
  - name: StepVertical # 25 variants (5 cols × color 5), stack 8388:2761, cell 232 × 80
    axes: [color]
    figmaComponentKey: ee8b1a09056edfe05a717e1b2de1c607a127950c
    figmaMasterNodeId: '8388:2750'
    defaultVariantNodeId: '8388:2650'
    propertyKeys: { label: 'label#8388:0', show label: 'show label#8388:26' }
figmaPage: Core / Navigation # page 6354:1379
figmaDocFrameNodeId: '8376:2619' # owner's "Steps Documentation"
checkpoints:
  defaultVariant: approved # human, 07.12.2026 — node 8378:2643, incl. the connector model (two 80px halves at the 200px master width, rounded circle-side corners, circle stays centred when a half is hidden), the 200px master width and the single-line label with ellipsis
  fullSet: approved # 07.12.2026 — Step 75, StepVertical 25 — PENDING human approval (owner's frame)
  review: blocked # 07.12.2026 — step.figma-validation.md: 0 fails; the `show label=false` variation has no snapshot

props:
  - {
      name: disabled,
      type: boolean,
      default: false,
      figmaProperty: disabled,
      figmaPropertyType: component-state column,
      interactive: false,
    }
  - { name: done, type: boolean, default: false, figmaProperty: done, figmaPropertyType: component-state column } # circle content = IconCheck glyph
  - { name: invalid, type: boolean, default: false, figmaProperty: invalid, figmaPropertyType: component-state column } # circle content = fixed "!" text
  - {
      name: selected,
      type: boolean,
      default: false,
      drivenBy: 'ds-steps.value (panels) / aria-current link (navigation)',
      figmaProperty: selected,
      figmaPropertyType: component-state column,
    } # @internal
  - {
      name: '[is-filled]',
      type: boolean,
      drivenBy: 'ds-steps activeIndex (index > 0 && index < activeIndex)',
      figmaProperty: filled,
      figmaPropertyType: variant,
      figmaOptions: [none, in, both],
    } # gate Q2: Figma-only 3-value model of the two connector halves
  - { name: vertical, type: boolean, drivenBy: ds-steps.vertical, figmaPropertyType: top-level-split } # Step / StepVertical (gate Q1)
  - {
      name: '[color]',
      type: enum,
      drivenBy: ds-steps.color,
      figmaProperty: color,
      figmaPropertyType: variant,
      figmaOptions: [default, purple, green, red, yellow],
    } # inherited custom props (steps.host.scss:91-113)
  - {
      name: label,
      type: string,
      default: "''",
      consumerAuthored: true,
      figmaProperty: label,
      figmaPropertyType: text,
      node: label,
      figmaDefault: Label,
    }
  - { name: '[show label]', figmaProperty: show label, figmaPropertyType: boolean, default: true } # gate Q5 — deviates from code default '' on purpose (a label-less step has no visible name)
  - { name: '[show connector in]', figmaProperty: show connector in, figmaPropertyType: boolean, default: true } # first step: false (no incoming line)
  - { name: '[show connector out]', figmaProperty: show connector out, figmaPropertyType: boolean, default: true } # last visible step: false (code .is-last / :last-of-type)
  - {
      name: index,
      type: number,
      drivenBy: ds-steps,
      figmaPropertyType: excluded,
      note: 'circle number is generated text: plain text node `number`, no property (gate Q6); slot fill overrides digits',
    }
  - {
      name: last,
      type: boolean,
      drivenBy: ds-steps,
      figmaPropertyType: excluded,
      note: '@internal; represented by show connector out=false',
    }
  - {
      name: navigation,
      type: boolean,
      drivenBy: ds-steps,
      figmaPropertyType: excluded,
      note: 'gate Q7: renders like panels mode after F4',
    }
  - { name: hidden, type: boolean, figmaPropertyType: excluded, note: 'display none — remove the instance' }
  - { name: '[excluded]', figmaPropertyType: excluded, props: [name, activeIndex, dsStepSelect] }

states: none # step.host.scss has no :hover / :active; focus ignored (PHASE-2)
componentStates:
  order: [disabled, done, invalid, selected] # prop declaration order; columns after `default`
  combinations: 'none built — selected+done = done, selected+invalid = invalid (same tokens); done+invalid not offered (gate Q3)'

nested:
  - childTag: ds-icon
    relation: fixed glyph # step.tsx:161 <ds-icon name="check">; no swap property (fixed icon, plan §1)
    figmaComponent: IconCheck # glyph library COMPONENT 6162:268 on Core / Media › Icon glyphs, nested directly (content-selection-and-mitigations.md)
    figmaComponentKey: 282d3a14c16c137bc49d0f0f99b6bbb03b913ede
    size: 'Icon/Size/Base 16 (13:1599); mobile Icon/Size/SM 14 — behavior card only'
    colorSource: '--mod-icon-color = Steps/Circle/Done/Color/Text (13:3163), done column only'
    note: 'no icon.figma.md exists in the repo; key read from the Figma file 07.12.2026'

anatomy-parts: # owner anatomy B1–B3; part= verified in step.tsx render (circle 297/317, label 320, connector 302/324)
  circle: 'FRAME circle'
  label: 'TEXT label'
  connector: "RECTANGLE connector in connector-out (connector-in holds the previous step's half)"

figmaStructure: # Step default variant as built 07.12.2026 (8378:2643); fan-out per `fanOut`. done: `number` removed, IconCheck instance `icon` in the circle; invalid: `number` renamed `invalid`, text "!"
  vertical: 'StepVertical: COMPONENT horizontal auto-layout, counter-axis center, itemSpacing Steps/Step/Gap/Vertical, padding top/bottom Steps/Step/Padding/Y, width FIXED 200, no fill; circle cloned from the matching Step variant (same bindings) + label (FILL, textAutoResize HEIGHT, left-aligned, no truncation: code white-space normal)'
  component: 'COMPONENT Step: vertical auto-layout, counter-axis center, itemSpacing Steps/Step/Gap/Base, width FIXED 200 (instances FILL in the Steps slot), height HUG, no fill'
  top: 'FRAME top: horizontal auto-layout, FILL × HUG, counter-axis center, itemSpacing Steps/Connector/Gap; children connector-in · circle · connector-out'
  zones: 'FRAME connector-in / connector-out: no fill, FILL width, HUG height; each holds RECTANGLE connector (FILL width, height Steps/Connector/Height, fill Connector/Color/Base). Radius Steps/Connector/Radius on the circle-side corners only (in: TR/BR, out: TL/BL). show connector in/out bind the RECTANGLE visible, so the zone keeps its width and the circle stays centred'
  circle: 'FRAME circle: auto-layout centre/centre, width/height Steps/Circle/Size/Base, 4 corner radii Steps/Circle/Radius, fill Steps/Circle/Default/Color/Background'
  number: 'TEXT number "1": Steps/Step/Typo/Base family/style/size bound, letterSpacing ← Alias/Text/LetterSpacing/Heading, lineHeight 130% literal, fill Circle/Default/Color/Text'
  label: 'TEXT label "Label": same typo, fill Steps/Step/Color/Base, FILL width, centred, textAutoResize HEIGHT, truncation ENDING maxLines 1 (code nowrap + ellipsis); refs characters ← label, visible ← show label'
  connectorLength: 'out-half(i) + in-half(i+1) = code connector(i): at 200 wide, 80 + 80 = 200 − 32 − 2×4 (measured 339.2 at 379.2 wide = 379.2 − 32 − 8)'
  fanOut: 'filled=in → in-half fill Connector/Color/Filled; both → both halves; color≠base → base halves + circle default/disabled fill → Steps/Color/<c>; done → circle fill Done/Background, IconCheck 16 fill Done/Text, label Step/Color/Done; invalid → "!" text Invalid/Text, fill Invalid/Background, label Step/Color/Invalid; selected → Selected/*, label Step/Color/Selected; disabled → circle Disabled/* + layer opacity Circle/Disabled/Opacity, label Step/Color/Disabled + opacity Step/Opacity/Disabled'
```
