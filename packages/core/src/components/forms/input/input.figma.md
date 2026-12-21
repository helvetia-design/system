# input → Figma mapping

> **Status: mapped (10.12.2026)** — family `ds-input` (owner, family of one). Plan:
> `docs/plans/components/input-figma-plan.md` (Gate 5 approved 10.12.2026: grouping, 80 variants,
> default variant, Open questions 1–8). Tokens re-resolved with `css-token-lookup.mjs`, every
> variable found in DS - Foundation (`Design Tokens`, set key `b563ad0f…`). Measured on the dev
> server (port 4000). Measurement triage applied with the convention's default proposals; no row
> was an "ask". Default variant confirmed (Gate 7). Set, Variations, Copy me, Anatomy and
> Measurements built 10.12.2026; the doc frame awaits approval (gate 10).

```yaml
sets:
  - name: Input
    figmaComponentKey: 933fda7034643aeaa0ebffca16ffb54cd7dfdd16
    figmaMasterNodeId: '8733:3247' # 80 variants, default 8726:2169 (top-left)
figmaPage: Core / Forms
figmaDocFrameNodeId: '8723:2140' # "Input Documentation" in Core / Forms › Documentation Frames
checkpoints:
  default-variant: confirmed # component 8726:2169 (Gate 7, 10.12.2026)
  component-set: built # set 8733:3247 in Sets › Primary, 80 variants, labeled grid 10 × 8, Variations filled — awaiting the doc-frame approval (gate 10); 13.12.2026 Figma-only `show start text`/`start text`/`show end text`/`end text` added (TEXT before each open slot in all 80 variants, hidden by default)
  copy-me: built # Section 8723:2144, one default-variant instance (8738:2340), no property override, FILL width (behavior width: fill) — approved at gate 10 (13.12.2026)
  anatomy: built # Section 8723:2146, two instances: `Input` (show label + show description: A inner, B label, C description, D input, E control) and `Input (slots)` (show start + show end, slots filled with Icon size=base: F start, G end). outline-A (dashed Purple/3, box +4) on inner; A from the left (leader-A), C from below (leader-C). Legend 7 items, @part JSDoc verbatim — approved at gate 10 (13.12.2026)
  measurements: built # Section 8723:2147, drawing (main `Input` all booleans on + slots filled with Icon; extra `Input (invalid)` for rows 2 and 6), 11-row Sizes table (one column `Input`), Behavior (Fill ↔ · Wraps, 220 wide); 10.12.2026 overlap repair after gate-10 review: radius 8 moved to the control's bottom-left corner, gap-4 callouts lengthened so pill 4 sits one row under pill 3, `Input (invalid)` moved 40px below the main markers with its caption under pill 6, stage 385 → 459 tall — approved at gate 10 (13.12.2026)

anatomy: # @part tags in input.tsx:70-76, each matched to a part="…" in render() (field.util.tsx, input.tsx:567). Letters follow the drawing (Phase 7, left to right by dot), 10.12.2026.
  - letter: A
    part: inner
    description: "The field's outer wrapper element."
  - letter: B
    part: label
    description: "The field's label element."
  - letter: C
    part: description
    description: 'The description or invalid-text message element below the control.'
  - letter: D
    part: input
    description: 'The native HTML input element.'
  - letter: E
    part: control
    description: 'The wrapper around the native input and its start/end slots.'
  - letter: F
    part: start
    description: 'The `start` slot element.'
  - letter: G
    part: end
    description: 'The `end` slot element.'

props:
  - name: color
    type: enum
    options: [primary, danger, success, warning]
    default: primary
    figmaProperty: color
    figmaPropertyType: variant
    figmaOptions: [primary, danger, success, warning] # code default first, then INPUT_COLORS order
    note: 'danger and invalid=true render the same `is-danger` look (field.util.tsx:42) — both kept (Gate 5, Q1), overlap written into the set description.'
  - name: value # value vs placeholder: one part, two props → two nodes, each with its own color token
    type: string
    figmaProperty: value
    figmaPropertyType: text
    node: value
    default: Value
    shownWhen: filled=true
    note: 'The `suffix` prop is part of this text (Gate 5, Q4). value and placeholder sit in the FILL, clipping auto-layout FRAME `text` inside `control`, both auto width: a long text is clipped, never wrapped (code: text-overflow clip). Built 21.12.2026, Figma comment 2047359250.'
  - name: placeholder
    type: string
    figmaProperty: placeholder
    figmaPropertyType: text
    node: placeholder
    default: Placeholder
    shownWhen: filled=false
  - name: '(filled)'
    figmaProperty: filled
    figmaPropertyType: variant
    figmaOptions: ['false', 'true'] # false = placeholder node, true = value node (plan §2)
  - name: label
    type: string # code default ''
    figmaProperty: label
    figmaPropertyType: text
    node: label
    default: Label
    showBoolean: show label # `props.label && <label part="label">` (field.util.tsx:61). Default true since 21.12.2026 (Figma comment 2047360970): an input without a label is the exception, so Copy me and the top-left variant show it — a deliberate exception to "default = no props set"
  - name: required
    type: boolean
    default: true
    figmaProperty: optional
    figmaPropertyType: boolean # bound to the generated " (optional)" node's visible; optional = required=false (field.util.tsx:69)
    figmaDefault: false
    node: optional
  - name: description
    type: string
    figmaProperty: description
    figmaPropertyType: text
    node: description
    default: Description
    showBoolean: show description # default true since 21.12.2026; binds only to the description frame (invalid=false). The frame has minHeight 18, so an emptied description keeps the line code reserves (field.util.tsx:86); show description=false is the bare input (no label, no description)
  - name: invalidText
    type: string
    figmaProperty: invalid text
    figmaPropertyType: text
    node: invalid text
    default: Invalid text
    shownWhen: invalid=true # with the IconAlert glyph (Gate 5, Q3)
  - name: invalid
    type: boolean
    default: false
    figmaProperty: invalid
    figmaPropertyType: component state (interactive)
  - name: loading
    type: boolean
    default: false
    figmaProperty: loading
    figmaPropertyType: component state (interactive)
  - name: disabled
    type: boolean
    default: false
    figmaProperty: disabled
    figmaPropertyType: component state (blocked) # true only with state=default
  - name: '[excluded]'
    figmaPropertyType: excluded
    props:
      [
        type,
        accept,
        autocapitalize,
        autocomplete,
        autocorrect,
        autofocus,
        debounce,
        pattern,
        allowedKeyPress,
        spellcheck,
        readonly,
        inputmode,
        mask,
        max,
        min,
        maxLength,
        minLength,
        multiple,
        name,
        autoInvalidOff,
        suffix,
      ]
    note: 'No static visual effect (plan §2); suffix is part of the `value` text (Gate 5, Q4).'
  # Figma-only (13.12.2026, UX feedback: faster text in the start/end slots) — no code prop. "text OR slot" with the existing show start / show end.
  # Same pattern as the accordion's `show text`/`text`. TEXT nodes styled like `value` (same typography + color bindings per variant), no padding, HUG width.
  - name: show start text
    figmaOnly: true
    figmaProperty: show start text
    figmaPropertyType: boolean
    default: false
    node: TEXT `start text` (visible) # in control, directly before the `start` SLOT
  - name: start text # Figma-only convenience for plain text (e.g. "CHF") in the code `start` slot
    figmaOnly: true
    figmaProperty: start text
    figmaPropertyType: text
    node: TEXT `start text` (characters)
    default: Start text
  - name: show end text
    figmaOnly: true
    figmaProperty: show end text
    figmaPropertyType: boolean
    default: false
    node: TEXT `end text` (visible) # in control, directly before the `end` SLOT
  - name: end text # Figma-only convenience for plain text (e.g. "kg") in the code `end` slot
    figmaOnly: true
    figmaProperty: end text
    figmaPropertyType: text
    node: TEXT `end text` (characters)
    default: End text
  # `reserve description` (Figma-only spacer, 14.12.2026) removed 21.12.2026 (Figma comment 2047361561): the
  # description frame's minHeight 18 keeps the empty line instead, with show description on by default.

states:
  figmaProperty: state
  options: [default, hover, active] # focus ignored (user decision 19.11.2026)
  sources:
    hover: ':hover / .is-hovered on #container (form.mixin.scss:66-71)'
    active: ':active / .is-pressed on #container (form.mixin.scss:74-78)'
componentStates:
  disabled:
    {
      figmaProperty: disabled,
      options: ['false', 'true'],
      interactive: false,
      source: ':host(.is-disabled) pointer-events none (input.host.scss:116-123)',
    }
  invalid:
    {
      figmaProperty: invalid,
      options: ['false', 'true'],
      interactive: true,
      source: 'is-danger swaps border + description color only; hover/active border stays danger (input.host.scss:86-91)',
    }
  loading:
    {
      figmaProperty: loading,
      options: ['false', 'true'],
      interactive: true,
      source: 'adds ds-spinner in #container, no hover gate (field.util.tsx:83)',
    }

nested:
  - childTag: ds-spinner
    childMappingFile: ../../indicators/spinner/spinner.figma.md
    set: SpinnerCircle
    figmaComponentKey: 2f13ce3e2214a1a16224a9de0b7e430676d24aa4
    invertedSet: SpinnerCircleInverted
    invertedFigmaComponentKey: e890a8ec0239d735efea07dfbc89752c5ae688bf # used on disabled=true (inverted={disabled}, Gate 5, Q7)
    preset: { size: sm } # field.util.tsx:83
    visibleWhen: loading=true
    position: last in control # after end slot
  - childTag: ds-icon
    childMappingFile: ../../media/icon/icon.figma.md
    glyph: IconAlert # glyph library frame 6161:234 (Core / Media)
    figmaComponentKey: ac1618e4a578bf1b0d78e9c187b3c9cd28a76e6d # IconAlert, node 6162:229
    iconSlot: false # fixed icon (name="alert", field.util.tsx:90): nested directly, no INSTANCE_SWAP
    visibleWhen: invalid=true
    size: '16 px — ds-icon default size (Icon/Size/Base); measured 16 × 16'
    colorSource:
      default: 'Form/<color>/Color/Description (--icon-color: var(--_form-description-color), form.mixin.scss:163)'
      invalid: '🧩 Component/Form/Danger/Color/Description'

slots:
  - codeSlot: start
    figmaSlot: start
    part: control
    position: first (after the Figma-only TEXT `start text`)
    content: open
    preferred: [Icon]
    defaultFill: 'empty; for plain text use the sibling TEXT `start text` before the slot instead (Figma-only `show start text` / `start text`, 13.12.2026)'
    showProperty: show start # default false
    figmaPropertyKey: null
    showPropertyKey: null
  - codeSlot: end
    figmaSlot: end
    part: control
    position: after value / placeholder and the Figma-only TEXT `end text`, before the spinner
    content: open
    preferred: [Icon]
    defaultFill: 'empty; for plain text use the sibling TEXT `end text` before the slot instead (Figma-only `show end text` / `end text`, 13.12.2026)'
    showProperty: show end # default false
    figmaPropertyKey: null
    showPropertyKey: null
# `label`, `description`, `invalid-text` slots only override text props → covered by the text properties.

variations:
  figmaSectionNodeId: '8723:2145'
  sets:
    - set: Input
      previewNodeId: 'I8723:2145;2192:7515;2192:5066;8723:2296'
      entries: # rebuilt 21.12.2026: show label / show description default true, so only the false-default booleans plus their opposite case
        - caption: 'optional'
          props: { optional: true }
          snapshot: input-basic
          nodeId: '9196:3412'
        - caption: 'show start'
          props: { show start: true }
          snapshot: input-slots # case added 13.12.2026; baseline pending /ds-test-screenshots
          nodeId: '8733:3443'
        - caption: 'show end'
          props: { show end: true }
          snapshot: input-slots # case added 13.12.2026; baseline pending /ds-test-screenshots
          nodeId: '8733:3452'
        - caption: 'all on'
          props: { optional: true, show start: true, show end: true }
          snapshot: input-slots # case added 13.12.2026; baseline pending /ds-test-screenshots
          nodeId: '8733:3461'
        - caption: 'no label · no description'
          props: { show label: false, show description: false }
          snapshot: missing # the bare input: no visual case without label and description
          nodeId: '9196:3452'

# Every variable below exists in DS - Foundation › Design Tokens (variableSetKey b563ad0f28e332283dfe9f2cd63bb13bcc7cc7a0),
# checked 10.12.2026 by exact name. variableId = Base.tokens.json com.figma.variableId (css-token-lookup.mjs).
tokens:
  # layout
  - {
      cssVar: --ds-form-field-gap,
      figmaVariable: '🧩 Component/Form/Field/Gap',
      variableId: 'VariableID:13:1645',
      libraryKey: bbc25b7717dfa2d3c1de07ee2de740a0f6ee66b4,
      resolved: true,
    } # 4
  - {
      cssVar: --ds-form-description-gap,
      figmaVariable: '🧩 Component/Form/Description/Gap',
      variableId: 'VariableID:13:1646',
      libraryKey: d2af1c6926779d601aeae8110f6772b57a30493e,
      resolved: true,
    } # 4
  - {
      cssVar: --ds-form-container-gap,
      figmaVariable: '🧩 Component/Form/Container/Gap',
      variableId: 'VariableID:13:1648',
      libraryKey: e4a969369be63119bccb5ddd79927dc06162a3e0,
      resolved: true,
    } # 4
  - {
      cssVar: --ds-form-container-padding-x,
      figmaVariable: '🧩 Component/Form/Container/PaddingX',
      variableId: 'VariableID:13:1649',
      libraryKey: 3c005414f39bbca913d608ba2396eb1f304ae799,
      resolved: true,
    } # 8
  - {
      cssVar: --ds-form-container-min-height,
      figmaVariable: '🧩 Component/Form/Container/MinHeight',
      variableId: 'VariableID:13:1651',
      libraryKey: 71e0ce1cb844e03086b30db39b703c0a13cc1949,
      resolved: true,
    } # 48
  - {
      cssVar: --ds-form-container-radius,
      figmaVariable: '🧩 Component/Form/Container/Radius',
      variableId: 'VariableID:13:1647',
      libraryKey: 285645498c3a72671a63d87386441b56a99fed04,
      resolved: true,
    } # 4
  # container background
  - {
      cssVar: --ds-form-default-container-background,
      figmaVariable: '🧩 Component/Form/Default/Container/Background',
      variableId: 'VariableID:13:1655',
      libraryKey: 09fd8cb17a7d27ccd6705496f8cd1e54a7a0a94c,
      resolved: true,
    }
  - {
      cssVar: --ds-form-hover-container-background,
      figmaVariable: '🧩 Component/Form/Hover/Container/Background',
      variableId: 'VariableID:13:1684',
      libraryKey: e6222e9743060575486bad315cac6ee78e45a81f,
      resolved: true,
    }
  - {
      cssVar: --ds-form-active-container-background,
      figmaVariable: '🧩 Component/Form/Active/Container/Background',
      variableId: 'VariableID:13:1688',
      libraryKey: 875b1935ad1b28aa6a422f2070f4a8cb2fd1e7cf,
      resolved: true,
    }
  - {
      cssVar: --ds-form-disabled-container-background,
      figmaVariable: '🧩 Component/Form/Disabled/Container/Background',
      variableId: 'VariableID:13:1708',
      libraryKey: ccd0c1791e94c0c53b5bc1ebe97978f95f868a09,
      resolved: true,
    }
  # container border (composite → BorderColor / BorderWidth bound; BorderStyle STRING = solid, the Figma stroke default)
  - cssVar: --ds-form-default-container-border
    figmaVariable: '🧩 Component/Form/Default/Container/Border/*'
    variableId: { color: 'VariableID:13:1652', width: 'VariableID:13:1653', style: 'VariableID:13:1654' }
    libraryKey:
      {
        color: 38dfcf8598119db0f5ffa6a451cd4d3e7eb62371,
        width: c8a121b18609d7e97d4943d6f0ca7812e1426945,
        style: 9a61965e6d8576f520cd5daf12d3f30319d17fd9,
      }
    resolved: true
  - cssVar: --ds-form-hover-container-border
    figmaVariable: '🧩 Component/Form/Hover/Container/Border/*'
    variableId: { color: 'VariableID:13:1681', width: 'VariableID:13:1682', style: 'VariableID:13:1683' }
    libraryKey:
      {
        color: 61dafa7fa92d1937204f943df8b755e94a585497,
        width: e4dc429a27da5b56735d0d8c096f34d0710962e7,
        style: 8c5be7efc1ee54430f177b56730b8fc8201297b9,
      }
    resolved: true
  - cssVar: --ds-form-active-container-border
    figmaVariable: '🧩 Component/Form/Active/Container/Border/*'
    variableId: { color: 'VariableID:13:1685', width: 'VariableID:13:1686', style: 'VariableID:13:1687' }
    libraryKey:
      {
        color: a36b6deae06d6966af62cf6cfc234ae1ef27ee7b,
        width: 4bc78fb33a63ef65c6ba74faac309fd5667ce56f,
        style: 51475da8d3bb164fdd6f5ae50a29eaff8e194d94,
      }
    resolved: true
  - cssVar: --ds-form-danger-container-border
    figmaVariable: '🧩 Component/Form/Danger/Container/Border/*'
    variableId: { color: 'VariableID:13:1701', width: 'VariableID:13:1702', style: 'VariableID:13:1703' }
    libraryKey:
      {
        color: 5d0d2758d430f3d44da9a0bf878cf5ec9444e995,
        width: 6f90b953ef4044dda7502ebd2103662265119e88,
        style: b8b1729b6b89de3ad05aa7c0d0b2dca7d2c3b74e,
      }
    resolved: true
  - cssVar: --ds-form-success-container-border
    figmaVariable: '🧩 Component/Form/Success/Container/Border/*'
    variableId: { color: 'VariableID:13:1693', width: 'VariableID:13:1694', style: 'VariableID:13:1695' }
    libraryKey:
      {
        color: 929bc5bf1dabc8c35c1e27ec8e1c2c112436d19b,
        width: 31641cf60b4e3640ddaffae0e36b716d7b29a72f,
        style: bb4b5952c16ff301340fae41c8cd399bc41b310d,
      }
    resolved: true
  - cssVar: --ds-form-warning-container-border
    figmaVariable: '🧩 Component/Form/Warning/Container/Border/*'
    variableId: { color: 'VariableID:13:1697', width: 'VariableID:13:1698', style: 'VariableID:13:1699' }
    libraryKey:
      {
        color: f639b07b06b1c30975f55e8eeba3c81c398e0047,
        width: 225dde8fd1d729da52d19fbdc810d2d420b3e3e1,
        style: 6b0dd6ec0bbaf3cd7d91ffd08a8a3af39c08edfb,
      }
    resolved: true
  - cssVar: --ds-form-disabled-container-border
    figmaVariable: '🧩 Component/Form/Disabled/Container/Border/*'
    variableId: { color: 'VariableID:13:1705', width: 'VariableID:13:1706', style: 'VariableID:13:1707' }
    libraryKey:
      {
        color: 1ff6676a9a3fe5ef1cc1b7859761a237109f8ed4,
        width: 94a7d516822b47c96ea6edb323c720d74c8610bc,
        style: 0261b934b82e0e93d3e7d7b46cf9bd6db7efe9a7,
      }
    resolved: true
  # label
  - {
      cssVar: --ds-form-default-color-label,
      figmaVariable: '🧩 Component/Form/Default/Color/Label',
      variableId: 'VariableID:13:1679',
      libraryKey: 1a655d5c4284339856c1c2744c330298f9ad268c,
      resolved: true,
    }
  - {
      cssVar: --ds-form-disabled-color-label,
      figmaVariable: '🧩 Component/Form/Disabled/Color/Label',
      variableId: 'VariableID:13:1732',
      libraryKey: 2ca8f1d65d9befd33bb953edaee68266b56c3a57,
      resolved: true,
    }
  - cssVar: --ds-form-default-label-typo
    figmaVariable: '🧩 Component/Form/Default/Label/Typo/*' # FontSize → 📱 Device/🔤 Text/Size/SM (14 on M/T/D)
    variableId:
      {
        fontFamily: 'VariableID:13:1656',
        fontSize: 'VariableID:13:1657',
        fontWeight: 'VariableID:13:1658',
        lineHeight: 'VariableID:13:1659',
        letterSpacing: 'VariableID:13:1660',
        textDecoration: 'VariableID:13:1661',
        textTransform: 'VariableID:13:1662',
      }
    libraryKey:
      {
        fontFamily: 4b46b83a8189baa8c77e1cf96e6f32a8a22e93bf,
        fontSize: d13c10c1baa4b0f1801a6d4f7ec24fe3b2529640,
        fontWeight: e1f99afc48d95eb828caca2bb1d403595ec8e323,
        lineHeight: e06919832333552fee76511096648a88c723be74,
        letterSpacing: cc3312bee841337f2f0a8eef8fa22f139f5794b3,
        textDecoration: 8d39d6cb09bfa729401bf60d04ae13425935a061,
        textTransform: e7de719bd243fda6ca101cae53fac27d7676e38f,
      }
    resolved: true
  - cssVar: --ds-form-disabled-label-typo
    figmaVariable: '🧩 Component/Form/Disabled/Label/Typo/*'
    variableId:
      {
        fontFamily: 'VariableID:13:1709',
        fontSize: 'VariableID:13:1710',
        fontWeight: 'VariableID:13:1711',
        lineHeight: 'VariableID:13:1712',
        letterSpacing: 'VariableID:13:1713',
        textDecoration: 'VariableID:13:1714',
        textTransform: 'VariableID:13:1715',
      }
    libraryKey:
      {
        fontFamily: 257fc303e23b3b37f5a5eafefe6704b17e4162e9,
        fontSize: 01c2e5c81166913d9fadbe6cd1a3b56e4dc3b14f,
        fontWeight: 927ffa94bcb40054e05f7c657307daeb77824517,
        lineHeight: 08e1ddd08c9cdb1dd3fc262b24220f0a173d0ed2,
        letterSpacing: 4abc1de32e7e4d575ded8a5c9679d84b64c338af,
        textDecoration: 63d8a70577ba61dd7ed38e9b19c54d3c5b8c691c,
        textTransform: f69234c24c7ec8798b17a463f1b39987931db2e9,
      }
    resolved: true
  # control (native input)
  - {
      cssVar: --ds-form-default-control-color-value,
      figmaVariable: '🧩 Component/Form/Default/Control/Color/Value',
      variableId: 'VariableID:13:1670',
      libraryKey: 8e4af429b7f16e8f414c16603b22bd8252d608d3,
      resolved: true,
    }
  - {
      cssVar: --ds-form-default-control-color-placeholder,
      figmaVariable: '🧩 Component/Form/Default/Control/Color/Placeholder',
      variableId: 'VariableID:13:1671',
      libraryKey: a54e1786e2c093150f2a37ae3ba0fdc64722e7c5,
      resolved: true,
    }
  - {
      cssVar: --ds-form-disabled-control-color-value,
      figmaVariable: '🧩 Component/Form/Disabled/Control/Color/Value',
      variableId: 'VariableID:13:1723',
      libraryKey: a7bec2debeace01a51c31ed5ec8e6ae1c0984cdf,
      resolved: true,
    }
  - {
      cssVar: --ds-form-disabled-control-color-placeholder,
      figmaVariable: '🧩 Component/Form/Disabled/Control/Color/Placeholder',
      variableId: 'VariableID:13:1724',
      libraryKey: 4c4f3f21988003f8aab417ef64c0b7a2272c6a5c,
      resolved: true,
    }
  - cssVar: --ds-form-default-control-typo
    figmaVariable: '🧩 Component/Form/Default/Control/Typo/*' # FontSize → 📱 Device/🔤 Text/Size/Base (16 on M/T/D)
    variableId:
      {
        fontFamily: 'VariableID:13:1663',
        fontSize: 'VariableID:13:1664',
        fontWeight: 'VariableID:13:1665',
        lineHeight: 'VariableID:13:1666',
        letterSpacing: 'VariableID:13:1667',
        textDecoration: 'VariableID:13:1668',
        textTransform: 'VariableID:13:1669',
      }
    libraryKey:
      {
        fontFamily: dc588225a7962c83b906036498250198abc9e5c6,
        fontSize: ec6692f2d9f5aa7aa13fecd59045b10250829dd5,
        fontWeight: 11b1fab9fc4d3367482bad2bf0775b72d0a8e489,
        lineHeight: 4d4720bcc5f029bff4767f8e035a37b485e63ad5,
        letterSpacing: 6390724417848c63b727b3e3e4104d68722dc82f,
        textDecoration: 2d7779339646c0d6b1fa729dc688a637534bf21f,
        textTransform: 5ca410b9243aa34a0ec22cd666921535e60a103d,
      }
    resolved: true
  - cssVar: --ds-form-disabled-control-typo
    figmaVariable: '🧩 Component/Form/Disabled/Control/Typo/*'
    variableId:
      {
        fontFamily: 'VariableID:13:1716',
        fontSize: 'VariableID:13:1717',
        fontWeight: 'VariableID:13:1718',
        lineHeight: 'VariableID:13:1719',
        letterSpacing: 'VariableID:13:1720',
        textDecoration: 'VariableID:13:1721',
        textTransform: 'VariableID:13:1722',
      }
    libraryKey:
      {
        fontFamily: 17ba39653052e66355c1229db46a279343a21bdc,
        fontSize: 2745ef3b4cffbcb9f2f486363173dd7c0453a09c,
        fontWeight: 1392f9ab859d1a4d66107135204518aad96c9c19,
        lineHeight: 05432478ff482b9405b60c6f89d010628cf7a9d6,
        letterSpacing: dbeb4527e23007a2ef75cbb040045d96ca14ac75,
        textDecoration: f1925acfbfed90223cbf94c990c0df61f4cb38c1,
        textTransform: d8038ad33f533e32122afd40e19dc65b27898a08,
      }
    resolved: true
  # description
  - {
      cssVar: --ds-form-default-color-description,
      figmaVariable: '🧩 Component/Form/Default/Color/Description',
      variableId: 'VariableID:13:1680',
      libraryKey: 0426fa015147630f46b91dc06393ea0d7170ef21,
      resolved: true,
    }
  - {
      cssVar: --ds-form-danger-color-description,
      figmaVariable: '🧩 Component/Form/Danger/Color/Description',
      variableId: 'VariableID:13:1704',
      libraryKey: 99e43c1be4d5b5af622d4994714965ab1678cce9,
      resolved: true,
    }
  - {
      cssVar: --ds-form-success-color-description,
      figmaVariable: '🧩 Component/Form/Success/Color/Description',
      variableId: 'VariableID:13:1696',
      libraryKey: bcbc0ee4afe24b279b052b1f0f21d8b590ebff0a,
      resolved: true,
    }
  - {
      cssVar: --ds-form-warning-color-description,
      figmaVariable: '🧩 Component/Form/Warning/Color/Description',
      variableId: 'VariableID:13:1700',
      libraryKey: defd781caf5bb158a557cce42fdc293500f75dd3,
      resolved: true,
    }
  - {
      cssVar: --ds-form-disabled-color-description,
      figmaVariable: '🧩 Component/Form/Disabled/Color/Description',
      variableId: 'VariableID:13:1733',
      libraryKey: e9347ed84f91d860901674af70a7d60c340ca155,
      resolved: true,
    }
  - cssVar: --ds-form-default-description-typo
    figmaVariable: '🧩 Component/Form/Default/Description/Typo/*' # FontSize → 📱 Device/🔤 Text/Size/XS (12 on M/T/D)
    variableId:
      {
        fontFamily: 'VariableID:13:1672',
        fontSize: 'VariableID:13:1673',
        fontWeight: 'VariableID:13:1674',
        lineHeight: 'VariableID:13:1675',
        letterSpacing: 'VariableID:13:1676',
        textDecoration: 'VariableID:13:1677',
        textTransform: 'VariableID:13:1678',
      }
    libraryKey:
      {
        fontFamily: cb36f41b34dae3e7f258604d4e052ac792141627,
        fontSize: ec6d3abc1d838870f3373a988081350bd2db276f,
        fontWeight: 394eb57527955921ec65598bb63bf68bd2a40341,
        lineHeight: 33e93b155eb3c0872db162ee18eb4b08f50aab8a,
        letterSpacing: 47e590e03ad09d9fa7aed2ea8244c0b307fee510,
        textDecoration: 57574d5b0851c2259d85d8850f0f46f033145fe5,
        textTransform: 63e99d0b86b85c8aa62e8c30f5d2c326352591b4,
      }
    resolved: true
  - cssVar: --ds-form-disabled-description-typo
    figmaVariable: '🧩 Component/Form/Disabled/Description/Typo/*'
    variableId:
      {
        fontFamily: 'VariableID:13:1725',
        fontSize: 'VariableID:13:1726',
        fontWeight: 'VariableID:13:1727',
        lineHeight: 'VariableID:13:1728',
        letterSpacing: 'VariableID:13:1729',
        textDecoration: 'VariableID:13:1730',
        textTransform: 'VariableID:13:1731',
      }
    libraryKey:
      {
        fontFamily: 9727a6034138204056fa80648ae50bdfcc5fbcf1,
        fontSize: 9eba333872a7d6afd8761d4d77b203e32e1c82c9,
        fontWeight: 166382922a48c21bcd1c95fa3073ed096c50de4b,
        lineHeight: 27636d07923c50041f12ddb0cb67da9c00371a21,
        letterSpacing: 62262af596352c3f56b6a2818c570fac765cf685,
        textDecoration: fdc531c5887a024c178f2d0f74b6e1058dbdbcfe,
        textTransform: 3dea6f745c3004ad685f27e5c7df5e5ec44aecc3,
      }
    resolved: true
  # letter spacing: every Form typo token references 🔗 Alias.🔤 Text.LetterSpacing.Text → bind the Alias FLOAT (PHASE-3-BUILD.md step 3)
  - {
      cssVar: --ds-alias-text-letter-spacing-text,
      figmaVariable: '🔗 Alias/🔤 Text/LetterSpacing/Text',
      libraryKey: 71fe2529e3c342556d8860b5a91d676a31ab4ecb,
      resolved: true,
    }
  # representation width, not a token (ds-figma-review 10.12.2026, as radio / accordion):
  - {
      value: 320,
      binds: 'Input variant root width',
      bind: false,
      reason: 'no token: #container is width 100% (fills its container, measurements behavior width: fill); 320 is the measured wrapper width, designers stretch the instance',
    }
  # representation height, not a token (14.12.2026): the description text uses a literal lineHeight 150 % on fontSize 12 (STRING, unbound), so one description line = 18
  - {
      value: 18,
      binds: 'Input description frame minHeight (80 variants; was the description space spacer until 21.12.2026)',
      bind: false,
      reason: 'no token: the description text line height is literal 150 % (not bindable); 12 × 1.5 = 18, same as the description frame height',
    }
  # resolved but intentionally unbound (Plugin API can't bind STRING here): …/Typo/LineHeight, …/Typo/TextDecoration,
  # …/Typo/TextTransform, …/Border/BorderStyle — resolved value applied as a literal (PHASE-3-BUILD.md step 3).
  # not modeled: --ds-form-focus-container-background / -border (focus ignored)

# No device: section — no breakpoint mixin in input.host.scss / form.mixin.scss; the three Device font sizes
# (SM 14, Base 16, XS 12) are equal on M/T/D and are reached through the Component Typo/FontSize aliases.

measurements: # measured 10.12.2026 on http://localhost:4000 (Edge, 320px wrapper, primary, state default); defaults from conventions/measurements.md applied, no "ask" row
  drawnOption: base
  # no drawnColor: primary's border (Default/Container/Border, #E8E8E8) differs from its fill (#FFFFFF) → default color shows the border
  options: [] # no size axis → one column headed `Input`
  behavior:
    width: fill # 600px wrapper → 600; 0px wrapper → 0 (no min width)
    overflow: wrap # label and description wrap (160px: label 63px, description 36px tall); the value text clips (native input scrolls, text-overflow: clip)
  rows:
    - {
        property: Min height,
        set: Input,
        kind: size,
        group: limit,
        show: drawn,
        instance: main,
        source: 'form.mixin.scss:56',
        values: { base: { px: 48, token: '🧩 Component/Form/Container/MinHeight' } },
      } # binds: input line box 26 + border 4 = 30 < 48
    - {
        property: Padding X,
        set: Input,
        kind: spacing,
        group: inner spacing,
        show: drawn,
        instance: main,
        source: 'form.mixin.scss:60',
        values: { base: { px: 8, token: '🧩 Component/Form/Container/PaddingX' } },
      }
    - {
        property: Gap (control),
        set: Input,
        kind: spacing,
        group: inner spacing,
        show: drawn,
        instance: main,
        source: 'form.mixin.scss:57',
        values: { base: { px: 4, token: '🧩 Component/Form/Container/Gap' } },
      } # main instance has show start / show end on
    - {
        property: Gap (field),
        set: Input,
        kind: spacing,
        group: inner spacing,
        show: drawn,
        instance: main,
        source: 'form.mixin.scss:18',
        values: { base: { px: 4, token: '🧩 Component/Form/Field/Gap' } },
      } # label ↔ control ↔ description
    - {
        property: Gap (description),
        set: Input,
        kind: spacing,
        group: inner spacing,
        show: drawn,
        instance: invalid,
        source: 'form.mixin.scss:154',
        values: { base: { px: 4, token: '🧩 Component/Form/Description/Gap' } },
      } # alert glyph ↔ invalid text, only on invalid=true
    - {
        property: Icon size,
        set: Input,
        kind: size,
        group: fixed,
        show: drawn,
        instance: invalid,
        source: 'ds-icon default size (icon.host.scss)',
        values: { base: { px: 16, token: '🧩 Component/Icon/Size/Base' } },
      }
    - {
        property: Border width,
        set: Input,
        kind: shape,
        group: fixed,
        show: drawn,
        instance: main,
        source: 'form.mixin.scss:63',
        values: { base: { px: 2, token: '🧩 Component/Form/Default/Container/Border/BorderWidth' } },
      }
    - {
        property: Radius,
        set: Input,
        kind: shape,
        group: fixed,
        show: drawn,
        instance: main,
        source: 'form.mixin.scss:64',
        values: { base: { px: 4, token: '🧩 Component/Form/Container/Radius' } },
      }
    - {
        property: Text (label),
        set: Input,
        kind: type,
        group: typography,
        show: drawn,
        instance: main,
        source: 'form.mixin.scss:129',
        values:
          {
            base:
              {
                px: 14,
                token: '🧩 Component/Form/Default/Label/Typo',
                weight: 700,
                lineHeight: 21,
                family: Baloise Create Text,
              },
          },
      }
    - {
        property: Text (input),
        set: Input,
        kind: type,
        group: typography,
        show: drawn,
        instance: main,
        source: 'input.mixin.scss:47',
        values:
          {
            base:
              {
                px: 16,
                token: '🧩 Component/Form/Default/Control/Typo',
                weight: 400,
                lineHeight: 24,
                family: Baloise Create Text,
              },
          },
      }
    - {
        property: Text (description),
        set: Input,
        kind: type,
        group: typography,
        show: drawn,
        instance: main,
        source: 'form.mixin.scss:161',
        values:
          {
            base:
              {
                px: 12,
                token: '🧩 Component/Form/Default/Description/Typo',
                weight: 400,
                lineHeight: 18,
                family: Baloise Create Text,
              },
          },
      }
    - {
        property: Height,
        set: Input,
        kind: size,
        group: derived,
        show: skip,
        reason: 'min height + content; Min height already covers it',
        values: { base: { px: 48 } },
      }
    - {
        property: Spinner size,
        set: Input,
        kind: size,
        group: derived,
        show: skip,
        reason: "nested SpinnerCircle size=sm (16), documented on Spinner; the input's SCSS sets no size",
        values: { base: { px: 16 } },
      }
    - {
        property: Input padding,
        set: Input,
        kind: spacing,
        group: derived,
        show: skip,
        reason: 'browser UA default on <input> (1px 2px), no SCSS declaration, no token — see Notes',
        values: { base: { px: 2 } },
      }
    - {
        property: Description min height,
        set: Input,
        kind: size,
        group: derived,
        show: skip,
        reason: 'calc(font-size × line-height) = one line (18); equals the line box, never visible on its own',
        values: { base: { px: 18 } },
      }
```

