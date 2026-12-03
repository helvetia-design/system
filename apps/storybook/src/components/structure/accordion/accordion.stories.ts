import type { JSX } from '@helvetia-design/core'
import type { Meta } from '@storybook/html-vite'
import { StoryFactory, lorem1, props, withComponentControls, withRender } from '../../../utils'

type Args = JSX.DsAccordion & { slotSummary: string; slotContent: string }

const meta: Meta<Args> = {
  title: 'Components/Structure/Accordion/Variants',
  args: {
    slotSummary: 'Accordion Summary',
    slotContent: lorem1,
  },
  argTypes: {
    ...withComponentControls({ tag: 'ds-accordion' }),
  },
  ...withRender(
    ({ slotSummary, slotContent, ...args }) => `
<ds-accordion ${props(args, 'ds-accordion')}>
  <div slot="summary">${slotSummary}</div>
  <div slot="content" class="py-base">${slotContent}</div>
</ds-accordion>`,
  ),
}

export default meta

/**
 * STORIES
 * ------------------------------------------------------
 */

const Story = StoryFactory<Args>(meta)

export const Basic = Story({
  args: {
    summaryTitle: true,
  },
})
Basic.storyName = '🧩 Basic'

export const PlusMarkerAccordion = Story({
  args: {
    marker: 'plus',
    summaryTitle: true,
  },
})
PlusMarkerAccordion.storyName = '🧩 Plus Marker Accordion'

export const LeftMarkerAccordion = Story({
  args: {
    marker: 'plus-minus',
    markerPosition: 'left',
    summaryTitle: true,
  },
})
LeftMarkerAccordion.storyName = '🧩 Left Marker Accordion'

export const DisabledAccordion = Story({
  args: {
    disabled: true,
    summaryTitle: true,
  },
})
DisabledAccordion.storyName = '🧩 Disabled Accordion'

export const StackAccordion = Story({
  args: {},
  ...withRender(
    ({ slotSummary, slotContent, ...args }) => `
<ds-card>
  <ds-card-content>
    <ds-accordion ${props(args, 'ds-accordion')}>
      <div slot="summary" class="ds-stack as-row">
        <ds-icon
          svg='&lt;svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" focusable="false" aria-hidden="true"&gt;&lt;path fill="none" d="M0 0h40v40H0z"/&gt;&lt;g&gt;&lt;path d="M27 28h5v3a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1zM8 28h5v3a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1z" fill="#000d6e"/&gt;&lt;rect x="31" y="14" width="3" height="2" rx="0.5" fill="#1b5951"/&gt;&lt;rect x="6" y="14" width="3" height="2" rx="0.5" fill="#1b5951"/&gt;&lt;path d="m31.69 20-1-3H9.33l-1 3A3.9 3.9 0 0 0 8 21.54V27h24v-5.46a3.9 3.9 0 0 0-.31-1.54M11.5 24a1.5 1.5 0 1 1 1.5-1.5 1.5 1.5 0 0 1-1.5 1.5m17 0a1.5 1.5 0 1 1 1.5-1.5 1.5 1.5 0 0 1-1.5 1.5" fill="#1b5951"/&gt;&lt;path d="M27.77 9.85A3 3 0 0 0 25 8H15a3 3 0 0 0-2.77 1.85L9.67 16h20.66Z" fill="#94e3d4"/&gt;&lt;/g&gt;&lt;/svg&gt;'
          tile
          tile-color="green"
          color="auto"
          size="lg"
          class="align-self-start"
        ></ds-icon>
        <div class="ds-stack-content">
          <h5 class="ds-title">Label Heading</h5>
          <span class="ds-text is-sm">${slotSummary}</span>
        </div>
        <ds-toggle></ds-toggle>
      </div>
      <div slot="content" class="py-base">
        ${slotContent}
        ${slotContent}
      </div>
    </ds-accordion>
  </ds-card-content>
</ds-card>`,
  ),
})
StackAccordion.storyName = '🧩 Stack Accordion'

export const AccordionGroup = Story({
  args: {},
  ...withRender(
    ({ slotContent, slotSummary }) => `
<ds-accordion group="accordion-group">
  <div slot="summary">${slotSummary} 1</div>
  <div slot="content" class="py-base bg-purple-2">${slotContent}</div>
</ds-accordion>
<hr class="ds-divider" />
<ds-accordion group="accordion-group">
  <div slot="summary">${slotSummary} 2</div>
  <div slot="content" class="py-base bg-yellow-2">${slotContent}</div>
</ds-accordion>
<hr class="ds-divider" />
<ds-accordion group="accordion-group" open>
  <div slot="summary">${slotSummary} 3</div>
  <div slot="content" class="py-base bg-red-2">${slotContent}</div>
</ds-accordion>`,
  ),
})
AccordionGroup.storyName = '🧩 Accordion Group'

