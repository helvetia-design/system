import type { JSX } from '@helvetia-design/core'
import type { Meta } from '@storybook/html-vite'
import kebabCase from 'lodash/kebabCase'
import { props, StoryFactory, withComponentControls, withRender } from '../../../utils'

type Args = JSX.DsLineChart & { ariaLabel?: string }

const tag = 'ds-line-chart'

const series = (name: string, values: number[], firstYear = 2016) => ({
  name,
  series: values.map((value, index) => ({ name: firstYear + index, value })),
})

const PREMIUMS = [
  series('Motor', [310, 332, 341, 305, 358, 372]),
  series('Household', [182, 190, 197, 204, 219, 226]),
  series('Liability', [96, 98, 104, 101, 110, 118]),
]

const DAILY_CLAIMS = [
  {
    name: 'Reported claims',
    series: Array.from({ length: 30 }, (_, day) => ({
      name: new Date(Date.UTC(2025, 0, day + 1)).toISOString().slice(0, 10),
      value: 38 + ((day * 7) % 23) + Math.round(day / 3),
    })),
  },
]

const SETTLEMENT_TIME = [
  {
    name: 'Settlement time in days',
    series: [
      { name: 'Jan', value: 14, min: 9, max: 19 },
      { name: 'Feb', value: 18, min: 12, max: 24 },
      { name: 'Mar', value: 16, min: 10, max: 21 },
      { name: 'Apr', value: 21, min: 15, max: 27 },
      { name: 'May', value: 17, min: 11, max: 22 },
      { name: 'Jun', value: 13, min: 8, max: 18 },
    ],
  },
]

const EIGHT_SERIES = Array.from({ length: 8 }, (_, index) => ({
  name: `Region ${index + 1}`,
  series: Array.from({ length: 6 }, (_, point) => ({
    name: 2016 + point,
    value: 20 + index * 9 + ((point * (index + 3)) % 11),
  })),
}))

const attributes = (args: Record<string, unknown>): string => {
  const plain: Record<string, unknown> = {}
  const json: string[] = []
  Object.entries(args).forEach(([key, value]) => {
    if (key.startsWith('on') || typeof value === 'function') return
    if (value !== null && typeof value === 'object') {
      json.push(`${kebabCase(key)}='${JSON.stringify(value).replace(/'/g, '&#39;')}'`)
      return
    }
    plain[key] = value
  })
  return [props(plain, tag), ...json].filter(Boolean).join(' ')
}

const render = (args: Args) => `<ds-line-chart ${attributes(args)}></ds-line-chart>`

const meta: Meta<Args> = {
  title: 'Components/Charts/Line-chart/Variants',
  args: {
    ariaLabel: 'Premium income per line of business in CHF million',
    data: PREMIUMS,
    xAxis: true,
    yAxis: true,
    legend: true,
  },
  argTypes: {
    ...withComponentControls({ tag }),
    data: { control: 'object' },
    roundDomains: { control: 'select', options: ['y', 'true', 'false'] },
    ariaLabel: {
      control: 'text',
      description: 'Accessible name, set as the `aria-label` attribute on the host.',
      table: { category: 'properties' },
    },
  },
  ...withRender(render),
}

export default meta

/**
 * STORIES
 * ------------------------------------------------------
 */

const Story = StoryFactory<Args>(meta)

export const Basic = Story({})
Basic.storyName = '🧩 Basic'

export const Heading = Story({
  args: {
    ariaLabel: undefined,
    heading: 'Premium income',
    subheading: 'In CHF million, per line of business',
  },
})
Heading.storyName = '🧩 Heading and subheading'

export const LegendRight = Story({
  args: { legendPosition: 'right', legendTitle: 'Line of business' },
})
LegendRight.storyName = '🧩 Legend right with title'

export const AxisLabels = Story({
  args: {
    ariaLabel: 'Premium income per year in CHF million',
    showXAxisLabel: true,
    showYAxisLabel: true,
    xAxisLabel: 'Year',
    yAxisLabel: 'Premium income in CHF million',
  },
})
AxisLabels.storyName = '🧩 Axis labels'

export const Timeline = Story({
  args: {
    ariaLabel: 'Reported claims per day in January 2025',
    data: DAILY_CLAIMS,
    xScaleType: 'time',
    timeline: true,
    legend: false,
  },
})
Timeline.storyName = '🧩 Timeline'

