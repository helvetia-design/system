import type { JSX } from '@helvetia-design/core'
import type { Meta } from '@storybook/html-vite'
import { props, StoryFactory, withComponentControls, withRender } from '../../../utils'

type Args = JSX.DsBadge

const tag = 'ds-badge'

const meta: Meta<Args> = {
  title: 'Components/Indicators/Badge/Variants',
  args: {
    value: 42,
    label: '42 unread messages',
  },
  argTypes: {
    ...withComponentControls({ tag }),
  },
  ...withRender(({ ...args }) => `<ds-badge ${props(args, tag)}></ds-badge>`),
}

export default meta

/**
 * STORIES
 * ------------------------------------------------------
 */

const Story = StoryFactory<Args>(meta)

export const Basic = Story()
Basic.storyName = '🧩 Basic'

export const WithIcon = Story({
  args: {
    color: 'success',
    icon: 'check',
    value: undefined,
    label: 'Completed',
  },
})
WithIcon.storyName = '🧩 With Icon'

export const Max = Story({
  args: {
    value: 150,
    max: 99,
    label: '150 unread messages',
  },
})
Max.storyName = '🧩 Max'

export const Dot = Story({
  args: {
    value: undefined,
    label: 'New activity',
  },
})
Dot.storyName = '🧩 Dot'

export const Pulse = Story({
  args: {
    pulse: true,
  },
})
Pulse.storyName = '🧩 Pulse'

export const Colors = Story({
  ...withRender(
    () => `<div class="ds-stack as-row" style="flex-wrap: wrap">
  <ds-badge color="danger" value="1" label="danger"></ds-badge>
  <ds-badge color="info" value="2" label="info"></ds-badge>
  <ds-badge color="success" value="3" label="success"></ds-badge>
  <ds-badge color="warning" value="4" label="warning"></ds-badge>
  <ds-badge color="primary" value="5" label="primary"></ds-badge>
  <ds-badge color="purple" value="6" label="purple"></ds-badge>
  <ds-badge color="red" value="7" label="red"></ds-badge>
  <ds-badge color="yellow" value="8" label="yellow"></ds-badge>
  <ds-badge color="green" value="9" label="green"></ds-badge>
  <ds-badge color="light-blue" value="10" label="light-blue"></ds-badge>
  <ds-badge color="disabled" value="11" label="disabled"></ds-badge>
  <ds-badge color="invalid" icon="alert-triangle" label="invalid"></ds-badge>
  <ds-badge color="done" label="done"></ds-badge>
</div>`,
  ),
})
Colors.storyName = '🧩 Colors'

export const Sizes = Story({
  ...withRender(
    () => `<div class="ds-stack as-row" style="flex-wrap: wrap">
  <ds-badge size="xs" value="1" label="1 unread message"></ds-badge>
  <ds-badge size="sm" value="2" label="2 unread messages"></ds-badge>
  <ds-badge size="base" value="3" label="3 unread messages"></ds-badge>
  <ds-badge size="lg" value="4" label="4 unread messages"></ds-badge>
</div>`,
  ),
})
Sizes.storyName = '🧩 Sizes'

export const ButtonBadge = Story({
  ...withRender(
    () => `
<div class="ds-stack as-row" style="flex-wrap: wrap">
  <ds-button>Inbox<ds-badge size="sm" value="3" label="3 unread messages"></ds-badge></ds-button>
  <ds-button>Alerts<ds-badge size="sm" color="danger" value="3" label="3 open alerts"></ds-badge></ds-button>
</div>`,
  ),
})
ButtonBadge.storyName = '🧩 In a Button'

export const TabBadge = Story({
  ...withRender(
    () => `
<ds-tabs>
  <ds-tab name="a">Inbox<ds-badge size="sm" value="3" label="3 unread messages"></ds-badge></ds-tab>
  <ds-tab name="b">Alerts<ds-badge size="sm" color="danger" value="12" label="12 open alerts"></ds-badge></ds-tab>
  <ds-tab-panel for="a">Content A</ds-tab-panel>
  <ds-tab-panel for="b">Content B</ds-tab-panel>
</ds-tabs>`,
  ),
})
TabBadge.storyName = '🧩 In a Tab'

export const CardBadge = Story({
  ...withRender(
    () => `
<ds-card>
  <ds-badge slot="badge" size="sm" value="3" label="3 new offers"></ds-badge>
  <ds-card-header>
    <ds-card-title>Offers</ds-card-title>
  </ds-card-header>
  <ds-card-content>
    Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et
    dolore magna aliqua.
  </ds-card-content>
</ds-card>`,
  ),
})
CardBadge.storyName = '🧩 In a Card'

export const ListBadges = Story({
  ...withRender(
    () => `
<ds-list ordered>
  <ds-item label="Personal data" description="Completed">
    <ds-badge color="done" slot="icon" label="Step 1, completed"></ds-badge>
  </ds-item>
  <ds-item label="Coverage" description="Current step">
    <ds-badge color="primary" slot="icon" value="2"></ds-badge>
  </ds-item>
  <ds-item label="Payment" description="Open">
    <ds-badge color="disabled" slot="icon" value="3"></ds-badge>
  </ds-item>
</ds-list>`,
  ),
})
ListBadges.storyName = '🧩 List Steps'