export const AccordionButton = Story({
  args: {
    button: true,
    buttonWide: true,
    buttonColor: 'secondary',
    buttonLabelOpen: 'edit',
    buttonLabelClose: 'close',
  },
})
AccordionButton.storyName = '🧩 Accordion Button'

export const Inverted = Story({
  args: {
    inverted: true,
  },
  ...withRender(
    ({ slotSummary, slotContent, ...args }) => `
<div class="bg-primary p-base">
  <ds-accordion ${props(args, 'ds-accordion')}>
    <div slot="summary">${slotSummary}</div>
    <div slot="content" class="py-base">${slotContent}</div>
  </ds-accordion>
</div>`,
  ),
})
Inverted.storyName = '🧩 Inverted'

export const ListAccordion = Story({
  args: {
    list: true,
    group: 'faq',
  },
  ...withRender(
    ({ slotContent, ...args }) => `
<ds-list>
  <li>
    <ds-accordion ${props(args, 'ds-accordion')}>
      <span slot="summary">How do I calculate the sum insured of my household contents?</span>
      <p slot="content">${slotContent}</p>
    </ds-accordion>
  </li>
  <li>
    <ds-accordion ${props(args, 'ds-accordion')} marker="plus-minus">
      <span slot="summary">Which belongings are covered?</span>
      <p slot="content">${slotContent}</p>
    </ds-accordion>
  </li>
  <li>
    <ds-accordion ${props(args, 'ds-accordion')} marker-position="left">
      <span slot="summary">What happens if I move?</span>
      <p slot="content">${slotContent}</p>
    </ds-accordion>
  </li>
</ds-list>`,
  ),
})
ListAccordion.storyName = '🧩 List Accordion'

export const ListAccordionNested = Story({
  args: {
    list: true,
  },
  ...withRender(
    ({ slotContent, ...args }) => `
<ds-list>
  <li>
    <ds-accordion ${props(args, 'ds-accordion')}>
      <span slot="summary">Switzerland</span>
      <section slot="content">
        <ds-list>
          <li>
            <ds-accordion ${props(args, 'ds-accordion')} summary-level="h4">
              <span slot="summary">Bern</span>
              <p slot="content">${slotContent}</p>
            </ds-accordion>
          </li>
          <li>
            <ds-accordion ${props(args, 'ds-accordion')} summary-level="h4">
              <span slot="summary">Zurich</span>
              <p slot="content">${slotContent}</p>
            </ds-accordion>
          </li>
        </ds-list>
      </section>
    </ds-accordion>
  </li>
  <li>
    <ds-accordion ${props(args, 'ds-accordion')}>
      <span slot="summary">Belgium</span>
      <section slot="content">
        <ds-list>
          <li>
            <ds-accordion ${props(args, 'ds-accordion')} summary-level="h4">
              <span slot="summary">Brussels</span>
              <p slot="content">${slotContent}</p>
            </ds-accordion>
          </li>
          <li>
            <ds-accordion ${props(args, 'ds-accordion')} summary-level="h4">
              <span slot="summary">Antwerp</span>
              <p slot="content">${slotContent}</p>
            </ds-accordion>
          </li>
        </ds-list>
      </section>
    </ds-accordion>
  </li>
</ds-list>`,
  ),
})
ListAccordionNested.storyName = '🧩 List Accordion Nested'

export const ListAccordionLarge = Story({
  args: {
    list: true,
  },
  ...withRender(
    ({ slotContent, ...args }) => `
<ds-list size="lg">
  <li>
    <ds-accordion ${props(args, 'ds-accordion')}>
      <span slot="summary">How do I calculate the sum insured of my household contents?</span>
      <p slot="content">${slotContent}</p>
    </ds-accordion>
  </li>
  <li>
    <ds-accordion ${props(args, 'ds-accordion')}>
      <span slot="summary">Which belongings are covered?</span>
      <p slot="content">${slotContent}</p>
    </ds-accordion>
  </li>
</ds-list>`,
  ),
})
ListAccordionLarge.storyName = '🧩 List Accordion Large'

export const ListAccordionInverted = Story({
  args: {
    list: true,
  },
  ...withRender(
    ({ slotContent, ...args }) => `
<div class="bg-primary p-base">
  <ds-list inverted>
    <li>
      <ds-accordion ${props(args, 'ds-accordion')}>
        <span slot="summary">How do I calculate the sum insured of my household contents?</span>
        <p slot="content">${slotContent}</p>
      </ds-accordion>
    </li>
    <li>
      <ds-accordion ${props(args, 'ds-accordion')} open>
        <span slot="summary">Which belongings are covered?</span>
        <p slot="content">${slotContent}</p>
      </ds-accordion>
    </li>
  </ds-list>
</div>`,
  ),
})
ListAccordionInverted.storyName = '🧩 List Accordion Inverted'
