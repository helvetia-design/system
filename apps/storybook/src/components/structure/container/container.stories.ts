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
  <p>Page container (default) — content up to <code>--ds-alias-container-width-page</code> (1400px), gutter 16px to 64px.</p>
</div>
    `,
  ),
}

export default meta

const Story = StoryFactory<Args>(meta)

/**
 * STORIES — Container Variants
 * ——————————————————————————————
 * Each story demonstrates a different max-width constraint for layout needs.
 */

export const Basic = Story({})
Basic.storyName = '🌍 Page'

export const Narrow = Story({
  ...withRender(
    () => `
<div class="ds-container is-narrow bg-purple-2 p-base">
  <p>Narrow container — content up to <code>--ds-alias-container-width-narrow</code> (800px), gutter 16px to 48px.</p>
</div>
    `,
  ),
})
Narrow.storyName = '🌍 Narrow'

export const Full = Story({
  ...withRender(
    () => `
<div class="ds-container is-full bg-purple-2 p-base">
  <p>Full container — no maximum width, gutter 16px to 32px.</p>
</div>
    `,
  ),
})
Full.storyName = '🌍 Full'
