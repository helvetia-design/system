# tag → Figma mapping

> **Status: Phases 1–8 built (01.12.2026)** — Phase 3 approved, Copy me, Anatomy confirmed by the user; Measurements built, awaiting confirmation. Phase 4 verdict `blocked` (snapshots older than the tokens, see `tag.figma-validation.md`) — family `ds-tag` (owner) + `ds-tag-group` (wrapping
> sub-component). Anatomy confirmed, measurements triage confirmed by the user. Phase 2 (grouping
> sign-off) is next. Nested: `ds-close` (built, `actions/close/close.figma.md`).

```yaml
sets: # filled in by Phase 3 — default set first
  - name: Tag
    figmaComponentKey: 65392fba1ae9ba684db044ef874a5b9168060057
    figmaMasterNodeId: '7057:1993' # 76 variants, default 7051:1495
figmaPage: Core / Indicators
figmaDocFrameNodeId: '7050:1478' # "Tag Documentation"
checkpoints: # one line per documentation section (01.12.2026)
  copy-me: confirmed # node 7050:1482, one default-variant instance, no override
  anatomy: confirmed # node 7050:1484, marker A on the label, one legend item
  measurements: built # node 7050:1485, drawing (show close on, rows 1–4), sizes table (base · sm · md · lg), behavior (hug, wraps); awaiting confirmation

family:
  owner: ds-tag
  members:
    - { tag: ds-tag-group, file: tag-group/tag-group.figma.md, relation: wrapping }

anatomy:
  - letter: A
    part: label
    description: 'The tag content element.' # tag.tsx @part label, matches part="label" (tag.tsx:117)
# ds-tag-group has no @part and is wrapping → no entry (conventions/families.md §5).

props:
  - name: size
    type: enum
    options: [sm, md, lg]
    default: '(unset → Tag/Size/Base)'
    figmaProperty: size
    figmaPropertyType: variant
    figmaOptions: [base, sm, md, lg] # unset = base; base ≠ md (padding 4/12 vs 8/16, measured)
  - name: color
    type: enum
    options:
      &colors [
        primary,
        disabled,
        success,
        info,
        warning,
        danger,
        purple,
        red,
        yellow,
        green,
        purple-dark,
        red-dark,
        yellow-dark,
        green-dark,
        purple-light,
        red-light,
        yellow-light,
        green-light,
      ]
    default: '(unset → Tag/Default/Color)'
    figmaProperty: color
    figmaPropertyType: variant
    figmaOptions: [
        base,
        primary,
        disabled,
        success,
        info,
        warning,
        danger,
        purple,
        red,
        yellow,
        green,
        purple-dark,
        red-dark,
        yellow-dark,
        green-dark,
        purple-light,
        red-light,
        yellow-light,
        green-light,
      ] # order proposed in Phase 2
  - name: closable
    type: boolean
    default: false
    figmaProperty: show close
    figmaPropertyType: boolean # only effect: shows one node, the nested ds-close (tag.tsx:120); bound to its `visible`
  - name: label # text-only default slot
    type: string
    figmaProperty: label
    figmaPropertyType: text
    node: label
    default: Label
  - name: disabled
    figmaPropertyType: excluded
    note: 'Only hides ds-close (tag.tsx:120) — same render as closable=false. The disabled look is color=disabled (user decision 30.11.2026, like ds-icon disabled).'
  - name: position
    figmaPropertyType: excluded
    note: 'No styles in tag.host.scss / tag.style.scss — only the ds-card host places it (card.style.scss:173); no visual in isolation (like ds-badge position).'
  - name: '[excluded]' # events
    figmaPropertyType: excluded
    props: [dsCloseClick]
    note: 'event, no visual effect'

# No interaction states: tag.style.scss has no :hover / :active selector.
componentStates: {} # `disabled` is excluded, no other state prop

nested:
  - childTag: ds-close
    childMappingFile: ../../actions/close/close.figma.md
    figmaComponentKey: 3a6f692ed8c74f3916fda1b6fa72d2c357b274db # Close; CloseInverted = 19a7c416a58c91aa890a49d1727a57f655e42b58
    visibleWhen: closable=true
    sizeFollowsParent: 'sm → Close size sm (Close/Padding/SM, Close/Size/SM, tag.style.scss:155); base · md · lg → default Close'
    gapToLabel: 'Tag/Close/Gap, applied negative as the close margin-right (tag.style.scss:27, :58)'
    invertedWhen: [primary, disabled, purple-dark, red-dark, yellow-dark, green-dark] # tag.style.scss:131 — close hover/active background inverted → CloseInverted instance
    colorSource: # the X follows the tag text color in code (--close-color-icon, tag.style.scss:114)
      default: 'Tag/<color>/Color/Text'
    openQuestion: 'Close sets bind their icon to Close/…, not to Tag text. info · success · warning · danger texts are blue/green/amber/red (not navy/white) — a nested Close instance cannot follow them. Decide in Phase 2.'
  - childTag: ds-tag-group
    childMappingFile: tag-group/tag-group.figma.md
    subComponent: true # built in this run — never a missing-mapping hard stop
    relation: wrapping # renders the owner's Tag instances inside itself
    figmaComponentKey: 12bc94baba05be513df1bfbf9ae1d153fe7f3e44 # TagGroup, node 7060:1478

slots: [] # the default slot is a text prop (label); no open slot

variations:
  figmaSectionNodeId: '7050:1483'
  sets:
    - set: Tag
      previewNodeId: 'I7050:1483;2192:7515;2192:5066;7050:1634'
      entries:
        - caption: 'show close'
          props: { show close: true } # no dependent axis (size/color apply with or without the close)
          snapshot: closeable # test/tag.visual.html data-testid="closeable"
          nodeId: 'I7050:1483;2192:7515;2192:5066;7050:1634;2192:7499;7050:1639'

tokens:
  # layout — static, same names in Foundation (verified 30.11.2026, 0 missing)
  - { cssVar: --ds-tag-size-base-gap, figmaVariable: '🧩 Component/Tag/Size/Base/Gap', resolved: true }
  - { cssVar: --ds-tag-size-base-padding-x, figmaVariable: '🧩 Component/Tag/Size/Base/Padding/X', resolved: true }
  - { cssVar: --ds-tag-size-base-padding-y, figmaVariable: '🧩 Component/Tag/Size/Base/Padding/Y', resolved: true }
  - { cssVar: '--ds-tag-size-<sm|md|lg>-gap', figmaVariable: '🧩 Component/Tag/Size/<SM|MD|LG>/Gap', resolved: true }
  - {
      cssVar: '--ds-tag-size-<sm|md|lg>-padding-x',
      figmaVariable: '🧩 Component/Tag/Size/<SM|MD|LG>/Padding/X',
      resolved: true,
    }
  - {
      cssVar: '--ds-tag-size-<sm|md|lg>-padding-y',
      figmaVariable: '🧩 Component/Tag/Size/<SM|MD|LG>/Padding/Y',
      resolved: true,
    } # sm = Space.Padding.None (0)
  - { cssVar: --ds-tag-radius, figmaVariable: '🧩 Component/Tag/Radius', resolved: true } # Alias/Radius/Rounded → pill
  - { cssVar: --ds-tag-close-gap, figmaVariable: '🧩 Component/Tag/Close/Gap', resolved: true } # used negative (close margin-right)
  # typography — one token per size, seven parts each
  - {
      cssVar: '--ds-tag-size-<base|sm|md|lg>-label-typo',
      figmaVariable: '🧩 Component/Tag/Size/<Base|SM|MD|LG>/Label/Typo/*',
      resolved: true,
    } # FontFamily · FontSize · FontWeight · LineHeight · LetterSpacing · TextDecoration · TextTransform; base/md/lg 16/24 bold, sm 14/21 regular (measured)
  # Text literals by design (PHASE-3-BUILD-DEFAULT.md → "Text property bindings"): FontFamily / FontSize / FontWeight(fontStyle) are bound; LineHeight (150%), LetterSpacing (0), TextDecoration (NONE) and TextTransform (ORIGINAL) are STRING variables Figma can't bind → applied as the resolved literal, equal to the variable value (checked 01.12.2026).
  # colors — text and background per option
  - { cssVar: --ds-tag-default-color-text, figmaVariable: '🧩 Component/Tag/Default/Color/Text', resolved: true } # color unset = base
  - {
      cssVar: --ds-tag-default-color-background,
      figmaVariable: '🧩 Component/Tag/Default/Color/Background',
      resolved: true,
    }
  - { cssVar: '--ds-tag-<color>-color-text', figmaVariable: '🧩 Component/Tag/<Color>/Color/Text', resolved: true } # 18 colors, kebab → Pascal (purple-dark → PurpleDark)
  - {
      cssVar: '--ds-tag-<color>-color-background',
      figmaVariable: '🧩 Component/Tag/<Color>/Color/Background',
      resolved: true,
    }
  # nested close overrides (tag.style.scss:114, :131)
  - {
      cssVar: --ds-close-inverted-color-background-hover,
      figmaVariable: '🧩 Component/Close/Inverted/Color/Background/Hover',
      resolved: true,
    } # owned by CloseInverted
  - {
      cssVar: --ds-close-inverted-color-background-active,
      figmaVariable: '🧩 Component/Close/Inverted/Color/Background/Active',
      resolved: true,
    }
  - { cssVar: --ds-close-padding-sm, figmaVariable: '🧩 Component/Close/Padding/SM', resolved: true } # owned by Close
  - { cssVar: --ds-close-size-sm, figmaVariable: '🧩 Component/Close/Size/SM', resolved: true }
  - {
      cssVar: --ds-alias-interaction-focus-color-inverted,
      figmaVariable: '🔗 Alias/✨ Interaction/Focus/Color/Inverted',
      resolved: true,
    } # focus ring — ignored in Figma

# No device: section — no breakpoint mixin in tag.style.scss / tag.host.scss.

completeness: # Phase 1 step 5b — every node × attribute resolved, no gap
  tag-frame: [fill (Color/Background), radius, padding x/y, gap (Size/*/Gap)]
  label-text:
    [family, size, weight, line-height, letter-spacing, decoration, transform (Label/Typo/*), color (Color/Text)]
  close-instance: [nested Close/CloseInverted — own tokens, margin-right = −Tag/Close/Gap]

measurements:
  drawnOption: base
  options: [base, sm, md, lg]
  behavior:
    width: hug # probe: 600px wrapper → 51.6 px (content only)
    overflow: wrap # probe: long text in 160px → box 160 × 104 (wraps, no ellipsis)
  rows:
    - property: Padding X
      set: Tag
      kind: spacing
      group: inner spacing
      show: drawn
      instance: main
      source: tag.style.scss:48
      values:
        base: { px: 12, token: 🧩 Component/Tag/Size/Base/Padding/X }
        sm: { px: 12, token: 🧩 Component/Tag/Size/SM/Padding/X }
        md: { px: 16, token: 🧩 Component/Tag/Size/MD/Padding/X }
        lg: { px: 24, token: 🧩 Component/Tag/Size/LG/Padding/X }
    - property: Padding Y
      set: Tag
      kind: spacing
      group: inner spacing
      show: drawn
      instance: main
      source: tag.style.scss:47
      values:
        base: { px: 4, token: 🧩 Component/Tag/Size/Base/Padding/Y }
        sm: { px: 0, token: 🧩 Component/Tag/Size/SM/Padding/Y } # Space.Padding.None, declared → shown as 0
        md: { px: 8, token: 🧩 Component/Tag/Size/MD/Padding/Y }
        lg: { px: 12, token: 🧩 Component/Tag/Size/LG/Padding/Y }
    - property: Gap
      set: Tag
      kind: spacing
      group: inner spacing
      show: drawn
      instance: main
      source: tag.style.scss:44
      values:
        base: { px: 4, token: 🧩 Component/Tag/Size/Base/Gap }
        sm: { px: 4, token: 🧩 Component/Tag/Size/SM/Gap }
        md: { px: 4, token: 🧩 Component/Tag/Size/MD/Gap }
        lg: { px: 4, token: 🧩 Component/Tag/Size/LG/Gap }
    - property: Close offset
      set: Tag
      kind: spacing
      group: inner spacing
      show: skip
      reason: 'Figma auto layout has no negative margin and a variable cannot be negated, so the component does not model the −4 px (Tag/Close/Gap, applied as margin-right in code); with show close on the Figma tag is 4 px wider than the code (user informed 01.12.2026). Drawing it would show a geometry the component does not have.'
      source: tag.style.scss:27
      values:
        base: { px: -4, token: 🧩 Component/Tag/Close/Gap } # applied negative (margin-right)
        sm: { px: -4, token: 🧩 Component/Tag/Close/Gap }
        md: { px: -4, token: 🧩 Component/Tag/Close/Gap }
        lg: { px: -4, token: 🧩 Component/Tag/Close/Gap }
    - property: Text (label)
      set: Tag
      kind: type
      group: typography
      show: drawn
      instance: main
      source: tag.style.scss:54
      values:
        base: { px: 16, token: 🧩 Component/Tag/Size/Base/Label/Typo, weight: 700, lineHeight: 24 }
        sm: { px: 14, token: 🧩 Component/Tag/Size/SM/Label/Typo, weight: 400, lineHeight: 21 }
        md: { px: 16, token: 🧩 Component/Tag/Size/MD/Label/Typo, weight: 700, lineHeight: 24 }
        lg: { px: 16, token: 🧩 Component/Tag/Size/LG/Label/Typo, weight: 700, lineHeight: 24 }
    - property: Radius
      set: Tag
      kind: shape
      group: fixed
      show: skip
      reason: 'pill (9999px) — the shape says it all'
      values:
        base: { px: 9999, token: 🧩 Component/Tag/Radius }
    - property: Height
      set: Tag
      kind: size
      group: derived
      show: skip
      reason: 'padding + line-height, no min-height'
      values:
        base: { px: 32 }
        sm: { px: 21 }
        md: { px: 40 }
        lg: { px: 48 }
    - property: Min width
      set: Tag
      kind: size
      group: limit
      show: skip
      reason: 'no min-width declared; probe at 0px wrapper = content width'
      values:
        base: { px: 0 }
    - property: Gap (group)
      set: TagGroup
      kind: spacing
      group: inner spacing
      show: table # wrapping sub-component — table only (conventions/families.md §6); unmeasured: not in tag.visual.html
      reason: 'wrapping sub-component, cannot be drawn on the owner instance'
      source: tag-group.mixin.scss:10
      values:
        base: { px: unmeasured, token: 🧩 Component/Tag/Group/Gap } # Alias Space.Gap.2XS
```

