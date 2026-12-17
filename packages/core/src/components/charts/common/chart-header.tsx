import { h, type FunctionalComponent } from '@stencil/core'

export interface ChartHeaderProps {
  /** BEM block of the chart that renders this part, for example `ds-line-chart`. */
  block: string
  heading: string
  subheading: string
  /** Element of the heading, for example `h2`. */
  tag: string
  headingId: string
}

export const ChartHeader: FunctionalComponent<ChartHeaderProps> = ({ block, heading, subheading, tag, headingId }) => {
  if (!heading && !subheading) return null
  const Heading = tag
  return (
    <div part="header" class={`${block}__header`}>
      {heading && (
        <Heading id={headingId} class={`${block}__heading`}>
          {heading}
        </Heading>
      )}
      {subheading && <p class={`${block}__subheading`}>{subheading}</p>}
    </div>
  )
}
