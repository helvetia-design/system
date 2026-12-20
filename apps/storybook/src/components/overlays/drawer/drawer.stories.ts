import type { JSX } from '@helvetia-design/core'
import type { Meta } from '@storybook/html-vite'
import { props, StoryFactory, withComponentControls, withRender } from '../../../utils'

type Args = JSX.DsDrawer & { slot: string }

const tag = 'ds-drawer'

const meta: Meta<Args> = {
  title: 'Components/Overlays/Drawer/Variants',
  args: {
    slot: 'Drawer content',
    open: false,
    closable: true,
    backdropDismiss: true,
  },
  argTypes: {
    ...withComponentControls({ tag }),
  },
  ...withRender(({ slot, ...args }) => `<ds-drawer ${props(args, tag)}>${slot}</ds-drawer>`),
}

export default meta

const Story = StoryFactory<Args>(meta)

export const Drawer = Story({
  ...withRender(
    ({ slot, ...args }) => `
<ds-drawer id="drawer-basic" ${props(args, tag)}>${slot}</ds-drawer>

<!-- Trigger -->
<ds-button onclick="document.getElementById('drawer-basic').present()">
  Open Drawer
</ds-button>
    `,
  ),
})
Drawer.storyName = '🧩 Basic'

export const Heading = Story({
  args: {
    heading: 'Sort by',
  },
  ...withRender(
    ({ slot, ...args }) => `
<ds-button onclick="document.getElementById('drawer-heading').present()">Open Drawer</ds-button>
<ds-drawer id="drawer-heading" ${props(args, tag)}>${slot}</ds-drawer>
    `,
  ),
})
Heading.storyName = '🧩 Heading'

export const HeadingChoiceList = Story({
  args: {
    heading: 'Sort by',
  },
  ...withRender(
    ({ slot, ...args }) => `
<ds-button onclick="document.getElementById('drawer-choice-list').present()">Open Drawer</ds-button>
<ds-drawer id="drawer-choice-list" ${props(args, tag)}>
  <ds-choice-list accessible-name="Sort by" selection="single" value="date">
    <ds-choice-item value="name" label="Name"></ds-choice-item>
    <ds-choice-item value="date" label="Date"></ds-choice-item>
    <ds-choice-item value="size" label="Size"></ds-choice-item>
    <ds-choice-item value="type" label="Type"></ds-choice-item>
  </ds-choice-list>
</ds-drawer>
    `,
  ),
})
HeadingChoiceList.storyName = '🧩 Heading with Choice List'

export const RichContent = Story({
  args: {
    label: 'Filter options',
    container: 'compact',
  },
  ...withRender(
    ({ slot, ...args }) => `
<ds-button onclick="document.getElementById('drawer-rich').present()">Open Drawer</ds-button>
<ds-drawer id="drawer-rich" ${props(args, tag)}>
  <h3 class="ds-title mb-base">Filter options</h3>
  <ds-choice-list accessible-name="Filter options" selection="multiple">
    <ds-choice-item value="a" label="Category A"></ds-choice-item>
    <ds-choice-item value="b" label="Category B"></ds-choice-item>
    <ds-choice-item value="c" label="Category C"></ds-choice-item>
  </ds-choice-list>
  <ds-button-group align="right">
    <ds-button color="tertiary">Cancel</ds-button>
    <ds-button color="primary">Apply</ds-button>
  </ds-button-group>
</ds-drawer>
    `,
  ),
})
RichContent.storyName = '🧩 Rich Content'

export const Container = Story({
  args: {
    label: 'Container sizes',
    container: 'fluid',
    slot: 'This drawer uses different container widths. Change the container prop to see the effect.',
  },
  ...withRender(
    ({ slot, ...args }) => `
<ds-button onclick="document.getElementById('drawer-container').present()">Open Drawer</ds-button>
<ds-drawer id="drawer-container" ${props(args, tag)}>${slot}</ds-drawer>
    `,
  ),
})
Container.storyName = '🧩 Container Sizes'
