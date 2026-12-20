import type { JSX } from '@helvetia-design/core'
import type { Meta } from '@storybook/html-vite'
import { props, StoryFactory, withComponentControls, withRender } from '../../../utils'

type Args = JSX.DsChoiceList & { slot: string }

const covers = `
  <ds-choice-item value="a" label="Basic cover"></ds-choice-item>
  <ds-choice-item value="b" label="Extended cover" description="Adds glass and theft"></ds-choice-item>
  <ds-choice-item value="c" label="Premium cover" disabled></ds-choice-item>
  <ds-choice-item value="d" label="Premium plus" description="Not available in your region" disabled></ds-choice-item>`

const meta: Meta<Args> = {
  title: 'Components/Structure/ChoiceList/Variants',
  args: {
    accessibleName: 'Cover level',
    selection: 'single',
    value: 'b',
    slot: covers,
  },
  argTypes: {
    ...withComponentControls({ tag: 'ds-choice-list' }),
  },
  ...withRender(({ slot, ...args }) => `<ds-choice-list ${props(args)}>${slot}</ds-choice-list>`),
}

export default meta

const Story = StoryFactory<Args>(meta)

/**
 * STORIES
 * ------------------------------------------------------
 */
export const Basic = Story({})
Basic.storyName = '🧩 Basic'

export const LinksAndButtons = Story({
  args: {
    accessibleName: 'Documents',
    selection: 'none',
    value: '',
    slot: `
  <ds-choice-item value="a" label="Open policy" href="https://www.helvetia-baloise.com/"></ds-choice-item>
  <ds-choice-item value="b" label="Download certificate" description="PDF, 120 KB" href="#cert"></ds-choice-item>
  <ds-choice-item value="c" label="Report a claim"></ds-choice-item>
  <ds-choice-item value="d" label="Disabled link" href="#x" disabled></ds-choice-item>`,
  },
})
LinksAndButtons.storyName = '🧩 Links and Buttons'

export const SingleCheck = Story({ args: { accessibleName: 'Cover level', selection: 'single', value: 'b' } })
SingleCheck.storyName = '🧩 Single, Check'

export const SingleRadio = Story({
  args: { accessibleName: 'Cover level', selection: 'single', indicator: 'control', value: 'b' },
})
SingleRadio.storyName = '🧩 Single, Radio'

export const MultipleBox = Story({ args: { accessibleName: 'Add-ons', selection: 'multiple', value: 'a,b' } })
MultipleBox.storyName = '🧩 Multiple, Box'

export const MultipleCheck = Story({
  args: { accessibleName: 'Add-ons', selection: 'multiple', indicator: 'check', value: 'a,b' },
})
MultipleCheck.storyName = '🧩 Multiple, Check'

export const NoSelection = Story({ args: { accessibleName: 'Cover level', selection: 'single', value: '' } })
NoSelection.storyName = '🧩 No Selection'

export const Slots = Story({
  args: {
    accessibleName: 'Insurances',
    selection: 'multiple',
    value: 'b',
    slot: `
  <ds-choice-item value="a" label="Car insurance">
    <ds-icon slot="start" name="file"></ds-icon>
    <ds-badge slot="end" size="xs" value="3"></ds-badge>
  </ds-choice-item>
  <ds-choice-item value="b" label="Home insurance" description="Building and contents">
    <ds-icon slot="start" name="file"></ds-icon>
  </ds-choice-item>`,
  },
})
Slots.storyName = '🧩 Slots'

const food = `
  <ds-choice-group label="Fruit">
    <ds-choice-item value="apple" label="Apple"></ds-choice-item>
    <ds-choice-item value="banana" label="Banana"></ds-choice-item>
  </ds-choice-group>
  <ds-choice-group label="Vegetables">
    <ds-choice-item value="carrot" label="Carrot"></ds-choice-item>
    <ds-choice-item value="leek" label="Leek"></ds-choice-item>
  </ds-choice-group>`

export const Groups = Story({
  args: { accessibleName: 'Food', selection: 'single', value: 'banana', slot: food },
})
Groups.storyName = '🧩 Groups'

export const GroupsMultiple = Story({
  args: { accessibleName: 'Food', selection: 'multiple', value: 'apple,leek', slot: food },
})
GroupsMultiple.storyName = '🧩 Groups, Multiple'

export const Collapsible = Story({
  args: { accessibleName: 'Food', selection: 'single', value: 'banana', collapsible: true, slot: food },
})
Collapsible.storyName = '🧩 Collapsible Groups'

export const CollapsibleMultiple = Story({
  args: { accessibleName: 'Food', selection: 'multiple', value: 'apple,leek', collapsible: true, slot: food },
})
CollapsibleMultiple.storyName = '🧩 Collapsible Groups, Multiple'

export const GroupsNone = Story({
  args: {
    accessibleName: 'Service',
    selection: 'none',
    value: '',
    slot: `
  <ds-choice-group label="Policies">
    <ds-choice-item value="a" label="Open policy" href="#a"></ds-choice-item>
    <ds-choice-item value="b" label="Download certificate" href="#b"></ds-choice-item>
  </ds-choice-group>
  <ds-choice-group label="Claims">
    <ds-choice-item value="c" label="Report a claim"></ds-choice-item>
  </ds-choice-group>`,
  },
})
GroupsNone.storyName = '🧩 Groups, Links'

export const DisabledGroup = Story({
  args: {
    accessibleName: 'Food',
    selection: 'single',
    value: 'apple',
    slot: `
  <ds-choice-item value="all" label="Everything"></ds-choice-item>
  <ds-choice-group label="Fruit">
    <ds-choice-item value="apple" label="Apple"></ds-choice-item>
  </ds-choice-group>
  <ds-choice-group label="Vegetables (sold out)" disabled>
    <ds-choice-item value="carrot" label="Carrot"></ds-choice-item>
    <ds-choice-item value="leek" label="Leek"></ds-choice-item>
  </ds-choice-group>`,
  },
})
DisabledGroup.storyName = '🧩 Disabled Group, With Ungrouped Row'

export const WithoutDividers = Story({
  args: { accessibleName: 'Cover level', selection: 'single', dividers: false, value: 'a' },
})
WithoutDividers.storyName = '🧩 Without Dividers'

export const DarkSurface = Story({
  args: { accessibleName: 'Cover level', selection: 'single', value: 'b' },
  ...withRender(
    ({ slot, ...args }) => `
<div class="s-bg-inverted" style="--ds-surface: inverted; padding: 1rem">
  <ds-choice-list ${props(args)}>${slot}</ds-choice-list>
</div>`,
  ),
})
DarkSurface.storyName = '🧩 Dark Surface'

export const LongContent = Story({
  args: {
    accessibleName: 'Long content',
    selection: 'multiple',
    value: 'a,c',
    slot: `
  <ds-choice-item value="a" label="Pneumonoultramicroscopicsilicovolcanoconiosis-coverage"></ds-choice-item>
  <ds-choice-item
    value="b"
    label="A label that is long enough to wrap onto three lines on a narrow phone screen without breaking the marker"
    description="A description that is long enough to wrap onto a second line on a narrow screen"
  ></ds-choice-item>
  <ds-choice-item value="c" label="J"></ds-choice-item>
  <ds-choice-item value="d" label="Row with a long label and a badge that must not shrink">
    <ds-badge slot="end" size="xs" value="1284"></ds-badge>
  </ds-choice-item>`,
  },
})
LongContent.storyName = '🧩 Long Content'
