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

type Args = JSX.DsAreaChart & SeriesChartStoryArgs

const tag = 'ds-area-chart'

const POPULATION = [
  {
    name: 'USA',
    series: [
      { name: 1990, value: 249 },
      { name: 2000, value: 282 },
      { name: 2010, value: 309 },
      { name: 2020, value: 331 },
    ],
  },
  {
    name: 'Germany',
    series: [
      { name: 1990, value: 79 },
      { name: 2000, value: 82 },
      { name: 2010, value: 81 },
      { name: 2020, value: 83 },
    ],
  },
  {
    name: 'France',
    series: [
      { name: 1990, value: 58 },
      { name: 2000, value: 61 },
      { name: 2010, value: 65 },
      { name: 2020, value: 67 },
    ],
  },
]

const RESULT_PER_YEAR = [series('Result', [42, 18, -12, -30, 8, 35])]

const render = (args: Args) => `<ds-area-chart ${propsWithJson(args, tag)}></ds-area-chart>`

const meta: Meta<Args> = {
  title: 'Components/Charts/Area-chart/Variants',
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

export const PatternLibraryParity = Story({
  args: {
    ariaLabel: 'Population by country in million',
    data: POPULATION,
    legendPosition: 'right',
    legendTitle: 'Country',
    showGridLines: false,
    curve: 'basis',
    xAxisLabel: 'Year',
    yAxisLabel: 'Population',
  },
})
PatternLibraryParity.storyName = '🧩 Pattern library parity'

export const StepChart = Story({
  args: { curve: 'step' },
})
StepChart.storyName = '🧩 Step chart'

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

export const WithoutGridLines = Story({
  args: { showGridLines: false },
})
WithoutGridLines.storyName = '🧩 Without grid lines'

export const NegativeValues = Story({
  args: {
    ariaLabel: 'Result per year in CHF million',
    data: RESULT_PER_YEAR,
    legend: false,
  },
})
NegativeValues.storyName = '🧩 Negative values'

export const AutoScale = Story({
  args: {
    ariaLabel: 'Premium income per line of business in CHF million, y axis fitted to the data',
    data: [series('Motor', [310, 332, 341, 305, 358, 372]), series('Household', [282, 290, 297, 304, 319, 326])],
    autoScale: true,
  },
})
AutoScale.storyName = '🧩 Auto scale'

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
    referenceLines: [
      { name: 'Target', value: 350 },
      { name: 'Minimum', value: 300 },
    ],
  },
})
ReferenceLines.storyName = '🧩 Reference lines'

export const ValueColorScheme = Story({
  args: {
    ariaLabel: 'Motor premium income, colored by value',
    data: [PREMIUMS[0]],
    legend: false,
    scheme: { domain: ['#00818f', '#8861a9', '#c31622'] },
    schemeType: 'linear',
  },
})
ValueColorScheme.storyName = '🧩 Value color scheme'

export const MarkersNone = Story({
  args: { markers: 'none' },
})
MarkersNone.storyName = '🧩 Markers none'

export const TooltipDisabled = Story({
  args: { tooltipDisabled: true },
})
TooltipDisabled.storyName = '🧩 Tooltip disabled'

export const TooltipFormatters = Story({
  ...withRender(
    (args: Args) => `
<ds-area-chart id="area-chart-tooltip-formatters" ${propsWithJson(args, tag)}></ds-area-chart>
<script>
  const chart = document.getElementById('area-chart-tooltip-formatters')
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
    ariaLabel: 'Premium income per line of business in CHF million with the purple scheme',
    scheme: 'purple',
  },
})
SchemePreset.storyName = '🧩 Scheme preset purple'