## Notes

- **Variant count (before Phase 2):** `size` 4 × `color` 19 = **76** variants; `show close` is a
  boolean property, not an axis → under 500. `…Inverted` split: none (no `inverted` prop).
- **Open for Phase 2:** the nested Close cannot follow the tag text color for `info`, `success`,
  `warning`, `danger` (see `nested[0].openQuestion`); color option order; whether a
  `TagInverted`-style split is needed for the close hover/active background (6 colors) or a
  `Close`/`CloseInverted` instance swap per color is enough.
- Visual test: `test/tag.visual.html` has no `size` × `color` crossing and no `sm` close case beyond
  `sizes` (`closable` on every size) — 76 variants are not covered one-to-one; only the Variations
  entry `show close` has a snapshot (`closeable`).

## Phase 2 proposal (30.11.2026) — signed off by the user (30.11.2026): grouping, Close `sm` added first, instance override for the 4 status colors, TagGroup as own set

**Grouping:** one set `Tag` (no top-level split: same layers for every option; no `inverted` prop
→ no rule 2) + one single-component set `TagGroup` (wrapping sub-component). Build order:
`Tag` → `TagGroup`. Stacks in the doc frame: `Tag`, then `TagGroup`, both with a `sub-label`.

| Code                                   | Figma                                                                                                                                                                                                                                                            |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size` (unset, sm, md, lg)             | variant `size`: `base · sm · md · lg`                                                                                                                                                                                                                            |
| `color` (unset + 18)                   | variant `color`: `base · primary · disabled · success · info · warning · danger · purple · red · yellow · green · purple-dark · red-dark · yellow-dark · green-dark · purple-light · red-light · yellow-light · green-light` (TAG_COLORS source order, rule B.4) |
| `closable`                             | boolean `show close` (default `false`) bound to the nested Close instance's `visible` — "Boolean whose only visual effect is showing one node"                                                                                                                   |
| default slot (text)                    | text property `label`, default `Label`                                                                                                                                                                                                                           |
| nested `ds-close`                      | plain nested instance, **not** exposed; `Close` in 12 colors, `CloseInverted` in the 6 of `invertedWhen`; per-variant, not a property                                                                                                                            |
| `disabled`, `position`, `dsCloseClick` | excluded (see props)                                                                                                                                                                                                                                             |
| `ds-tag-group` default slot            | native `SLOT` `tags` in `TagGroup`, preferred `Tag`, default fill 3 × `Tag` (default props, labels `Tag 1`, `Tag 2`, `Tag 3`)                                                                                                                                    |

No `state` axis (no hover/active), no component-state props → `size` goes on the columns.

```
Tag — 2 axes: color (rows) × size (columns)
                  base    sm      md      lg