## Notes

- **Default variant:** `color=primary`, `filled=false`, `state=default`, `invalid=false`,
  `loading=false`, `disabled=false`; `show label` and `show description` on (since 21.12.2026,
  320 × 95), `optional`, `show start`, `show end` off. Code with no label and no description
  renders only `#container` (measured: host 320 × 48) — the Variations entry
  `no label · no description`.
- **Description rendering:** code renders `#description` whenever a label, description,
  invalid text or `invalid` is set (`field.util.tsx:86`) and reserves one line (min height 18).
  Figma: `show description` (default true) shows the description frame, minHeight 18, so an
  emptied description text keeps that line. Replaces the `reserve description` spacer
  (14.12.2026 – 21.12.2026).
- **Finding — UA input padding:** the native `<input>` keeps the browser's default
  `padding: 1px 2px` (no reset in `input.mixin.scss`), so code renders the value / placeholder
  text 2px right of the container padding. Not modeled in Figma (no token, never hardcode);
  candidate for a `ds-fix` (reset the padding or tokenize it).
- **Spinner color on disabled:** `SpinnerCircleInverted` on `disabled=true` columns
  (`inverted={disabled}`, Gate 5 Q7). The grid has no disabled+loading cell, so the inverted
  set is recorded but not placed.
- **Transitions:** no CSS `transition` on the container in `form.mixin.scss`; nothing to note
  for the reactions.
- **Set build (10.12.2026):** rows nest `filled` (2 options) outside `color` (4), per
  `component-set-rendering.md` rule 7 (fewest options outermost). The plan's §3 text says the same,
  but its grid sketch drew `color` outermost. Columns: `state` default · hover · active, then
  `loading`, then `invalid` (each × 3 states), then `disabled`. Cells are 352 × 102.
- **Invalid columns:** the `description` frame is always visible there (no `show description`
  binding). It holds the `icon` (IconAlert, fill Danger/Color/Description), then the `invalid text`
  node (TEXT property `invalid text`, Default/Description typo, Danger color). The `description`
  text node is hidden statically, because code shows the invalid text instead.
- **Loading columns:** `spinner` = SpinnerCircle `size=sm`, last in `control`.
