import type { JSX } from '@helvetia-design/core'
import type { Meta } from '@storybook/html-vite'
import { props, StoryFactory, withComponentControls, withRender } from '../../../utils'

type Args = JSX.DsSpinner

const meta: Meta<Args> = {
  title: 'Components/Indicators/Spinner/Variants',
  args: {},
  argTypes: {
    ...withComponentControls({ tag: 'ds-spinner' }),
  },
  ...withRender(({ ...args }) => `<ds-spinner ${props(args, 'ds-spinner')}></ds-spinner>`),
}

export default meta

/**
 * STORIES
 * ------------------------------------------------------
 */

const Story = StoryFactory<Args>(meta)

export const Basic = Story()
Basic.storyName = '🧩 Basic'

export const Label = Story({
  args: { label: 'Almost ready for you', labelPosition: 'bottom' },
})
Label.storyName = '🧩 Label'

export const Circle = Story({
  args: { variation: 'circle' },
})
Circle.storyName = '🧩 Circle'

export const CircleLabelRight = Story({
  args: { variation: 'circle', label: 'Almost ready for you', labelPosition: 'right' },
})
CircleLabelRight.storyName = '🧩 Circle Label Right'

export const CircleLabelBottom = Story({
  args: { variation: 'circle', label: 'Almost ready for you', labelPosition: 'bottom' },
})
CircleLabelBottom.storyName = '🧩 Circle Label Bottom'

export const CircleSizes = Story({
  args: { variation: 'circle' },
  ...withRender(
    ({ ...args }) => `<div class="flex align-items-center gap-sm">
  <ds-spinner ${props(args, 'ds-spinner')} size="md"></ds-spinner>
  <ds-spinner ${props(args, 'ds-spinner')} size="sm"></ds-spinner>
</div>`,
  ),
})
CircleSizes.storyName = '🧩 Circle Sizes'

export const CircleInverted = Story({
  args: { variation: 'circle', inverted: true },
  ...withRender(
    ({ ...args }) => `<div class="bg-primary p-base">
  <ds-spinner ${props(args, 'ds-spinner')}></ds-spinner>
</div>`,
  ),
})
CircleInverted.storyName = '🧩 Circle Inverted'

export const LoadingButton = Story({
  args: {
    // place props here
  },
  ...withRender(() => `<ds-button loading="true" disabled="true">Button</ds-button>`),
})
LoadingButton.storyName = '🧩 Loading Button'

export const LoadingCard = Story({
  args: {
    // place props here
  },
  ...withRender(
    () => `<ds-card>
    <ds-card-content class="flex align-items-center flex-direction-column justify-content-center">
        <ds-spinner class="my-md"></ds-spinner>
        <ds-heading level="h5" space="all">Please wait...</ds-heading>
    </ds-card-content>
</ds-card>`,
  ),
})
LoadingCard.storyName = '🧩 Loading Card'
