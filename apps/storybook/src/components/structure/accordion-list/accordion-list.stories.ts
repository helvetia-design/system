import type { JSX } from '@helvetia-design/core'
import type { Meta } from '@storybook/html-vite'
import {
  BrandIconContactPurple,
  BrandIconCustomerBenefitsPurple,
  BrandIconMobilePaymentDebitCreditCardPurple,
} from '@helvetia-design/assets'
import { StoryFactory, lorem1, props, withComponentControls, withRender } from '../../../utils'

type Args = JSX.DsAccordionList & { slotContent: string }

const meta: Meta<Args> = {
  title: 'Components/Structure/Accordion List/Variants',
  args: {
    slotContent: lorem1,
  },
  argTypes: {
    ...withComponentControls({ tag: 'ds-accordion-list' }),
  },
}

export default meta

/**
 * STORIES
 * ------------------------------------------------------
 */

const Story = StoryFactory<Args>(meta)

export const Basic = Story({
  args: {
    group: 'faq',
  },
  ...withRender(
    ({ slotContent, ...args }) => `
<ds-accordion-list ${props(args, 'ds-accordion-list')}>
  <span slot="summary">How do I calculate the sum insured of my household contents?</span>
  <p slot="content">${slotContent}</p>
</ds-accordion-list>
<ds-accordion-list ${props(args, 'ds-accordion-list')} marker="plus-minus">
  <span slot="summary">Which belongings are covered?</span>
  <p slot="content">${slotContent}</p>
</ds-accordion-list>
<ds-accordion-list ${props(args, 'ds-accordion-list')} marker-position="left">
  <span slot="summary">What happens if I move?</span>
  <p slot="content">${slotContent}</p>
</ds-accordion-list>`,
  ),
})
Basic.storyName = '🧩 Basic'

export const Nested = Story({
  ...withRender(
    ({ slotContent, ...args }) => `
<ds-accordion-list ${props(args, 'ds-accordion-list')}>
  <span slot="summary">Switzerland</span>
  <ds-accordion-list slot="content" summary-level="h4">
    <span slot="summary">Bern</span>
    <p slot="content">${slotContent}</p>
  </ds-accordion-list>
  <ds-accordion-list slot="content" summary-level="h4">
    <span slot="summary">Zurich</span>
    <p slot="content">${slotContent}</p>
  </ds-accordion-list>
</ds-accordion-list>
<ds-accordion-list ${props(args, 'ds-accordion-list')}>
  <span slot="summary">Belgium</span>
  <ds-accordion-list slot="content" summary-level="h4">
    <span slot="summary">Brussels</span>
    <p slot="content">${slotContent}</p>
  </ds-accordion-list>
  <ds-accordion-list slot="content" summary-level="h4">
    <span slot="summary">Antwerp</span>
    <p slot="content">${slotContent}</p>
  </ds-accordion-list>
</ds-accordion-list>`,
  ),
})
Nested.storyName = '🧩 Nested'

export const Large = Story({
  args: {
    size: 'lg',
  },
  ...withRender(
    ({ slotContent, ...args }) => `
<ds-accordion-list ${props(args, 'ds-accordion-list')}>
  <span slot="summary">How do I calculate the sum insured of my household contents?</span>
  <p slot="content">${slotContent}</p>
</ds-accordion-list>
<ds-accordion-list ${props(args, 'ds-accordion-list')}>
  <span slot="summary">Which belongings are covered?</span>
  <p slot="content">${slotContent}</p>
</ds-accordion-list>`,
  ),
})
Large.storyName = '🧩 Large'

export const InList = Story({
  ...withRender(
    ({ slotContent, ...args }) => `
<ds-list size="lg">
  <li>
    <ds-accordion-list ${props(args, 'ds-accordion-list')}>
      <span slot="summary">How do I calculate the sum insured of my household contents?</span>
      <p slot="content">${slotContent}</p>
    </ds-accordion-list>
  </li>
  <li>
    <ds-accordion-list ${props(args, 'ds-accordion-list')}>
      <span slot="summary">Which belongings are covered?</span>
      <p slot="content">${slotContent}</p>
    </ds-accordion-list>
  </li>
</ds-list>`,
  ),
})
InList.storyName = '🧩 In a List'

export const Inverted = Story({
  args: {
    inverted: true,
  },
  ...withRender(
    ({ slotContent, ...args }) => `
<div class="bg-primary p-base">
  <ds-accordion-list ${props(args, 'ds-accordion-list')}>
    <span slot="summary">How do I calculate the sum insured of my household contents?</span>
    <p slot="content">${slotContent}</p>
  </ds-accordion-list>
  <ds-accordion-list ${props(args, 'ds-accordion-list')} open>
    <span slot="summary">Which belongings are covered?</span>
    <p slot="content">${slotContent}</p>
  </ds-accordion-list>
</div>`,
  ),
})
Inverted.storyName = '🧩 Inverted'

export const Disabled = Story({
  args: {
    disabled: true,
  },
  ...withRender(
    ({ slotContent, ...args }) => `
<ds-accordion-list ${props(args, 'ds-accordion-list')}>
  <span slot="summary">Legal protection (not part of your plan)</span>
  <p slot="content">${slotContent}</p>
</ds-accordion-list>
<ds-accordion-list ${props(args, 'ds-accordion-list')} marker="plus">
  <span slot="summary">Travel insurance (not part of your plan)</span>
  <p slot="content">${slotContent}</p>
</ds-accordion-list>`,
  ),
})
Disabled.storyName = '🧩 Disabled'

const iconRow = (svg: string, title: string, content: string, args: object) => `
<ds-accordion-list ${props(args, 'ds-accordion-list')}>
  <span slot="summary" class="flex align-items-center gap-normal">
    <ds-brand-icon size="sm" svg='${svg}'></ds-brand-icon>
    ${title}
  </span>
  <p slot="content">${content}</p>
</ds-accordion-list>`

export const BrandIcons = Story({
  args: {
    marker: 'plus',
    size: 'lg',
  },
  ...withRender(
    ({ slotContent, ...args }) => `
${iconRow(BrandIconMobilePaymentDebitCreditCardPurple, 'Payment options', slotContent, args)}${iconRow(BrandIconCustomerBenefitsPurple, 'Customer benefits', slotContent, args)}${iconRow(BrandIconContactPurple, 'Contact us', slotContent, args)}`,
  ),
})
BrandIcons.storyName = '🧩 Brand Icons'
