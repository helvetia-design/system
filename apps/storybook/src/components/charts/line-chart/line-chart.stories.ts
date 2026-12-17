import type { JSX } from '@helvetia-design/core'
import type { Meta } from '@storybook/html-vite'
import { propsWithJson, StoryFactory, withComponentControls, withRender } from '../../../utils'
import {
  DAILY_CLAIMS,
  EIGHT_SERIES,
  PREMIUMS,
  SERIES_CHART_ARG_TYPES,
  series,
  type SeriesChartStoryArgs,
} from '../series-chart.shared'

type Args = JSX.DsLineChart & SeriesChartStoryArgs

const tag = 'ds-line-chart'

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

const render = (args: Args) => `<ds-line-chart ${propsWithJson(args, tag)}></ds-line-chart>`

const meta: Meta<Args> = {
  title: 'Components/Charts/Line-chart/Variants',
  args: {
    ariaLabel: 'Premium income per line of business in CHF million',
    data: PREMIUMS,
    legend: true,
  },
  argTypes: {
    ...withComponentControls({ tag }),
    ...SERIES_CHART_ARG_TYPES,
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

export const TimeSeries = Story({
  args: {
    ariaLabel: 'Reported claims per day in January 2025',
    data: DAILY_CLAIMS,
    xScaleType: 'time',
    legend: false,
  },
})
TimeSeries.storyName = '🧩 Time series'

export const ReferenceLines = Story({
  args: {
    ariaLabel: 'Motor premium income against target',
    data: [PREMIUMS[0]],
    legend: false,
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

export const MarkersOnHover = Story({
  args: { markers: 'hover' },
})
MarkersOnHover.storyName = '🧩 Markers on hover'

export const TooltipFormatters = Story({
  args: {
    ariaLabel: 'Premium income per line of business in CHF million',
  },
  ...withRender(
    (args: Args) => `
<ds-line-chart id="line-chart-tooltip-formatters" ${propsWithJson(args, tag)}></ds-line-chart>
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

export const SchemePreset = Story({
  args: {
    ariaLabel: 'Premium income per line of business in CHF million with the red scheme',
    scheme: 'red',
  },
})
SchemePreset.storyName = '🧩 Scheme preset red'
