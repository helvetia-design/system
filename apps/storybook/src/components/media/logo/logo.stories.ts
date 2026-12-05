import type { JSX } from '@helvetia-design/core'
import type { Meta } from '@storybook/html-vite'
import { props, StoryFactory, withComponentControls, withRender } from '../../../utils'

type Args = JSX.DsLogo & { slot: string }

const meta: Meta<Args> = {
  title: 'Components/Media/Logo/Variants',
  args: {
    slot: '',
    animated: true,
  },
  argTypes: {
    ...withComponentControls({ tag: 'ds-logo' }),
  },
  ...withRender(({ slot, ...args }) => `<ds-logo ${props(args, 'ds-logo')}>${slot}</ds-logo>`),
}

export default meta

/**
 * STORIES
 * ------------------------------------------------------
 */

const Story = StoryFactory<Args>(meta)

export const Basic = Story({})
Basic.storyName = '🧩 Basic'

export const Brands = Story({
  ...withRender(
    () => `
<div class="flex gap-lg flex-direction-row" style="align-items: flex-start">
  <ds-logo brand="helvetia"></ds-logo>
  <ds-logo brand="baloise"></ds-logo>
</div>`,
  ),
})
Brands.storyName = '🧩 Brands'

export const Sizes = Story({
  ...withRender(
    () => `
<div class="flex gap-lg flex-direction-row" style="align-items: flex-start">
  <ds-logo size="sm"></ds-logo>
  <ds-logo></ds-logo>
  <ds-logo size="lg"></ds-logo>
</div>`,
  ),
})
Sizes.storyName = '🧩 Sizes'

export const Inverted = Story({
  ...withRender(
    () => `
<div class="bg-primary p-base">
  <ds-logo inverted></ds-logo>
</div>`,
  ),
})
Inverted.storyName = '🧩 Inverted'

export const Animated = Story({
  ...withRender(() => `<ds-logo animated></ds-logo>`),
})
Animated.storyName = '🧩 Animated'