export const ReferenceLines = Story({
  args: {
    ariaLabel: 'Motor premium income against target',
    data: [PREMIUMS[0]],
    legend: false,
    showRefLines: true,
    referenceLines: [
      { name: 'Target', value: 350 },
      { name: 'Minimum', value: 300 },
    ],
  },
})
ReferenceLines.storyName = '🧩 Reference lines'

export const RangeBand = Story({
  args: {
    ariaLabel: 'Claims settlement time per month with minimum and maximum',
    data: SETTLEMENT_TIME,
    legend: false,
  },
})
RangeBand.storyName = '🧩 Range band'

export const TooltipFormatters = Story({
  args: {
    ariaLabel: 'Premium income per line of business in CHF million',
  },
  ...withRender(
    (args: Args) => `
<ds-line-chart id="line-chart-tooltip-formatters" ${attributes(args)}></ds-line-chart>
<script>
  const chart = document.getElementById('line-chart-tooltip-formatters')
  chart.tooltipFormatting = ({ series, formattedName, formattedValue }) =>
    series + ', ' + formattedName + ': CHF ' + formattedValue + ' million'
  chart.seriesTooltipFormatting = ({ formattedName, items }) =>
    [formattedName, ...items.map(item => item.series + ': CHF ' + item.formattedValue + ' million')].join('\\n')
</script>`,
  ),
})
TooltipFormatters.storyName = '🧩 Tooltip formatters'

export const DataTable = Story({
  args: { showDataTable: true },
})
DataTable.storyName = '🧩 Data table open'

export const RoundDomainsDefault = Story({
  args: {
    ariaLabel: 'Motor premium income, y axis rounded',
    data: [series('Motor', [20, 37, 25, 44, 30, 49, 52, 61, 58, 70, 66, 87], 2010)],
    legend: false,
    roundDomains: 'y',
  },
})
RoundDomainsDefault.storyName = '🧩 Round domains y (default)'

export const RoundDomainsAll = Story({
  args: {
    ariaLabel: 'Motor premium income, both axes rounded',
    data: [series('Motor', [20, 37, 25, 44, 30, 49, 52, 61, 58, 70, 66, 87], 2010)],
    legend: false,
    roundDomains: 'true',
  },
})
RoundDomainsAll.storyName = '🧩 Round domains true'

export const RoundDomainsNone = Story({
  args: {
    ariaLabel: 'Motor premium income, no axis rounded',
    data: [series('Motor', [20, 37, 25, 44, 30, 49, 52, 61, 58, 70, 66, 87], 2010)],
    legend: false,
    roundDomains: 'false',
  },
})
RoundDomainsNone.storyName = '🧩 Round domains false'

export const DefaultPalette = Story({
  args: {
    ariaLabel: 'Premium income of eight regions in CHF million',
    data: EIGHT_SERIES,
  },
})
DefaultPalette.storyName = '🧩 Default palette, eight series'

export const CustomColors = Story({
  args: {
    ariaLabel: 'Premium income, Liability in a custom color',
    customColors: [{ name: 'Liability', value: '#7a2e0e' }],
  },
})
CustomColors.storyName = '🧩 Custom colors'

export const CustomScheme = Story({
  args: {
    ariaLabel: 'Premium income with a custom scheme',
    scheme: { domain: ['#6d1e8e', '#0a7a3b', '#c2410c'] },
  },
})
CustomScheme.storyName = '🧩 Custom scheme'

const brandScheme = (name: 'red' | 'green' | 'purple' | 'tangerine') =>
  Story({
    args: {
      ariaLabel: `Premium income of six regions, ${name} scheme`,
      data: EIGHT_SERIES.slice(0, 6),
      scheme: name,
    },
  })

export const SchemeRed = brandScheme('red')
SchemeRed.storyName = '🧩 Scheme red'

export const SchemeGreen = brandScheme('green')
SchemeGreen.storyName = '🧩 Scheme green'

export const SchemePurple = brandScheme('purple')
SchemePurple.storyName = '🧩 Scheme purple'

export const SchemeTangerine = brandScheme('tangerine')
SchemeTangerine.storyName = '🧩 Scheme tangerine'