base              [cell]  [cell]  [cell]  [cell]
primary           [cell]  [cell]  [cell]  [cell]
disabled          …
success · info · warning · danger
purple · red · yellow · green
purple-dark · red-dark · yellow-dark · green-dark
purple-light · red-light · yellow-light · green-light   (19 rows)

TagGroup — one component, no axes
```

**Count:** `Tag` 4 × 19 = **76**, `TagGroup` 1 → **77 ≤ 500**. `show close` is a boolean property, not an axis.

**Variations (1):** `show close` on `Tag` — snapshot `closeable` exists (`tag.visual.html`,
`<ds-tag closable>` with default props). No "all on" (one `show` boolean). No snapshot cases to add.

### Gate questions

1. **Close `sm`** — Tag `sm` draws Close at 14 px (`Close/Size/SM`, `Close/Padding/SM`, tag.style.scss:155).
   The built `Close` set only has `size` `base · md` (24 · 32). **Recommend:** add `size=sm` to `Close`
   and `CloseInverted` first (tokens exist in Foundation; `ds-close` has no `sm` prop — the code only
   sets it through the tag's CSS override). Alternative: Tag `sm` uses the base Close (24 px) —
   taller than the 21 px tag, so wrong.
2. **Close X color for `info · success · warning · danger`** — code colors the X with the tag text
   (`--close-color-icon`); `Close` is navy. **Recommend:** instance override on those 4 colors,
   X vector fill bound to `Tag/<Color>/Color/Text` (a variable, not a hardcode); the other 14 colors
   already match (`Close` navy for the 12 navy-text colors, `CloseInverted` white for the 6 inverted).
3. **`TagGroup` set** — a single component without axes in its own stack. **Recommend:** yes, so
   designers can drag the group; code is one non-wrapping row (`inline-flex`, no `flex-wrap`).
