# tab-panel → Figma mapping

Sub-component of `ds-tabs` (owner `../tabs/tabs.figma.md`, contained in the owner's default slot). Plan:
`docs/plans/components/tabs-figma-plan.md` (gate Q7: one COMPONENT, no axis, an empty open SLOT `content`). Token
ids, library keys and measurements live in the owner's file.

```yaml
owner: ../tabs/tabs.figma.md
sets:
  - name: TabPanel # a single COMPONENT, no set
    figmaComponentKey: b646eaf51fecd11e63f445a0729f46367fea8e51
    figmaMasterNodeId: '8836:4564'
    defaultVariantNodeId: '8836:4564' # review 8836:4561, 600 wide, padding bound, empty SLOT content 8836:4565
figmaPage: Core / Navigation
figmaDocFrameNodeId: '8836:405' # = the owner's "Tabs Documentation" frame

props:
  - {
      name: selected,
      type: boolean,
      drivenBy: ds-tabs.value,
      figmaPropertyType: excluded,
      note: 'display none unless selected; a hidden panel has no static look (gate Q7), the component draws the selected one',
    }
  - { name: for, type: string, figmaPropertyType: excluded, note: identifier }

states: none

slots:
  - codeSlot: ''
    figmaSlot: content
    part: panel
    content: open
    preferred: []
    defaultFill: empty # gate Q7
    figmaPropertyKey: null

propertyOrder:
  all: [content]

figmaStructure:
  TabPanel: 'COMPONENT TabPanel: vertical auto-layout, FILL width in the Tabs slot, padding X/Y TabPanel/PaddingX / PaddingY, SLOT `content` (empty)'
```
