# tag-group → Figma mapping

> **Status: draft Phase 1 (30.11.2026)** — wrapping sub-component of `ds-tag`
> (`../tag.figma.md`). No Storybook page of its own (stories live under the tag page).

```yaml
owner: ../tag.figma.md # documentation owner; its frame is this file's figmaDocFrameNodeId
sets:
  - name: TagGroup
    figmaComponentKey: 12bc94baba05be513df1bfbf9ae1d153fe7f3e44
    figmaMasterNodeId: '7060:1478' # single COMPONENT with SLOT `tags` (3 × Tag default fill)
figmaPage: Core / Indicators
figmaDocFrameNodeId: '7050:1478' # = the owner's "Tag Documentation" frame
relation: wrapping # renders the owner's instances inside itself (tag-group.tsx:34 <slot />)

# No @part in tag-group.tsx → no anatomy (conventions/families.md §5: wrapping sub-components get no entry).
props: [] # no @Prop(); layout only

nested:
  - childTag: ds-tag
    relation: wrapping # the group holds ds-tag instances in its slot
    figmaComponentKey: 65392fba1ae9ba684db044ef874a5b9168060057 # Tag

slots:
  - codeSlot: '' # default slot, tag-group.tsx:34
    figmaSlot: tags
    preferred: [Tag]
    defaultFill: null # proposed in Phase 2 (e.g. 3 × Tag, labels "Tag 1", "Tag 2", "Tag 3")

tokens:
  - { cssVar: --ds-tag-group-gap, figmaVariable: '🧩 Component/Tag/Group/Gap', resolved: true } # Alias Space.Gap.2XS; display: inline-flex, gap (tag-group.mixin.scss:6-10)

# Horizontal inline-flex; items wrap? tag-group.mixin.scss sets no flex-wrap → confirm in Phase 2 whether
# a wrapping demo belongs in Figma (code: single row, tags would overflow).
```

## Notes

- Measurements: its `Gap (group)` row lives in the owner's `measurements:` (table only,
  unmeasured — the group is not in `test/tag.visual.html`).
