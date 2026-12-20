import type { Meta } from '@storybook/html-vite'
import { StoryFactory, withRender } from '../../../utils'

type Args = Record<string, unknown>

const meta: Meta<Args> = {
  title: 'Components/Structure/Container/Variants',
  args: {},
  argTypes: {},
  ...withRender(
    () => `
<div class="ds-container bg-purple-2 p-base">
  <p>Page container: content up to 1400 px, gutter 16 to 96 px.</p>
</div>
    `,
  ),
}

export default meta

const Story = StoryFactory<Args>(meta)

/**
 * STORIES — Container Variants
 * ——————————————————————————————
 * One story per use case: page, narrow and full.
 */

export const Basic = Story({})
Basic.storyName = '🌍 Page'

export const Narrow = Story({
  ...withRender(
    () => `
<div class="ds-container is-narrow bg-purple-2 p-base">
  <p>Narrow container: content up to 800 px, gutter 16 to 48 px.</p>
</div>
    `,
  ),
})
Narrow.storyName = '🌍 Narrow'

export const Full = Story({
  ...withRender(
    () => `
<div class="ds-container is-full bg-purple-2 p-base">
  <p>Full container: no max width, gutter 16 to 32 px.</p>
</div>
    `,
  ),
})
Full.storyName = '🌍 Full'
