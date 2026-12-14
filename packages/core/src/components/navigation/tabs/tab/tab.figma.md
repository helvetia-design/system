# tab → Figma mapping

Sub-component of `ds-tabs` (owner `../tabs/tabs.figma.md`, contained in the owner's `tab` slot). Plan:
`docs/plans/components/tabs-figma-plan.md` (gates Q1–Q11 approved 14.12.2026). Token ids, library keys,
measurements and anatomy live in the owner's file.

> **Status: default dispatch (14.12.2026)** — see `checkpoints:` in the owner's file.

```yaml
owner: ../tabs/tabs.figma.md
sets: # filled in by ds-figma-build; default set first
  - name: Tab # panels sets; code default selected=false, fullwidth=false, vertical=false, state=default
    figmaComponentKey: null
    figmaMasterNodeId: null
    defaultVariantNodeId: '8837:3923' # selected=false, review 8836:4561; the review frame also holds selected=true 8837:3932 (first tab of the Tabs default)
    axes: [selected, fullwidth, vertical, state]
  - name: TabInverted # inverted mirror of the owner's split
    figmaComponentKey: null
    figmaMasterNodeId: null
    axes: [selected, fullwidth, vertical, state]
  - name: TabNavigation # gate Q1 / Q5: different HTML (<div class="link"> + slotted <a>), no state axis
    figmaComponentKey: null
    figmaMasterNodeId: null
    axes: [selected, vertical]
  - name: TabNavigationInverted
    figmaComponentKey: null
    figmaMasterNodeId: null
    axes: [selected, vertical]
figmaPage: Core / Navigation
figmaDocFrameNodeId: null # = the owner's "Tabs Documentation" frame

props:
  - {
      name: selected,
      type: boolean,
      default: false,
      figmaProperty: selected,
      figmaPropertyType: variant,
      figmaOptions: ['false', 'true'],
      note: 'public, set per instance by the designer (gate Q3), no drivenBy',
    }
  - {
      name: fullwidth,
      type: boolean,
      default: false,
      drivenBy: ds-tabs.fullwidth,
      figmaProperty: fullwidth,
      figmaPropertyType: variant,
      figmaOptions: ['false', 'true'],
    } # panels sets only
  - {
      name: inverted,
      type: boolean,
      default: false,
      drivenBy: ds-tabs.inverted,
      figmaPropertyType: top-level-split (rule 2,
      mirrors owner),
    } # Tab / TabInverted
  - {
      name: vertical,
      type: boolean,
      default: false,
      drivenBy: ds-tabs.vertical,
      figmaProperty: vertical,
      figmaPropertyType: variant,
      figmaOptions: ['false', 'true'],
    }
  - {
      name: navigation,
      type: boolean,
      default: false,
      drivenBy: ds-tabs.navigation,
      figmaPropertyType: top-level-split (gate Q1),
      note: 'Tab / TabNavigation (panels vs nav HTML)',
    }
  - {
      name: '[state]',
      type: interaction,
      figmaProperty: state,
      figmaPropertyType: variant,
      figmaOptions: [default, hover, active],
      note: 'panels sets only: span :hover / :active (tab.host.scss:39, :49); the nav <a> has no hover / active rule (gate Q5). Focus is ignored.',
    }
  - {
      name: '(default slot)',
      type: text-only slot,
      figmaProperty: label,
      figmaPropertyType: text,
      node: label,
      default: Label,
    } # the tab text, or the consumer <a> in navigation mode
  - {
      name: '(slotted badge)',
      type: open slot,
      figmaProperty: badge,
      figmaPropertyType: slot,
      showBoolean: show badge,
      note: 'gate Q6: native SLOT, empty by default, preferred ds-badge; show badge default false',
    }
  - { name: '[excluded]', figmaPropertyType: excluded, props: [name], note: 'identifier, no visual effect' }

states:
  figmaProperty: state
  options: [default, hover, active]
  sources:
    hover: ':hover (tab.host.scss:39): label colour Unselected|Selected Color/Text/Hover, underline Indicator/<c>/Unselected/Hover'
    active: ':active (tab.host.scss:49): label colour Color/Text/Active, underline Indicator/<c>/Unselected/Hover'

slots:
  - codeSlot: badge # no code @slot name: ds-badge is a consumer child of the default slot, rendered inline after the label
    figmaSlot: badge
    part: tab
    position: last # after `label`
    content: open
    preferred: [Badge] # ds-badge set, key in the owner's nested: list
    defaultFill: empty
    figmaPropertyKey: null
    showPropertyKey: null

propertyOrder:
  all: [label, show badge, badge] # Tab, TabInverted, TabNavigation, TabNavigationInverted

variations:
  sets:
    - set: Tab
      previewNodeId: null
      entries:
        - { caption: 'show badge', props: { show badge: true }, snapshot: badge, nodeId: null } # tabs.visual.html `badge`
    - set: TabInverted
      previewNodeId: null
      entries:
        - { caption: 'show badge', props: { show badge: true }, snapshot: badge-inverted, nodeId: null } # TabInverted is listed here, though the default set rule says never ...Inverted: the inverted badge ring is its only Inverted-specific look
    - set: TabNavigation
      previewNodeId: null
      entries:
        - { caption: 'show badge', props: { show badge: true }, snapshot: missing, nodeId: null }

figmaStructure:
  Tab: 'COMPONENT Tab (default variant selected=false): horizontal auto-layout, HUG, padding X/Y Tab/PaddingX / PaddingY, min height Tab/MinHeight, item spacing Tab/Gap, items centered. Children: `label` (TEXT, Typo/* of Unselected or Selected, fill Color/Text/Base), `underline` (RECTANGLE, absolute, bottom edge, LEFT_RIGHT constraints, fill + height = Indicator/Default/Selected|Unselected/Base, radius Indicator/Radius). selected=true switches label token set and underline token set.'
```
