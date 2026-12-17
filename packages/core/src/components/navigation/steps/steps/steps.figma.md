# steps → Figma mapping

Plan: `docs/plans/components/ds-steps-figma-plan.md` (gate decisions Q1–Q11 approved by the human
07.12.2026). a11y contract: `docs/plans/components/ds-steps-a11y-plan.md`. Family: owner `ds-steps`,
contained sub-components `ds-step` (`../step/step.figma.md`) and `ds-step-panel`
(`../step-panel/step-panel.figma.md`). Build order: `StepPanel` → `Step` → `StepVertical` → `Steps` →
`StepsVertical`. All five sets built 07.12.2026 (fan-out stretch); waiting for the human's frame approval.

```yaml
sets: # filled in by ds-figma-component-set
  - name: Steps # 5 variants (color), stack 8388:3255; default 'color=default'; master 600 wide (3 × the 200px Step)
    axes: [color]
    figmaComponentKey: 90aff2c3228e2cc7b1ce5df496ba8c413ddbc569
    figmaMasterNodeId: '8388:3119'
    propertyKeys:
      { step: 'step#8388:52', step panels: 'step panels#8388:58', show step panels: 'show step panels#8388:64' }
  - name: StepsVertical # 5 variants (color), stack 8388:3335; parent line = RECTANGLE `line` in `steplist` (absolute x 15 / y 16 / bottom 16, constraints STRETCH, width Connector/Height, fill Connector/Color/Base or Steps/Color/<c>)
    axes: [color]
    figmaComponentKey: 9bbf390fc3e7bbfa1e53d3c6809e447cdca68aa1
    figmaMasterNodeId: '8388:3254'
    propertyKeys:
      { step: 'step#8388:70', step panels: 'step panels#8388:76', show step panels: 'show step panels#8388:82' }
figmaPage: Core / Navigation # page 6354:1379
figmaDocFrameNodeId: '8376:2619' # "Steps Documentation", appended last to Documentation Frames 6354:1382 (after Pagination Documentation 6354:1383), cloned from template 2758:160 on 07.12.2026
# Sets frame 8376:2629, stacks in build order: StepPanel 8385:2619, Step 8387:2647, StepVertical 8388:2761, Steps 8388:3255, StepsVertical 8388:3335. Template stacks Primary 8376:2630 / Inverted 8376:2701 removed 07.12.2026 after the fan-out. Component Sets / body hug the 3160px Steps stacks.
header: # set 07.12.2026: status=review, v0.2.0, 07.12.2026
  lead: 'Steps coordinates ds-step and ds-step-panel children into an accessible stepped interface, supporting panels and navigation variants.' # steps.tsx JSDoc lead
  links:
    storybook: https://helvetia-design.vercel.app/?path=/docs/components-navigation-steps-steps--steps # STEPS_DOC_CONFIG.tabs[0].storyId
    toky: https://helvetia-toky.vercel.app?filter=steps # 🧩 Component/Steps/*
    github: https://github.com/helvetia-design/system/tree/main/packages/core/src/components/navigation/steps
checkpoints:
  mapping: done # 07.12.2026 — every CSS var has a variable id and a published DS - Foundation key; triage has no "ask" rows (gate Q9/Q10 already decided the responsive rows)
  defaultVariant: approved # human, 07.12.2026 — Step default 8378:2643, incl. the connector model (two 80px halves at the 200px master width, rounded circle-side corners, circle stays centred when a half is hidden), the 200px master width and the single-line label with ellipsis
  fullSet: approved # 07.12.2026 — StepPanel 1, Step 75, StepVertical 25, Steps 5, StepsVertical 5; Variations filled; template stacks removed. StepVertical / Steps / StepsVertical / StepPanel first variants not shown on their own (one stretch, Radio precedent) — PENDING human approval of all sets + header + Variations
  review: blocked # 07.12.2026 — steps / step / step-panel .figma-validation.md: 0 Figma fails, 0 repairs; not verified: Step variation `show label=false` (no snapshot) and the `colors` snapshot (baseline 1a4617878 predates F4 1874d7c23, needs /update-screenshots)
  copyMe: approved # 07.12.2026 — Section 8376:2623 › Preview slot: one Steps default instance 8392:2871 (600 × 193), 0 overrides; template Component removed — PENDING human approval
  anatomy: approved # 07.12.2026 repair 2 — Section 8376:2625: diagram-area 656 × 325; `Steps` (8394:2935) moved to x 42 / y 74; `Step (vertical)` (8394:2940) x 448, B2 x 501. Panel placeholder text "Content of step 1" (8404:3443, Baloise Create Text Regular 14, fill bound to 🔗 Alias/🔤 Text/Color/Grey from DS - Foundation) placed in the diagram instance StepPanel `content` slot only — masters untouched. Dashed outlines (stroke Purple/3): outline-A 8402:3436 = steplist +6 (396 × 73), outline-B 8402:3438 = first Step +2, outline-C 8402:3434 = panel inset 16px (352 × 110), 12px below A. Marker A on the left (leader hidden, horizontal leader-A 8404:3441 bound to Purple/3); B, B1, B3 from top; B2 on vertical Step label; C from below (leader-C 8402:3440). Screenshot check: six markers on six distinct elements, no overlaps. Legend unchanged (6 items, JSDoc verbatim) — AWAITING human approval
  measurements: approved # 07.12.2026 — Section 8376:2626: drawing 656 × 532 (Steps 540 wide at 88,70; StepsVertical 220 wide, show step panels=false, at 110,343, caption Vertical; Step done=true at 450,343, caption Done), markers 1–10, no pill overlaps (read back); sizes table 10 rows, one column `Steps`; behavior 3 columns (Fill ↔ · Truncates, Fill ↔ · Wraps, Mobile per Q9: circle Circle/Size/SM, number Typo/SM FontSize, show label=false) — PENDING human approval; docs/component-status.md Figma cell not set yet (after approval)

anatomy: # @part tags match part= in render(): steplist steps.tsx:304/317; circle step.tsx:297/317, label 320, connector 302/324. Text = JSDoc verbatim
  - letter: A
    part: steplist
    description: 'The row of ds-step children (a column when `vertical`). It is the `tablist` in panels mode, and the list inside the `nav` landmark in navigation mode.'
  - letter: B
    subComponent: ds-step
    part: Step (ds-step)
    description: 'Step is one item in a ds-steps list: a circle with the step number or a status mark, an optional label, and the connector line to the next step.'
  - letter: B1
    part: circle
    description: 'The round marker that shows the step number, a check mark when `done`, or an exclamation mark when `invalid`.'
  - letter: B2
    part: label
    description: "The step's text below the circle, or beside it when vertical. It comes from the `label` prop."
  - letter: B3
    part: connector
    description: 'The line from this step to the next one. It fills once this step is before the active step. In vertical layout ds-steps draws one continuous line instead.'
  - letter: C
    subComponent: ds-step-panel
    part: Step panel (ds-step-panel)
    description: 'Step Panel displays the content area associated with a ds-step, visible when its controlling step is selected.'

props:
  - { name: vertical, type: boolean, default: false, figmaPropertyType: top-level-split } # Steps / StepsVertical (gate Q1); pre-sets every Step instance's split
  - {
      name: color,
      type: enum,
      options: [purple, green, red, yellow],
      default: '(unset)',
      figmaProperty: color,
      figmaPropertyType: variant,
      figmaOptions: [default, purple, green, red, yellow],
    } # pre-sets every slotted Step's color
  - { name: value, type: string, figmaPropertyType: excluded, note: 'the selected state of the slotted Step instances' }
  - { name: label, type: string, figmaPropertyType: excluded, note: 'nav aria-label only, not rendered' }
  - { name: '[show step panels]', figmaProperty: show step panels, figmaPropertyType: boolean, default: true } # false = navigation mode (gate Q7/Q8)
  - { name: '[excluded]', figmaPropertyType: excluded, props: [dsChange] }

states: none

nested:
  - {
      childTag: ds-step,
      childMappingFile: ../step/step.figma.md,
      subComponent: true,
      relation: contained,
      figmaComponentKey: cb5ab4206c0e7bbb8dfa7761ba0024863d5ed850,
    } # Step set; StepsVertical instantiates StepVertical ee8b1a09056edfe05a717e1b2de1c607a127950c
  - {
      childTag: ds-step-panel,
      childMappingFile: ../step-panel/step-panel.figma.md,
      subComponent: true,
      relation: contained,
      figmaComponentKey: b2a8f8c0a564ef5a9c9bb886e3faa8111a904d94,
    }
  - {
      childTag: ds-icon,
      relation: 'fixed glyph inside ds-step (done)',
      figmaComponent: IconCheck,
      figmaComponentKey: 282d3a14c16c137bc49d0f0f99b6bbb03b913ede,
    } # 6162:268, Core / Media › Icon glyphs; no icon.figma.md in the repo

slots:
  - codeSlot: step
    figmaSlot: step
    preferred: [Step] # StepsVertical prefers StepVertical
    defaultFill: '3 × Step, labels Step 1/2/3, digits 1/2/3. #1 selected, filled=in, show connector in=false; #2 default filled=none; #3 default filled=none, show connector out=false. Instances pre-set to the variant color'
  - codeSlot: ''
    figmaSlot: step panels
    preferred: [StepPanel]
    defaultFill: '1 × StepPanel (the selected one)'
    showProperty: show step panels # default true

variations:
  figmaSectionNodeId: '8376:2624'
  sets:
    - {
        set: Step,
        previewNodeId: 'I8376:2624;2192:7515;2192:5066;8376:2775',
        entries:
          [{ caption: 'show label=false', props: { show label: false }, snapshot: missing, nodeId: '8390:2906' }],
      }
    - {
        set: Steps,
        previewNodeId: '8390:2876',
        entries:
          [
            {
              caption: 'show step panels=false',
              props: { show step panels: false },
              snapshot: 'navigation (steps.visual.html)',
              nodeId: '8390:2916',
            },
          ],
      }
  # missing snapshots (plan §3): label-less step, color in panels mode, vertical + color — test-engineer before review

tokens: # ids from css-token-lookup.mjs (07.12.2026); libraryKey = DS - Foundation `Design Tokens` (variableSetKey b563ad0f28e332283dfe9f2cd63bb13bcc7cc7a0), read via teamLibrary. All published.
  - {
      cssVar: --ds-steps-circle-size-base,
      figmaVariable: '🧩 Component/Steps/Circle/Size/Base',
      variableId: 'VariableID:13:3170',
      libraryKey: 80ca4746c26864d0af520f55ca91234b39864be8,
      binds: 'circle.width/height',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-circle-size-sm,
      figmaVariable: '🧩 Component/Steps/Circle/Size/SM',
      variableId: 'VariableID:13:3171',
      libraryKey: 4fa6345900ba26af37db33d7e3281efb324ce84f,
      binds: 'not drawn: mobile, behavior card (Q9)',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-circle-radius,
      figmaVariable: '🧩 Component/Steps/Circle/Radius',
      variableId: 'VariableID:13:3158',
      libraryKey: a9e0e27a8659863374552119502585c695a7f8bd,
      binds: 'circle 4 corner radii',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-circle-default-color-background,
      figmaVariable: '🧩 Component/Steps/Circle/Default/Color/Background',
      variableId: 'VariableID:13:3160',
      libraryKey: 3234f29662be4c92a310b40ed498b49aa1a85860,
      binds: 'circle.fill @ default (color=default)',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-circle-default-color-text,
      figmaVariable: '🧩 Component/Steps/Circle/Default/Color/Text',
      variableId: 'VariableID:13:3159',
      libraryKey: 15578152c830949316e1e7910189ac3a9fce9449,
      binds: 'number.fill @ default',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-circle-selected-color-background,
      figmaVariable: '🧩 Component/Steps/Circle/Selected/Color/Background',
      variableId: 'VariableID:13:3162',
      libraryKey: ef0bebe6250e10f641014c60a918fc6bf8fb4361,
      binds: 'circle.fill @ selected',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-circle-selected-color-text,
      figmaVariable: '🧩 Component/Steps/Circle/Selected/Color/Text',
      variableId: 'VariableID:13:3161',
      libraryKey: 33465db1fe2610d837082be9b7188175562b14fe,
      binds: 'number.fill @ selected',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-circle-done-color-background,
      figmaVariable: '🧩 Component/Steps/Circle/Done/Color/Background',
      variableId: 'VariableID:13:3164',
      libraryKey: 3dcd237ebeba71626a7508a3b55007f17bc65902,
      binds: 'circle.fill @ done',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-circle-done-color-text,
      figmaVariable: '🧩 Component/Steps/Circle/Done/Color/Text',
      variableId: 'VariableID:13:3163',
      libraryKey: 751a7db0826d8de7b5f7f758f763e0df82aba794,
      binds: 'IconCheck vector fill @ done (--mod-icon-color)',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-circle-invalid-color-background,
      figmaVariable: '🧩 Component/Steps/Circle/Invalid/Color/Background',
      variableId: 'VariableID:13:3169',
      libraryKey: 707eaadd052f9f910cad4ee45dedc6a7522cef96,
      binds: 'circle.fill @ invalid',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-circle-invalid-color-text,
      figmaVariable: '🧩 Component/Steps/Circle/Invalid/Color/Text',
      variableId: 'VariableID:13:3168',
      libraryKey: 8826e31a2317aa3ca931dc8ababcbb83c67dd0f3,
      binds: '"!" text fill @ invalid',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-circle-disabled-color-background,
      figmaVariable: '🧩 Component/Steps/Circle/Disabled/Color/Background',
      variableId: 'VariableID:13:3166',
      libraryKey: f737f78ea98b5d6020bcb814a9f03c81a13a5ccd,
      binds: 'circle.fill @ disabled (color=default)',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-circle-disabled-color-text,
      figmaVariable: '🧩 Component/Steps/Circle/Disabled/Color/Text',
      variableId: 'VariableID:13:3167',
      libraryKey: 41a2110f8059b19445c067e19d9b5ebaa7cf6a61,
      binds: 'number.fill @ disabled',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-circle-disabled-opacity,
      figmaVariable: '🧩 Component/Steps/Circle/Disabled/Opacity',
      variableId: 'VariableID:13:3165',
      libraryKey: 068053b7607397cf345b010c3d91b3635669f396,
      binds: 'circle.opacity @ disabled',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-color-purple,
      figmaVariable: '🧩 Component/Steps/Color/Purple',
      variableId: 'VariableID:13:3154',
      libraryKey: 5c1fc37dc7a04a1d9195df32f73be86a80199807,
      binds: 'color=purple: circle default/disabled fill, base connector halves, StepsVertical line',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-color-green,
      figmaVariable: '🧩 Component/Steps/Color/Green',
      variableId: 'VariableID:13:3155',
      libraryKey: f54dcb9b12f93eb71cf794209de12c9c8de82528,
      binds: 'color=green (same layers)',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-color-red,
      figmaVariable: '🧩 Component/Steps/Color/Red',
      variableId: 'VariableID:13:3156',
      libraryKey: 2b01872bf8bf4a55ccd5ea4e8b46c43015519577,
      binds: 'color=red (same layers)',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-color-yellow,
      figmaVariable: '🧩 Component/Steps/Color/Yellow',
      variableId: 'VariableID:13:3157',
      libraryKey: 867b08bd84ba6e51e2902ea1cca0a433f2856287,
      binds: 'color=yellow (same layers)',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-step-color-base,
      figmaVariable: '🧩 Component/Steps/Step/Color/Base',
      variableId: 'VariableID:13:3132',
      libraryKey: d8a74b66a8a97fa874a795cd34ca27f007287e7c,
      binds: 'label.fill @ default',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-step-color-selected,
      figmaVariable: '🧩 Component/Steps/Step/Color/Selected',
      variableId: 'VariableID:13:3130',
      libraryKey: 19aec4eeac27d2c438e703f99ba25d83ffb58aa2,
      binds: 'label.fill @ selected',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-step-color-done,
      figmaVariable: '🧩 Component/Steps/Step/Color/Done',
      variableId: 'VariableID:13:3134',
      libraryKey: e69abb75f4e53d7280a49a95f5c16ee9769d6621,
      binds: 'label.fill @ done',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-step-color-invalid,
      figmaVariable: '🧩 Component/Steps/Step/Color/Invalid',
      variableId: 'VariableID:13:3129',
      libraryKey: c21e46978fc9ef37cf5f344711d16a376d32f481,
      binds: 'label.fill @ invalid',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-step-color-disabled,
      figmaVariable: '🧩 Component/Steps/Step/Color/Disabled',
      variableId: 'VariableID:13:3133',
      libraryKey: bf1debdef16243af763fe352a44e15a560267191,
      binds: 'label.fill @ disabled',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-step-opacity-disabled,
      figmaVariable: '🧩 Component/Steps/Step/Opacity/Disabled',
      variableId: 'VariableID:13:3149',
      libraryKey: 013b40569f478ced9a064f8765f023533d5fcaa7,
      binds: 'label.opacity @ disabled',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-step-gap-base,
      figmaVariable: '🧩 Component/Steps/Step/Gap/Base',
      variableId: 'VariableID:13:3150',
      libraryKey: f009b9455a9a4b1aab4e27306bb8fc5144c1d6f4,
      binds: 'Step.itemSpacing (circle row → label)',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-step-gap-vertical,
      figmaVariable: '🧩 Component/Steps/Step/Gap/Vertical',
      variableId: 'VariableID:13:3151',
      libraryKey: 502e713ef4941f843189a870ff96031f0341366d,
      binds: 'StepVertical.itemSpacing',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-step-padding-y,
      figmaVariable: '🧩 Component/Steps/Step/Padding/Y',
      variableId: 'VariableID:13:3152',
      libraryKey: f28ab94af0ddb620d2a065d8c1733e27a5b11e74,
      binds: 'StepVertical.paddingTop/Bottom',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-connector-height,
      figmaVariable: '🧩 Component/Steps/Connector/Height',
      variableId: 'VariableID:13:3124',
      libraryKey: c2ea5de56f59c43d2479deb04dfa9f64046bb64d,
      binds: 'connector.height (both halves); StepsVertical line.width',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-connector-gap,
      figmaVariable: '🧩 Component/Steps/Connector/Gap',
      variableId: 'VariableID:13:3125',
      libraryKey: eac856dba59315d4e27c3a3bec4923af45b03027,
      binds: 'top.itemSpacing (circle ↔ halves)',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-connector-radius,
      figmaVariable: '🧩 Component/Steps/Connector/Radius',
      variableId: 'VariableID:13:3126',
      libraryKey: ddf657d0a09bc5c6ccebc6d714ba2c819780fd8a,
      binds: 'connector circle-side corner radii',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-connector-color-base,
      figmaVariable: '🧩 Component/Steps/Connector/Color/Base',
      variableId: 'VariableID:13:3128',
      libraryKey: d49a102b4818a181a2e1942007c0b4d5bf5aa8c6,
      binds: 'connector.fill (unfilled halves, color=default); StepsVertical line',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-connector-color-filled,
      figmaVariable: '🧩 Component/Steps/Connector/Color/Filled',
      variableId: 'VariableID:13:3127',
      libraryKey: 5078e83a86f92645d67178ea27c36e85225b9093,
      binds: 'connector.fill (filled halves)',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-step-color-focus,
      figmaVariable: '🧩 Component/Steps/Step/Color/Focus',
      variableId: 'VariableID:13:3131',
      libraryKey: 0625d3d2526b6c58da2841ef3660ba34ce81abec,
      binds: 'not drawn: focus ignored',
      resolved: true,
    }
  - {
      cssVar: --ds-steps-step-radius-focus,
      figmaVariable: '🧩 Component/Steps/Step/Radius/Focus',
      variableId: 'VariableID:13:3153',
      libraryKey: 0f0d63878da4aa9f82ede1f2a4229e5a7bdc8c99,
      binds: 'not drawn: focus ignored',
      resolved: true,
    }
  - {
      cssVar: --ds-step-panel-padding-y,
      figmaVariable: '🧩 Component/StepPanel/PaddingY',
      variableId: 'VariableID:13:3176',
      libraryKey: 4aae8d5572e8bb138b73a648681e2b838e5cb456,
      binds: 'StepPanel.paddingTop/Bottom',
      resolved: true,
    }
  - {
      cssVar: --ds-step-panel-padding-x,
      figmaVariable: '🧩 Component/StepPanel/PaddingX',
      variableId: 'VariableID:13:3175',
      libraryKey: 00b84a97df1ad14898ba072581cd4b64b4b3dde1,
      binds: 'StepPanel.paddingLeft/Right',
      resolved: true,
    }
  - {
      cssVar: --ds-icon-size-base,
      figmaVariable: '🧩 Component/Icon/Size/Base',
      variableId: 'VariableID:13:1599',
      libraryKey: 7b18d28dd57958612efab1d2fbce0cbee5a01a83,
      binds: 'IconCheck width/height @ done',
      resolved: true,
    }
  - {
      cssVar: --ds-icon-size-sm,
      figmaVariable: '🧩 Component/Icon/Size/SM',
      variableId: 'VariableID:13:1598',
      libraryKey: 674bf60acf63c6ceda62dcb833b7d30fb9c28af2,
      binds: 'not drawn: mobile, behavior card',
      resolved: true,
    }
  - cssVar: --ds-steps-step-typo-base-* # typography, binds: number, "!" and label (family, style, size, letterSpacing bound; lineHeight/decoration/transform literal)
    figmaVariable: '🧩 Component/Steps/Step/Typo/Base/*' # → Heading Level 5
    resolved: true
    parts:
      FontFamily: { variableId: 'VariableID:13:3135', libraryKey: 2430f3fc112f5c818886122c08ba5ba230d1baaf } # Baloise Create Headline
      FontSize: { variableId: 'VariableID:13:3136', libraryKey: 8df0bfe397864ecce7f2c030eeb2964014e5930a } # 16 (→ Device Text Size Base, M/T/D 16)
      FontWeight: { variableId: 'VariableID:13:3137', libraryKey: 2d82870385637fcdf73087f0674ac9a70aa2528b } # Bold, bound as fontStyle
      LineHeight: { variableId: 'VariableID:13:3138', libraryKey: 0e882233842431c7be95c2f2e6241bb002ba3327 } # STRING 130% → literal
      LetterSpacing: { variableId: 'VariableID:13:3139', libraryKey: 6670ad28d7d8b21767651a9c133af84be06f41eb } # STRING, not used — Alias below
      TextDecoration: { variableId: 'VariableID:13:3140', libraryKey: b551c5de2a9fec280a7d6c4f2d75e691faca89f2 } # NONE → literal
      TextTransform: { variableId: 'VariableID:13:3141', libraryKey: 82dc9942aa49443b70b43c0ac11ff39e364ddc8d } # ORIGINAL → literal textCase
  - {
      figmaVariable: '🔗 Alias/🔤 Text/LetterSpacing/Heading',
      variableId: 'VariableID:13:281',
      libraryKey: 824c7b05b0c436b5682f05e5c275d89961d86ed1,
      binds: 'letterSpacing on number / "!" / label (Heading Level 5 → LetterSpacing.Heading)',
      resolved: true,
    }
  - cssVar: --ds-steps-step-typo-sm-* # mobile only, behavior card (Q9)
    figmaVariable: '🧩 Component/Steps/Step/Typo/SM/*'
    resolved: true
    parts: {
        FontSize: { variableId: 'VariableID:13:3143', libraryKey: 49047d78b6bc90040dc19b7f56b51d8d7407f711 },
        LineHeight: { variableId: 'VariableID:13:3145', libraryKey: 135ec731060273b0a9233597cdff9f0780944492 },
      } # 14 (Device Text Size SM, M/T/D 14), 130%
  # Untokenized on purpose: line-height 1 on number / "!" (ds-token-check: intentional) — Figma uses the token's 130% and centres the text in the circle's auto-layout (plan §6)
  # Unused tokens (F14, not bound): Steps/Panel/PaddingX|PaddingY, StepPanel/Padding (STRING)
  # Responsive: no Steps token carries com.helvetia.responsive; Typo/Base FontSize and StepPanel/PaddingY alias Device variables (all modes 16) — the Component variable is bound, no device: entry needed

measurements: # measured 07.12.2026 on the dev server (localhost:4000, steps.visual.html + injected probes; Chrome at 1280 and 375). Every px matches its token.
  options: [] # no size axis
  drawnState: default # circle fill (Surface.Grey) and grey connector show the shape; no ask
  drawnColor: base
  behavior:
    Steps: { width: fill } # 600px wrapper → 600; 0px → 0 (min-width 0); each Step = 1/n (flex 1)
    Step: { width: 'fill (equal share)', overflow: truncate } # 160px wrapper, long label → label 53 wide, scrollWidth 232 (nowrap + ellipsis)
    StepVertical: { width: fill, overflow: wrap }
    mobile: 'circle 24 (Circle/Size/SM), number/! 14 (Typo/SM), check icon 14 (Icon/Size/SM), labels visually hidden in panels mode (kept in vertical + navigation) — card only (Q9)'
    connector: 'drawn length = step width − circle − 2 × gap (measured 339.2 = 379.2 − 32 − 8); fills when the step is before the active step'
    verticalLine: 'StepsVertical line x = circle/2 − line/2 (15 desktop, 11 mobile), top/bottom = circle/2 (16 / 12), width 2 — derived px, not bindable'
  rows:
    - {
        property: Size (circle),
        set: Step,
        kind: size,
        group: fixed,
        show: drawn,
        instance: main,
        source: 'step.host.scss:29-30',
        values: { default: { px: 32, token: 🧩 Component/Steps/Circle/Size/Base } },
      }
    - {
        property: Size (check icon),
        set: Step,
        kind: size,
        group: fixed,
        show: drawn,
        instance: done,
        source: 'icon.host.scss:19-20',
        values: { default: { px: 16, token: 🧩 Component/Icon/Size/Base } },
      } # extra instance `Done`
    - {
        property: Gap (circle → label),
        set: Step,
        kind: spacing,
        group: inner spacing,
        show: drawn,
        instance: main,
        source: 'step.host.scss:88',
        values: { default: { px: 8, token: 🧩 Component/Steps/Step/Gap/Base } },
      } # label margin-top on an inner part, not an outer margin
    - {
        property: Gap (circle → connector),
        set: Step,
        kind: spacing,
        group: inner spacing,
        show: drawn,
        instance: main,
        source: 'step.host.scss:129-130',
        values: { default: { px: 4, token: 🧩 Component/Steps/Connector/Gap } },
      }
    - {
        property: Connector height,
        set: Step,
        kind: shape,
        group: fixed,
        show: drawn,
        instance: main,
        source: 'step.host.scss:131',
        values: { default: { px: 2, token: 🧩 Component/Steps/Connector/Height } },
      }
    - {
        property: Text (number,
        label),
        set: Step,
        kind: typography,
        group: typography,
        show: drawn,
        instance: main,
        source: 'step.host.scss:37,95',
        values:
          { default: { px: '16 / 20.8', token: 🧩 Component/Steps/Step/Typo/Base, modes: { M: 16, T: 16, D: 16 } } },
      } # Q10: one row, a cell per mode
    - {
        property: Gap (circle → label),
        set: StepVertical,
        kind: spacing,
        group: inner spacing,
        show: drawn,
        instance: vertical,
        source: 'step.host.scss:198',
        values: { default: { px: 12, token: 🧩 Component/Steps/Step/Gap/Vertical } },
      }
    - {
        property: Padding Y,
        set: StepVertical,
        kind: spacing,
        group: inner spacing,
        show: drawn,
        instance: vertical,
        source: 'step.host.scss:188',
        values: { default: { px: 8, token: 🧩 Component/Steps/Step/Padding/Y } },
      }
    - {
        property: Line width,
        set: StepsVertical,
        kind: shape,
        group: fixed,
        show: drawn,
        instance: vertical,
        source: 'steps.host.scss:146',
        values: { default: { px: 2, token: 🧩 Component/Steps/Connector/Height } },
      }
    - {
        property: Padding Y,
        set: StepPanel,
        kind: spacing,
        group: context-dependent,
        show: drawn,
        instance: main,
        source: 'step-panel.host.scss:18',
        values: { default: { px: 16, token: 🧩 Component/StepPanel/PaddingY, modes: { M: 16, T: 16, D: 16 } } },
      } # Q10; padding X = 0 (StepPanel/PaddingX) — no marker for a 0 inset, noted in the row
  skipped:
    - { property: Circle radius, reason: 'circle (9999 ≥ half of 32) — the shape says it' }
    - { property: Connector radius, reason: 'pill on a 2px line' }
    - { property: Step / Steps height, group: derived, reason: '60.8 = 32 + 8 + 20.8' }
    - {
        property: Label max-width 100% / host min-width 0,
        group: behavior,
        reason: 'structural, shown as the truncate behavior, no token',
      }
  hitArea: 'the tab is the whole Step host (≥ 98.9 × 24 on mobile, 379 × 60.8 desktop) — not below 24 × 24, no row'
  ask: [] # none
```

## Notes

- **Triage — no "ask" rows.** The only "ask"-type groups (context-dependent, hit area) are settled:
  the responsive rows by gate Q10 (one row, a cell per mode; every mode resolves to the same px), the
  mobile drawing by gate Q9 (desktop only, mobile on the behavior card); the hit area is never below
  24 × 24. Every measured px equals its token (32, 24, 4, 8, 12, 8, 2, 16 / 0, icon 16 / 14, type 16 /
  14 at 130%).
- **No `icon.figma.md` in the repo.** The nested glyph key (`IconCheck` 282d3a14…) was read from the
  Figma file (Core / Media › Icon glyphs 6162:268). Icon is in Figma per the orchestrator, so this is
  not treated as a hard stop; the Icon family's mapping file should be written back some day.
- **Measured colors (1280):** default circle rgb(232,232,232) / number navy, label rgb(101,110,168);
  selected and done circles navy; invalid rgb(203,21,1); disabled circle opacity 0.5, label 0.4;
  connector of a step before the active one navy, otherwise rgb(232,232,232). Matches the token table.
- F11 (vertical line never fills) and F14 (unused `Steps/Panel/*` tokens) stay open — Figma mirrors the code.
- `show label` default `true` deviates from the code default `''` (gate Q5).
