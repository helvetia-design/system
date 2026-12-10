# step-panel → Figma mapping

Sub-component of `ds-steps` (owner `../steps/steps.figma.md`, contained in the owner's default slot).
Plan: `docs/plans/components/ds-steps-figma-plan.md` (gate Q8 (a): a COMPONENT with an empty open
SLOT `content`). Token ids, library keys and measurements live in the owner's file.

```yaml
owner: ../steps/steps.figma.md
sets:
  - name: StepPanel # a single COMPONENT, no set; stack 8385:2619, inside `cell` 8385:2691 (template set fill / dashed stroke / radius, component + 16), master 600 wide
    figmaComponentKey: b2a8f8c0a564ef5a9c9bb886e3faa8111a904d94
    figmaMasterNodeId: '8385:2690'
    propertyKeys: { content: 'content#8385:0' } # SLOT 8385:2692, empty; an empty Figma slot keeps its 100px default height
figmaPage: Core / Navigation # page 6354:1379
figmaDocFrameNodeId: '8376:2619' # owner's "Steps Documentation"
checkpoints:
  fullSet: approved # 07.12.2026 — PENDING human approval (owner's frame)
  review: pass # 07.12.2026 — step-panel.figma-validation.md

props:
  - {
      name: selected,
      type: boolean,
      drivenBy: ds-steps.value,
      figmaPropertyType: excluded,
      note: 'display none unless selected; the component draws the selected panel',
    }
  - { name: for, type: string, figmaPropertyType: excluded, note: identifier }

slots:
  - codeSlot: ''
    figmaSlot: content
    content: open
    preferred: []
    defaultFill: empty # gate Q8

figmaStructure:
  component: 'COMPONENT StepPanel: padding top/bottom StepPanel/PaddingY (Device Space.Base, M/T/D 16), left/right StepPanel/PaddingX (Device Space.None, 0); FILL width in the Steps slot; SLOT content'
```
