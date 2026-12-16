import type { JSX } from '@helvetia-design/core'
import type { Meta } from '@storybook/html-vite'
import { props, StoryFactory, withComponentControls, withRender } from '../../../utils'

type Args = JSX.DsMenu

const tag = 'ds-menu'

const meta: Meta<Args> = {
  title: 'Components/Navigation/Menu/Variants',
  args: {
    placement: 'bottom-start',
  },
  argTypes: {
    ...withComponentControls({ tag }),
  },
  ...withRender(
    ({ ...args }) => `
<ds-button icon-right="caret-down" data-menu="menu-story">Save</ds-button>
<ds-menu id="menu-story" ${props(args, tag)}>
  <ds-menu-item value="close">Save and close</ds-menu-item>
  <ds-menu-item value="new">Save and add new item</ds-menu-item>
</ds-menu>`,
  ),
}

export default meta

const Story = StoryFactory<Args>(meta)

export const Menu = Story({
  args: {},
  ...withRender(
    ({ ...args }) => `
<ds-button icon-right="caret-down" data-menu="menu-story">Save</ds-button>
<ds-menu id="menu-story" ${props(args, tag)}>
  <ds-menu-item value="close">Save and close</ds-menu-item>
  <ds-menu-item value="new">Save and add new item</ds-menu-item>
</ds-menu>`,
  ),
})
Menu.storyName = '🧩 Basic'

export const RichContent = Story({
  args: {},
  ...withRender(
    ({ ...args }) => `
<ds-button icon-right="caret-down" data-menu="menu-rich">Edit</ds-button>
<ds-menu id="menu-rich" ${props(args, tag)}>
  <ds-menu-item value="copy">
    <ds-icon name="copy" size="sm" slot="start"></ds-icon>
    Copy
    <span slot="end">Ctrl+C</span>
  </ds-menu-item>
  <ds-menu-item value="rename">
    <ds-icon name="edit" size="sm" slot="start"></ds-icon>
    Rename
    <span slot="end">F2</span>
  </ds-menu-item>
  <ds-divider></ds-divider>
  <ds-menu-item value="delete" disabled>
    <ds-icon name="trash" size="sm" slot="start"></ds-icon>
    Delete
  </ds-menu-item>
</ds-menu>`,
  ),
})
RichContent.storyName = '🧩 Icons, Shortcuts & Separator'

export const Links = Story({
  args: {},
  ...withRender(
    ({ ...args }) => `
<ds-button icon-right="caret-down" data-menu="menu-links">Go to</ds-button>
<ds-menu id="menu-links" ${props(args, tag)}>
  <ds-menu-item href="https://www.helvetia.com" target="_blank">helvetia.com</ds-menu-item>
  <ds-menu-item href="#settings">Settings</ds-menu-item>
  <ds-menu-item href="#anchor">This page</ds-menu-item>
</ds-menu>`,
  ),
})
Links.storyName = '🧩 Items as Links'

export const Submenu = Story({
  args: {},
  ...withRender(
    ({ ...args }) => `
<ds-button icon-right="caret-down" data-menu="menu-tree">Insert</ds-button>
<ds-menu id="menu-tree" ${props(args, tag)}>
  <ds-menu-item value="text">Text block</ds-menu-item>
  <ds-menu-item>
    Media
    <ds-menu slot="submenu">
      <ds-menu-item value="image">Image</ds-menu-item>
      <ds-menu-item value="video">Video</ds-menu-item>
    </ds-menu>
  </ds-menu-item>
  <ds-divider></ds-divider>
  <ds-menu-item value="table">Table</ds-menu-item>
</ds-menu>`,
  ),
})
Submenu.storyName = '🧩 Nested Submenu'

export const LongList = Story({
  args: {},
  ...withRender(
    ({ ...args }) => `
<ds-button icon-right="caret-down" data-menu="menu-long">Choose a canton</ds-button>
<ds-menu id="menu-long" ${props(args, tag)}>
  ${[
    'Aargau',
    'Appenzell Ausserrhoden',
    'Appenzell Innerrhoden',
    'Basel-Landschaft',
    'Basel-Stadt',
    'Bern',
    'Fribourg',
    'Geneva',
    'Glarus',
    'Graubünden',
    'Jura',
    'Lucerne',
    'Neuchâtel',
    'Nidwalden',
    'Obwalden',
    'Schaffhausen',
    'Schwyz',
    'Solothurn',
    'St. Gallen',
    'Thurgau',
    'Ticino',
    'Uri',
    'Valais',
    'Vaud',
    'Zug',
    'Zurich',
  ]
    .map(canton => `<ds-menu-item value="${canton}">${canton}</ds-menu-item>`)
    .join('\n  ')}
</ds-menu>`,
  ),
})
LongList.storyName = '🧩 Long List'

export const PlacementBottomEnd = Story({
  args: { placement: 'bottom-end' },
  ...withRender(
    ({ ...args }) => `
<ds-button icon-right="caret-down" data-menu="menu-bottom-end">bottom-end</ds-button>
<ds-menu id="menu-bottom-end" ${props(args, tag)}>
  <ds-menu-item value="a">Item A</ds-menu-item>
  <ds-menu-item value="b">Item B</ds-menu-item>
</ds-menu>`,
  ),
})
PlacementBottomEnd.storyName = '🧩 Placement: Bottom End'

export const PlacementTopStart = Story({
  args: { placement: 'top-start' },
  ...withRender(
    ({ ...args }) => `
<ds-button icon-right="caret-down" data-menu="menu-top-start">top-start</ds-button>
<ds-menu id="menu-top-start" ${props(args, tag)}>
  <ds-menu-item value="a">Item A</ds-menu-item>
  <ds-menu-item value="b">Item B</ds-menu-item>
</ds-menu>`,
  ),
})
PlacementTopStart.storyName = '🧩 Placement: Top Start'

export const PlacementRightStart = Story({
  args: { placement: 'right-start' },
  ...withRender(
    ({ ...args }) => `
<ds-button icon-right="caret-down" data-menu="menu-right-start">right-start</ds-button>
<ds-menu id="menu-right-start" ${props(args, tag)}>
  <ds-menu-item value="a">Item A</ds-menu-item>
  <ds-menu-item value="b">Item B</ds-menu-item>
</ds-menu>`,
  ),
})
PlacementRightStart.storyName = '🧩 Placement: Right Start'
