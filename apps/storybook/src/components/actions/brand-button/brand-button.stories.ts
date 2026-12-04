import type { JSX } from '@helvetia-design/core'
import type { Meta } from '@storybook/html-vite'
import { props, StoryFactory, withComponentControls, withRender } from '../../../utils'

type Args = JSX.DsBrandButton & { slot: string }

const tag = 'ds-brand-button'
const purple = '/assets/images/brand-icons/electric-car-ins-purple.svg'
const red = '/assets/images/brand-icons/motorbike-red.svg'
const yellow = '/assets/images/brand-icons/car-tangerine.svg'
const green = '/assets/images/brand-icons/camper-green.svg'

// CSS-only markup: the native element carries the classes, the icon stays a ds-brand-icon
const html = (
  color: string,
  icon: string,
  label: string,
  extra = '',
  iconAttrs = '',
) => `<button class="ds-button ds-brand-button is-brand-${color}${extra}">
  <ds-brand-icon src="${icon}" color="${color}"${iconAttrs}></ds-brand-icon>
  ${label}
</button>`

const meta: Meta<Args> = {
  title: 'Components/Actions/BrandButton/Variants',
  args: {
    slot: 'Electric car insurance',
    color: 'purple',
    icon: purple,
  },
  argTypes: {
    ...withComponentControls({ tag }),
  },
  ...withRender(({ slot, color, icon, size }) =>
    html(
      color ?? 'purple',
      icon ?? purple,
      slot,
      size === 'lg' ? ' has-icon-lg' : '',
      size === 'lg' ? ' size="lg"' : '',
    ),
  ),
}

export default meta

/**
 * STORIES
 * ------------------------------------------------------
 */

const Story = StoryFactory<Args>(meta)

export const Basic = Story({
  ...withRender(({ slot, ...args }) => `<ds-brand-button ${props(args, tag)}>${slot}</ds-brand-button>`),
})
Basic.storyName = '🧩 Basic'

export const BasicHtml = Story({})
BasicHtml.storyName = '🌍 Basic'

export const Colors = Story({
  ...withRender(
    () => `<ds-button-group>
  <ds-brand-button color="purple" icon="${purple}">Electric car insurance</ds-brand-button>
  <ds-brand-button color="red" icon="${red}">Motorbike insurance</ds-brand-button>
  <ds-brand-button color="yellow" icon="${yellow}">Car insurance</ds-brand-button>
  <ds-brand-button color="green" icon="${green}">Camper insurance</ds-brand-button>
</ds-button-group>`,
  ),
})
Colors.storyName = '🧩 Colors'

export const ColorsHtml = Story({
  ...withRender(
    () => `<div class="ds-buttons">
${html('purple', purple, 'Electric car insurance')}
${html('red', red, 'Motorbike insurance')}
${html('yellow', yellow, 'Car insurance')}
${html('green', green, 'Camper insurance')}
</div>`,
  ),
})
ColorsHtml.storyName = '🌍 Colors'

export const Sizes = Story({
  ...withRender(
    () => `<ds-button-group>
  <ds-brand-button color="purple" icon="${purple}">Base</ds-brand-button>
  <ds-brand-button color="purple" icon="${purple}" size="lg">Large</ds-brand-button>
</ds-button-group>`,
  ),
})
Sizes.storyName = '🧩 Sizes'

export const SizesHtml = Story({
  ...withRender(
    () => `<div class="ds-buttons">
${html('purple', purple, 'Base')}
${html('purple', purple, 'Large', ' has-icon-lg', ' size="lg"')}
</div>`,
  ),
})
SizesHtml.storyName = '🌍 Sizes'

export const States = Story({
  ...withRender(
    () => `<ds-button-group>
  <ds-brand-button color="yellow" icon="${yellow}" disabled>Disabled base</ds-brand-button>
  <ds-brand-button color="yellow" icon="${yellow}" size="lg" disabled>Disabled lg</ds-brand-button>
  <ds-brand-button color="yellow" icon="${yellow}" loading>Loading base</ds-brand-button>
  <ds-brand-button color="yellow" icon="${yellow}" size="lg" loading>Loading lg</ds-brand-button>
</ds-button-group>`,
  ),
})
States.storyName = '🧩 States'

export const Link = Story({
  ...withRender(
    () => `<ds-button-group>
  <ds-brand-button color="green" icon="${green}" href="https://www.helvetia.com" target="_blank" rel="noopener">Camper insurance</ds-brand-button>
</ds-button-group>`,
  ),
})
Link.storyName = '🧩 Link'

export const Group = Story({
  ...withRender(
    () => `<ds-button-group>
  <ds-brand-button color="purple" icon="${purple}">Electric car insurance</ds-brand-button>
  <ds-brand-button color="red" icon="${red}">Motorbike insurance</ds-brand-button>
  <ds-brand-button color="yellow" icon="${yellow}">Car insurance</ds-brand-button>
</ds-button-group>`,
  ),
})
Group.storyName = '🧩 Group'
