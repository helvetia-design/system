import type { JSX } from '@helvetia-design/core'
import type { Meta } from '@storybook/html-vite'
import { props, StoryFactory, withComponentControls, withRender } from '../../../utils'

type Args = JSX.DsStatusLabel & { slot: string }

const tag = 'ds-status-label'

const meta: Meta<Args> = {
  title: 'Components/Indicators/Status-label/Variants',
  args: {
    slot: 'Paid',
    color: 'success',
    icon: 'check',
  },
  argTypes: {
    ...withComponentControls({ tag }),
  },
  ...withRender(({ slot, ...args }) => `<ds-status-label ${props(args, tag)}>${slot}</ds-status-label>`),
}

export default meta

/**
 * STORIES
 * ------------------------------------------------------
 */

const Story = StoryFactory<Args>(meta)

export const Basic = Story()
Basic.storyName = '🧩 Basic'

export const ColorsApps = Story({
  ...withRender(
    () => `
<div class="ds-stack as-row" style="flex-wrap: wrap">
  <ds-status-label color="grey" icon="info-circle">Draft</ds-status-label>
  <ds-status-label color="info" icon="info-circle">In review</ds-status-label>
  <ds-status-label color="success" icon="check">Paid</ds-status-label>
  <ds-status-label color="warning" icon="clock">Pending</ds-status-label>
  <ds-status-label color="danger" icon="alert-triangle">Overdue</ds-status-label>
</div>`,
  ),
})
ColorsApps.storyName = '🧩 Colors (apps)'

export const ColorsWebsite = Story({
  ...withRender(
    () => `
<div class="ds-stack as-row" style="flex-wrap: wrap">
  <ds-status-label color="primary-dark" icon="star-full">Bestseller</ds-status-label>
  <ds-status-label color="purple-light" icon="star-full">Bestseller</ds-status-label>
  <ds-status-label color="purple-dark" icon="star-full">Bestseller</ds-status-label>
  <ds-status-label color="red-light" icon="star-full">Bestseller</ds-status-label>
  <ds-status-label color="red-dark" icon="star-full">Bestseller</ds-status-label>
  <ds-status-label color="yellow-light" icon="star-full">Bestseller</ds-status-label>
  <ds-status-label color="yellow-dark" icon="star-full">Bestseller</ds-status-label>
  <ds-status-label color="green-light" icon="star-full">Bestseller</ds-status-label>
  <ds-status-label color="green-dark" icon="star-full">Bestseller</ds-status-label>
</div>`,
  ),
})
ColorsWebsite.storyName = '🧩 Colors (website)'

export const Sizes = Story({
  ...withRender(
    () => `
<div class="ds-stack as-row" style="flex-wrap: wrap">
  <ds-status-label size="xs" color="success" icon="check">Paid</ds-status-label>
  <ds-status-label size="sm" color="success" icon="check">Paid</ds-status-label>
  <ds-status-label size="base" color="success" icon="check">Paid</ds-status-label>
</div>`,
  ),
})
Sizes.storyName = '🧩 Sizes'

export const IconOnly = Story({
  ...withRender(
    () => `
<div class="ds-stack as-row" style="flex-wrap: wrap">
  <ds-status-label size="xs" color="success" icon="check" label="Paid"></ds-status-label>
  <ds-status-label size="sm" color="success" icon="check" label="Paid"></ds-status-label>
  <ds-status-label size="base" color="success" icon="check" label="Paid"></ds-status-label>
</div>`,
  ),
})
IconOnly.storyName = '🧩 Icon only'

export const BadgeSlot = Story({
  ...withRender(
    () => `
<div class="ds-stack as-row" style="flex-wrap: wrap">
  <ds-status-label color="warning" icon="clock">Pending<ds-badge slot="badge" size="sm" icon="info-circle" color="warning" label="More info"></ds-badge></ds-status-label>
  <ds-status-label size="sm" color="danger" icon="alert-triangle">Overdue<ds-badge slot="badge" size="xs" icon="bell" color="danger" label="Reminder sent"></ds-badge></ds-status-label>
</div>`,
  ),
})
BadgeSlot.storyName = '🧩 Badge slot'

export const Truncated = Story({
  ...withRender(
    () => `
<div style="width: 7.5rem">
  <ds-status-label color="info">Kfz-Haftpflichtversicherungsbeitragsrückerstattung</ds-status-label>
</div>`,
  ),
})
Truncated.storyName = '🧩 Truncated'
