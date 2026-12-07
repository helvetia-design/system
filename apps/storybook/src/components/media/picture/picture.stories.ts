import type { Meta } from '@storybook/html-vite'
import { StoryFactory, withRender } from '../../../utils'

type Args = Record<string, never>

const meta: Meta<Args> = {
  title: 'Components/Media/Picture/Variants',
  ...withRender(
    () => `
<picture style="width: 240px">
  <img src="/assets/images/placeholder-square.png" alt="Family house with a garden" />
</picture>`,
  ),
}

export default meta

/**
 * STORIES
 * ------------------------------------------------------
 */

const Story = StoryFactory<Args>(meta)

export const Basic = Story({})
Basic.storyName = '🌍 Basic'

export const Small = Story({
  ...withRender(
    () => `
<picture class="is-sm" style="width: 240px">
  <img src="/assets/images/placeholder-square.png" alt="Family house with a garden" />
</picture>`,
  ),
})
Small.storyName = '🌍 Small'
