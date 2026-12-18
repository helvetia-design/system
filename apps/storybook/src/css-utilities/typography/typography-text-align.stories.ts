import type { Meta } from '@storybook/html-vite'
import { StoryFactory, withRender } from '../../utils'

const meta: Meta = {
  title: 'CSS Utilities/Typography/Text Align',
  tags: ['!dev'],
}

export default meta

const Story = StoryFactory(meta)

export const Examples = Story({
  ...withRender(
    () => `<p class="text-align-left">left</p>
<p class="text-align-center">centered</p>
<p class="text-align-right">right</p>`,
  ),
})
export const Responsive = Story({
  ...withRender(
    () => `<p class="until-md:text-align-right">right until md</p>
<p class="md:text-align-right">right from md</p>
<p class="lg:text-align-right">right from lg</p>`,
  ),
})
