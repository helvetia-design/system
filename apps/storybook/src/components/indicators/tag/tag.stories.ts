import type { JSX } from '@helvetia-design/core'
import type { Meta } from '@storybook/html-vite'
import { createCssMappings, cssClasses, props, StoryFactory, withComponentControls, withRender } from '../../../utils'

type Args = JSX.DsTag & { slot: string }

const tag = 'ds-tag'
const css = createCssMappings(tag)

const meta: Meta<Args> = {
  title: 'Components/Indicators/Tag/Variants',
  args: {
    slot: 'Kfz-Versicherung',
    color: 'primary',
  },
  argTypes: {
    ...withComponentControls({ tag: 'ds-tag' }),
  },
  ...withRender(
    ({ slot, ...args }) => `
<span ${cssClasses(
      {
        ...css('color', (color: string) => `is-${color}`),
        ...css('size', (size: string) => `is-${size}`),
      },
      args,
      'ds-tag',
    )}>
  ${slot}
</span>
`,
  ),
}

export default meta

/**
 * STORIES
 * ------------------------------------------------------
 */

const Story = StoryFactory<Args>(meta)

export const Basic = Story({
  ...withRender(({ slot, ...args }) => `<ds-tag ${props(args, tag)}>${slot}</ds-tag>`),
})
Basic.storyName = '🧩 Basic'

export const BasicHtml = Story({})
BasicHtml.storyName = '🌍 Basic'

export const Colors = Story({
  ...withRender(
    () => `
<div class="ds-tags my-sm">
  <ds-tag color="grey">Grey</ds-tag>
  <ds-tag color="primary">Primary</ds-tag>
</div>
<div class="ds-tags my-sm">
  <ds-tag color="purple-light">Purple</ds-tag>
  <ds-tag color="red-light">Red</ds-tag>
  <ds-tag color="yellow-light">Yellow</ds-tag>
  <ds-tag color="green-light">Green</ds-tag>
</div>
<div class="ds-tags my-sm">
  <ds-tag color="purple-dark">Purple</ds-tag>
  <ds-tag color="red-dark">Red</ds-tag>
  <ds-tag color="yellow-dark">Yellow</ds-tag>
  <ds-tag color="green-dark">Green</ds-tag>
</div>
<div class="s-bg-inverted">
  <ds-tag color="white">White</ds-tag>
</div>
    `,
  ),
})
Colors.storyName = '🧩 Colors'

export const ColorsHtml = Story({
  ...withRender(
    () => `
<div class="ds-tags my-sm">
  <span class="ds-tag is-grey">Grey</span>
  <span class="ds-tag is-primary">Primary</span>
</div>
<div class="ds-tags my-sm">
  <span class="ds-tag is-purple-light">Purple</span>
  <span class="ds-tag is-red-light">Red</span>
  <span class="ds-tag is-yellow-light">Yellow</span>
  <span class="ds-tag is-green-light">Green</span>
</div>
<div class="ds-tags my-sm">
  <span class="ds-tag is-purple-dark">Purple</span>
  <span class="ds-tag is-red-dark">Red</span>
  <span class="ds-tag is-yellow-dark">Yellow</span>
  <span class="ds-tag is-green-dark">Green</span>
</div>
    `,
  ),
})
ColorsHtml.storyName = '🌍 Colors'

export const Sizes = Story({
  ...withRender(
    () => `
<div class="ds-tags my-sm">
  <ds-tag size="sm" color="grey">Small</ds-tag>
  <ds-tag size="base" color="grey">Base</ds-tag>
  <ds-tag size="lg" color="grey">Large</ds-tag>
</div>`,
  ),
})
Sizes.storyName = '🧩 Sizes'

export const SizesHtml = Story({
  ...withRender(
    () => `
<div class="ds-tags my-sm">
  <span class="ds-tag is-sm is-grey">Small</span>
  <span class="ds-tag is-base is-grey">Base</span>
  <span class="ds-tag is-lg is-grey">Large</span>
</div>`,
  ),
})
SizesHtml.storyName = '🌍 Sizes'

export const WithIcon = Story({
  args: {
    icon: 'info-circle',
    color: 'purple-light',
    slot: 'Kfz-Versicherung',
  },
  ...withRender(({ slot, ...args }) => `<ds-tag ${props(args, tag)}>${slot}</ds-tag>`),
})
WithIcon.storyName = '🧩 With Icon'

export const Closable = Story({
  args: {
    closable: true,
    color: 'grey',
  },
  ...withRender(({ slot, ...args }) => `<ds-tag ${props(args, tag)}>${slot}</ds-tag>`),
})
Closable.storyName = '🧩 Closable'

export const Selectable = Story({
  args: {
    selectable: true,
    color: 'grey',
    slot: 'Home contents',
  },
  ...withRender(({ slot, ...args }) => `<ds-tag ${props(args, tag)}>${slot}</ds-tag>`),
})
Selectable.storyName = '🧩 Selectable'

export const Count = Story({
  args: {
    count: 12,
    color: 'purple-light',
    slot: 'Auto',
  },
  ...withRender(({ slot, ...args }) => `<ds-tag ${props(args, tag)}>${slot}</ds-tag>`),
})
Count.storyName = '🧩 Count'

export const TagGroup = Story({
  ...withRender(
    () => `
<ds-tag-group>
  <ds-tag color="purple-light">Auto</ds-tag>
  <ds-tag color="purple-light">Home contents</ds-tag>
  <ds-tag color="purple-light">Liability</ds-tag>
</ds-tag-group>`,
  ),
})
TagGroup.storyName = '🧩 Tag Group'

export const TagGroupHtml = Story({
  ...withRender(
    () => `
<div class="ds-tags">
  <span class="ds-tag is-purple-light">Auto</span>
  <span class="ds-tag is-purple-light">Home contents</span>
  <span class="ds-tag is-purple-light">Liability</span>
</div>`,
  ),
})
TagGroupHtml.storyName = '🌍 Tag Group'

export const Truncated = Story({
  ...withRender(
    () => `
<div style="width: 7.5rem">
  <ds-tag color="grey">Kfz-Haftpflichtversicherungsbeitragsrückerstattung</ds-tag>
</div>`,
  ),
})
Truncated.storyName = '🧩 Truncated'
