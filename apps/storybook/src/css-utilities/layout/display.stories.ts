import type { Meta } from '@storybook/html-vite'
import { StoryFactory, withRender } from '../../utils'

const meta: Meta = {
  title: 'CSS Utilities/Layout/Display',
  tags: ['!dev'],
}

export default meta

const Story = StoryFactory(meta)

export const Hidden = Story({
  ...withRender(
    () => `<div class="flex gap-base">
  <div class="hidden bg-red p-base radius">1</div>
  <div class="bg-red p-base radius">2</div>
  <div class="bg-red p-base radius">3</div>
</div>`,
  ),
})
export const Block = Story({
  ...withRender(
    () => `<div class="block bg-red text-align-center p-base radius mb-base">1</div>
<div class="block bg-red text-align-center p-base radius mb-base">2</div>
<div class="block bg-red text-align-center p-base radius mb-base">3</div>`,
  ),
})
export const Inline = Story({
  ...withRender(
    () => `<div class="inline bg-red text-align-center p-base radius mx-base">1</div>
<div class="inline bg-red text-align-center p-base radius">2</div>
<div class="inline bg-red text-align-center p-base radius mx-base">3</div>`,
  ),
})
export const InlineBlock = Story({
  ...withRender(
    () => `<div class="inline-block bg-red text-align-center p-base radius">1</div>
<div class="inline-block bg-red text-align-center p-base radius mx-base">2</div>
<div class="inline-block bg-red text-align-center p-base radius">3</div>`,
  ),
})
export const Flex = Story({
  ...withRender(
    () => `<div class="flex gap-base">
    <div class="flex-1 bg-red text-align-center p-base radius">1</div>
    <div class="flex-1 bg-red text-align-center p-base radius">2</div>
    <div class="flex-1 bg-red text-align-center p-base radius">3</div>
</div>`,
  ),
})
export const InlineFlex = Story({
  ...withRender(
    () => `<div class="inline-flex gap-base">
    <div class="flex-1 bg-red text-align-center p-base radius">1</div>
    <div class="flex-1 bg-red text-align-center p-base radius">2</div>
    <div class="flex-1 bg-red text-align-center p-base radius">3</div>
</div>`,
  ),
})
export const Responsive = Story({
  ...withRender(
    () => `<div class="bg-yellow-2 p-sm mb-sm md:hidden">hidden-md-up</div>
<div class="bg-yellow-3 p-sm mb-sm lg:hidden">hidden-lg-up</div>
<div class="bg-yellow-4 p-sm mb-sm xl:hidden">hidden-xl-up</div>
<div class="bg-red-2 p-sm mb-sm until-md:hidden">hidden-until-md</div>
<div class="bg-red-3 p-sm mb-sm until-lg:hidden">hidden-until-lg</div>
<div class="bg-red-4 p-sm mb-sm until-xl:hidden">hidden-until-xl</div>`,
  ),
})
