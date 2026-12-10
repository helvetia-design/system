# item → Figma mapping

> **Status: Phase 3 built, awaiting documentation-frame approval (23.11.2026)** — contained sub-component of `ds-list`. Anatomy, measurements and
> variations live in `../list.figma.md`.
>
> **07.12.2026:** `variant="accordion"` removed from `ds-item` (#441, the use case moved to `ds-accordion`). Mapping cleaned; the
> `ItemAccordion` (`6558:3886`) and `ItemAccordionInverted` (`6560:2893`) sets are still in Figma and must be deleted there.
> Status 07.12.2026: their only uses (the Variations preview, the `List*` slot preferred values) are removed; the two sets
> themselves (stacks `6559:2840` / `6560:2840`) were deleted from Figma (07.12.2026, human-approved).
> Their keys (`c1265a34b0ab56e72e54e246cb861605b1026939`, `bb5f21143d814a2211e36f2652602ed1e9838fb6`) are not in `sets:`.
> Review re-run 07.12.2026: `pass` for Item / ItemInverted; one repair — stray `ON_CLICK` → `link/h1/default` reaction
> removed from `size=base, variant=button, label size=h2, state=hover` (`6551:2561`).
>
> **07.12.2026 (human-approved library change):** the `icon` SLOT of `Item` (`6551:3200`) and `ItemInverted` (`6555:2540`)
> changed from FIXED 16×16 to HUG × HUG on all 240 variants (code: plain `<slot>`, sized by its content). Nothing else
> changed — component keys, property names/keys identical (read back). Verified: default 16px Icon → 16×16 (ListDownload),
> Badge lg → 32×32, not clipped (ListOrdered); the 8 local slot-sizing overrides in ListOrdered removed (inherit now).

```yaml
owner: ../list.figma.md
sets: # filled in by Phase 3 — default set first
  - name: Item
    figmaComponentKey: 153da16d8a1626963119019a39a496adc1568281
    figmaMasterNodeId: '6551:3200'
    axes: [variant, size, label size] # variant props this set has (figma-check-set.mjs)
  - name: ItemInverted # inverted mirror of the owner's split
    figmaComponentKey: e099546db5eca5d3f3cc8670925639559e08d2b7
    figmaMasterNodeId: '6555:2540'
    axes: [variant, size, label size]
figmaPage: Core / Structure
figmaDocFrameNodeId: '6548:2182' # = the owner's "List Documentation" frame

props:
  - name: variant
    type: enum
    options: [default, link, button]
    default: default
    figmaProperty: variant
    figmaPropertyType: variant # default · link · button re-skin the same layers
    figmaOptions: [default, link, button]
  - name: size
    type: enum
    options: [lg]
    default: '(unset → base)'
    drivenBy: ds-list.size # public too, cascades from ds-list
    figmaProperty: size
    figmaPropertyType: variant
    figmaOptions: [base, lg]
  - name: inverted
    type: boolean
    default: false
    drivenBy: ds-list.inverted
    figmaPropertyType: top-level-split (rule 2) # → ItemInverted
  - name: disabled
    type: boolean
    default: false
    figmaProperty: disabled
    figmaPropertyType: component state (blocked) # disabled=true only with state=default; see componentStates
  - name: label
    type: string
    figmaProperty: label
    figmaPropertyType: text
    node: label
    default: Label # code default ''
    shownWhen: show label=true # render-guarded (this.label && …) → `show label` boolean
  - name: description
    type: string
    figmaProperty: description
    figmaPropertyType: text
    node: description
    default: Description # code default ''
    shownWhen: show description=true # render-guarded → `show description` boolean
  - name: labelSize
    type: enum
    options: [h1, h2, h3, h4, h5, 3xl, 2xl, xl, lg, base]
    default: '(unset → labelLevel → none → Title/Typo)'
    figmaProperty: label size
    figmaPropertyType: variant
    figmaOptions: [base, h1, h2, h3, h4, h5] # aliases 3xl…base duplicate h1…h5 (item.host.scss size-aliases); Phase 2 to confirm collapse
    dependsOn: show label
  - name: labelLevel
    figmaPropertyType: excluded
    note: 'Semantic heading tag; also the fallback for labelSize in code (labelSize ?? labelLevel). Same look as the matching labelSize → one axis (label size) covers it.'
  - name: actionIcon
    type: enum
    options: [default, link, link-external, download]
    default: '(unset → caret-right)'
    figmaProperty: action icon
    figmaPropertyType: instance-swap # nested ds-icon, only for variant=link|button; see nested.iconSlot
  - name: '[excluded]'
    figmaPropertyType: excluded
    props: [download, href, rel, target]
    note: 'behavior / link attributes, no visual effect'

states:
  figmaProperty: state
  options: [default, hover, active] # focus ignored
  sources:
    hover: ':hover / .is-hovered on #item (item.host.scss:206) — background, text, border and icon color; link and button only'
    active: ':active / .is-pressed on #item (item.host.scss:226) — same properties; link and button only'
componentStates:
  disabled:
    figmaProperty: disabled
    options: [false, true]
    interactive: false
    source: 'item.host.scss:318 — :host(.is-disabled) #item { pointer-events: none }, hover/active gated by :not(.is-disabled) (item.host.scss:192, :256)' # true only with state=default

nested:
  - childTag: ds-icon
    childMappingFile: ../../../media/icon/icon.figma.md
    figmaComponentKey: d04070c1ade27f4f45c16b6f93329ab3325eb206
    iconSlot:
      codeProp: actionIcon # → INSTANCE_SWAP `action icon` (caret-right default, link, download)
      acceptsBrandIcon: false
      size: 14 # 🧩 Component/List/Item/Action/IconSize (Icon/Size/SM), set via --icon-size / --icon-inner-size
      colorSource:
        default: 'List/Item/Color/Text/Base (--icon-color = --_list-item-color)'
        hover: 'List/Item/Color/Text/Hover'
        active: 'List/Item/Color/Text/Active'
        disabled: 'List/Item/Color/Text/Disabled'

slots:
  - codeSlot: icon
    figmaSlot: icon
    part: item
    position: first
    content: open # ds-icon, ds-badge (docs, tests)
    preferred: [Icon, Badge]
    defaultFill: empty
    figmaPropertyKey: 'icon#6551:121'
    showPropertyKey: 'show icon#6551:0'
    preferredNote: 'Icon wrapper set + Badge set (fdab22a1…, added to both Item sets 07.12.2026).'
    figmaSizing: hug # HUG × HUG on every Item / ItemInverted variant (07.12.2026); was FIXED 16×16 and clipped a 32px Badge
  - codeSlot: content # plus the default slot — same #content
    figmaSlot: content
    part: content # #content wrapper (no @part); label and description sit before it
    position: after description
    content: open # overrides/extends label + description (h5 + span in tests)
    preferred: []
    defaultFill: empty
    figmaPropertyKey: 'content#6551:847'
    showPropertyKey: 'show content#6551:726'

device: none # no breakpoint mixins

figmaCheck:
  stateless: { variant: [default] } # variant=default has no hover / active (not interactive), state=default only

tokens: # all names checked in Foundation 23.11.2026
  # sizes / spacing
  - {
      cssVar: --ds-list-item-size-base-min-height,
      figmaVariable: 🧩 Component/List/Item/Size/Base/MinHeight,
      resolved: true,
    } # 56
  - {
      cssVar: --ds-list-item-size-base-padding-y,
      figmaVariable: 🧩 Component/List/Item/Size/Base/PaddingY,
      resolved: true,
    } # 8
  - {
      cssVar: --ds-list-item-size-lg-min-height,
      figmaVariable: 🧩 Component/List/Item/Size/LG/MinHeight,
      resolved: true,
    } # 72
  - { cssVar: --ds-list-item-size-lg-padding-y, figmaVariable: 🧩 Component/List/Item/Size/LG/PaddingY, resolved: true } # 8
  - { cssVar: --ds-list-item-padding-x, figmaVariable: 🧩 Component/List/Item/PaddingX, resolved: true } # 4
  - { cssVar: --ds-list-item-gap, figmaVariable: 🧩 Component/List/Item/Gap, resolved: true } # 16
  - { cssVar: --ds-list-item-content-gap, figmaVariable: 🧩 Component/List/Item/ContentGap, resolved: true } # 1
  - { cssVar: --ds-list-item-border-width, figmaVariable: 🧩 Component/List/Item/Border/Width, resolved: true } # 2
  - { cssVar: --ds-list-item-radius, figmaVariable: 🧩 Component/List/Item/Radius, resolved: true } # 12, on the border line → no visible radius
  - { cssVar: --ds-list-item-action-icon-size, figmaVariable: 🧩 Component/List/Item/Action/IconSize, resolved: true } # 14
  # colors (base)
  - { cssVar: --ds-list-item-color-text-base, figmaVariable: 🧩 Component/List/Item/Color/Text/Base, resolved: true }
  - { cssVar: --ds-list-item-color-text-hover, figmaVariable: 🧩 Component/List/Item/Color/Text/Hover, resolved: true }
  - {
      cssVar: --ds-list-item-color-text-active,
      figmaVariable: 🧩 Component/List/Item/Color/Text/Active,
      resolved: true,
    }
  - {
      cssVar: --ds-list-item-color-text-disabled,
      figmaVariable: 🧩 Component/List/Item/Color/Text/Disabled,
      resolved: true,
    }
  - {
      cssVar: --ds-list-item-color-border-base,
      figmaVariable: 🧩 Component/List/Item/Color/Border/Base,
      resolved: true,
    }
  - {
      cssVar: --ds-list-item-color-border-hover,
      figmaVariable: 🧩 Component/List/Item/Color/Border/Hover,
      resolved: true,
    }
  - {
      cssVar: --ds-list-item-color-border-active,
      figmaVariable: 🧩 Component/List/Item/Color/Border/Active,
      resolved: true,
    }
  - { cssVar: --ds-list-item-background-base, figmaVariable: 🧩 Component/List/Item/Background/Base, resolved: true } # link / button only
  - { cssVar: --ds-list-item-background-hover, figmaVariable: 🧩 Component/List/Item/Background/Hover, resolved: true }
  - {
      cssVar: --ds-list-item-background-active,
      figmaVariable: 🧩 Component/List/Item/Background/Active,
      resolved: true,
    }
  # colors (inverted → ItemInverted)
  - {
      cssVar: --ds-list-item-inverted-color-text-base,
      figmaVariable: 🧩 Component/List/Item/Inverted/Color/Text/Base,
      resolved: true,
    }
  - {
      cssVar: --ds-list-item-inverted-color-text-hover,
      figmaVariable: 🧩 Component/List/Item/Inverted/Color/Text/Hover,
      resolved: true,
    }
  - {
      cssVar: --ds-list-item-inverted-color-text-active,
      figmaVariable: 🧩 Component/List/Item/Inverted/Color/Text/Active,
      resolved: true,
    }
  - {
      cssVar: --ds-list-item-inverted-color-text-disabled,
      figmaVariable: 🧩 Component/List/Item/Inverted/Color/Text/Disabled,
      resolved: true,
    }
  - {
      cssVar: --ds-list-item-inverted-color-border-base,
      figmaVariable: 🧩 Component/List/Item/Inverted/Color/Border/Base,
      resolved: true,
    }
  - {
      cssVar: --ds-list-item-inverted-color-border-hover,
      figmaVariable: 🧩 Component/List/Item/Inverted/Color/Border/Hover,
      resolved: true,
    }
  - {
      cssVar: --ds-list-item-inverted-color-border-active,
      figmaVariable: 🧩 Component/List/Item/Inverted/Color/Border/Active,
      resolved: true,
    }
  - {
      cssVar: --ds-list-item-inverted-background-hover,
      figmaVariable: 🧩 Component/List/Item/Inverted/Background/Hover,
      resolved: true,
    }
  - {
      cssVar: --ds-list-item-inverted-background-active,
      figmaVariable: 🧩 Component/List/Item/Inverted/Background/Active,
      resolved: true,
    }
  # disabled badge (slotted ds-badge forced into its own disabled look)
  - {
      cssVar: --ds-badge-disabled-color-background,
      figmaVariable: 🧩 Component/Badge/Disabled/Color/Background,
      resolved: true,
    } # intentional reuse, applies to slotted badges only
  - { cssVar: --ds-badge-disabled-color-text, figmaVariable: 🧩 Component/Badge/Disabled/Color/Text, resolved: true }
  # literal, not bound: no variable exists; the item fills its list in code (width: fill), Figma sets show it at a fixed 480
  - { cssVar: null, figmaVariable: null, literal: 'variant root width 480 (both sets)', bind: false }
  # focus — ignored as a state; focus tokens not bound
  # typography (composite tokens: FontFamily / FontSize / FontWeight / LineHeight / LetterSpacing / TextDecoration / TextTransform)
  - { cssVar: --ds-list-item-title-typo, figmaVariable: 🧩 Component/List/Item/Title/Typo/*, resolved: true } # label, label size=base
  - { cssVar: --ds-list-item-text-typo, figmaVariable: 🧩 Component/List/Item/Text/Typo/*, resolved: true } # description
  - { cssVar: --ds-heading-level-N-font-size, figmaVariable: 🧩 Component/Heading/Level/<N>/FontSize, resolved: true } # label size h1…h5 (N = 1…5); "intentional reuse" of ds-heading's scale; only font-size is overridden, other Title/Typo attributes stay

completeness: # every node × every attribute has a token above; no gaps
  - node: root (host) # horizontal-feeling grid, 1 column; width fills the list
    attributes: 'min height ✔ (size) · fill (variant link/button) ✔ Background/Base'
  - node: item (#item) # auto-layout row, align center
    attributes: 'padding X/Y ✔ · gap ✔ · border bottom 2px ✔ (width + color per state) · text color ✔ per state'
  - node: label
    attributes: 'family/size/weight/line-height/letter-spacing/decoration/transform ✔ Title/Typo/* (size per label size: Heading/Level/N/FontSize) · color ✔ inherits item text color per state'
  - node: description
    attributes: 'family/size/weight/line-height/letter-spacing/decoration/transform ✔ Text/Typo/* · color ✔ inherits item text color (inherited-context binding: code sets no color on the part)'
  - node: action-icon
    attributes: 'size ✔ Action/IconSize · color ✔ per state (--icon-color)'
```

Notes:

- **Disabled** also recolors slotted `ds-icon` / `ds-badge` (item.host.scss:319-335), not only the item's own parts.
- **Code drift to report, not fix:** (1) `--ds-heading-level-N-font-size` reused for label sizes; (2) description has no explicit color — it inherits the item color; (3) resolved 08.12.2026: `--list-item-content-min-height` no longer has a default (the computed 46px was an accordion leftover), so a content-only row follows the row min height for base and lg.
- **Phase 3 build notes (23.11.2026):**
  - Reactions (hover → hover, press → active) are set on both Item sets, `variant=default` has none (no hover/active).
  - `action-icon` is only on `variant=link|button`.
- **Open for Phase 2 (resolved, kept for the record):** the `show label` / `show description` defaults.

## Phase 2 proposal (23.11.2026) — signed off by the user (23.11.2026)

```yaml
proposal:
  sets: # top-level splits
    - { name: Item, axes: 'variant · size · label size · state · disabled', variants: 120 }
    - { name: ItemInverted, axes: same as Item, variants: 120 } # rule 2, instantiated by ListInverted
  componentProperties:
    text: [label (node label, "Label"), description (node description, "Description")]
    boolean: # all default to the code default (false); the List slot default fill turns them on
      - { name: show label, bindsTo: label layer visible }
      - { name: show description, bindsTo: description layer visible }
      - { name: show icon, bindsTo: icon slot visible }
      - { name: show content, bindsTo: content slot visible }
    instanceSwap: [{ name: action icon, slotOf: ds-icon, sets: [Item, ItemInverted], onlyFor: 'variant=link|button' }]
    slot: [icon, content]
  excluded: [labelLevel, download, href, rel, target]
```

Grid sketch — `Item` (columns = `state` then `disabled`; `default` variant has no hover/active, so its rows are sparse; code default first = top-left):

```
                                 default  hover  active  disabled
variant=default  size=base  label size=base   [x]      –      –       [x]
                                 h1…h5 rows follow, same pattern
                 size=lg    label size=base…  [x]      –      –       [x]
variant=link     size=base  label size=base   [x]     [x]    [x]      [x]
                 …          h1…h5
                 size=lg    …
variant=button   (same as link)
```
