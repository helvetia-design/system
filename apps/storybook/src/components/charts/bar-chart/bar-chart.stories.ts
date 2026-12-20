import type { JSX } from '@helvetia-design/core'
import type { Meta } from '@storybook/html-vite'
import { propsWithJson, StoryFactory, withComponentControls, withRender } from '../../../utils'

type Args = JSX.DsBarChart & { ariaLabel?: string }

const tag = 'ds-bar-chart'

const COUNTRIES = [
  { name: 'Germany', value: 83 },
  { name: 'USA', value: 311 },
  { name: 'France', value: 65 },
]

const PREMIUMS_BY_LINE = [
  {
    name: 'Motor',
    series: [
      { name: '2019', value: 341 },
      { name: '2020', value: 305 },
      { name: '2021', value: 358 },
    ],
  },
  {
    name: 'Household',
    series: [
      { name: '2019', value: 197 },
      { name: '2020', value: 204 },
      { name: '2021', value: 219 },
    ],
  },
  {
    name: 'Liability',
    series: [
      { name: '2019', value: 96 },
      { name: '2020', value: 98 },
      { name: '2021', value: 104 },
    ],
  },
]

const QUARTERS = [
  { name: 'Q1', value: 40 },
  { name: 'Q2', value: -25 },
  { name: 'Q3', value: 60 },
  { name: 'Q4', value: -10 },
]

const LONG_LABELS = [
  // cspell:disable-next-line
  { name: 'Kfz-Haftpflichtversicherungsbeitragsrückerstattung', value: 1200000 },
  { name: 'A very long category name that must be trimmed or wrapped', value: 1800000 },
  { name: 'Q3', value: 1500000 },
  { name: 'Q4', value: 2200000 },
]

const render = (args: Args) => `<ds-bar-chart ${propsWithJson(args, tag)}></ds-bar-chart>`

const meta: Meta<Args> = {
  title: 'Components/Charts/Bar-chart/Variants',
  args: {
    ariaLabel: 'Population by country in million',
    data: COUNTRIES,
  },
  argTypes: {
    ...withComponentControls({ tag }),
    data: { control: 'object' },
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

export const Horizontal = Story({
  args: { orientation: 'horizontal' },
})
Horizontal.storyName = '🧩 Horizontal'

export const Heading = Story({
  args: {
    ariaLabel: undefined,
    heading: 'Population by country',
    subheading: 'In million',
  },
})
Heading.storyName = '🧩 Heading and subheading'

export const LegendRight = Story({
  args: {
    ariaLabel: 'Premium income per year in CHF million',
    data: PREMIUMS_BY_LINE,
    legend: true,
    legendPosition: 'right',
    legendTitle: 'Line of business',
  },
})
LegendRight.storyName = '🧩 Legend right with title'

export const LegendBelow = Story({
  args: {
    ariaLabel: 'Premium income per year in CHF million',
    data: PREMIUMS_BY_LINE,
    legend: true,
  },
})
LegendBelow.storyName = '🧩 Legend below'

export const SeriesGrouped = Story({
  args: {
    ariaLabel: 'Premium income per year in CHF million',
    data: PREMIUMS_BY_LINE,
    legend: true,
    variant: 'grouped',
  },
})
SeriesGrouped.storyName = '🧩 Series grouped'

export const SeriesStacked = Story({
  args: {
    ariaLabel: 'Premium income per year in CHF million',
    data: PREMIUMS_BY_LINE,
    legend: true,
    variant: 'stacked',
  },
})
SeriesStacked.storyName = '🧩 Series stacked'

export const SeriesStackedHorizontal = Story({
  args: {
    ariaLabel: 'Premium income per year in CHF million',
    data: PREMIUMS_BY_LINE,
    legend: true,
    variant: 'stacked',
    orientation: 'horizontal',
  },
})
SeriesStackedHorizontal.storyName = '🧩 Series stacked, horizontal'

export const DataLabels = Story({
  args: { showDataLabel: true },
})
DataLabels.storyName = '🧩 Data labels'

export const AxisLabels = Story({
  args: {
    xAxisLabel: 'Country',
    yAxisLabel: 'Population in million',
  },
})
AxisLabels.storyName = '🧩 Axis labels'

export const WithoutGridLines = Story({
  args: { showGridLines: false },
})
WithoutGridLines.storyName = '🧩 Without grid lines'

export const WithoutAxes = Story({
  args: {
    xAxis: false,
    yAxis: false,
  },
})
WithoutAxes.storyName = '🧩 Without axes'

export const NegativeValues = Story({
  args: {
    ariaLabel: 'Result per quarter in CHF million',
    data: QUARTERS,
    showDataLabel: true,
  },
})
NegativeValues.storyName = '🧩 Negative values'

export const ScaleMax = Story({
  args: { scaleMax: 400 },
})
ScaleMax.storyName = '🧩 Scale max'

export const CustomScheme = Story({
  args: {
    ariaLabel: 'Premium income per year in CHF million with a custom scheme',
    data: PREMIUMS_BY_LINE,
    legend: true,
    scheme: { domain: ['#00818f', '#8861a9', '#c31622'] },
  },
})
CustomScheme.storyName = '🧩 Custom scheme'

export const SchemePreset = Story({
  args: {
    ariaLabel: 'Premium income per year in CHF million with the green scheme',
    data: PREMIUMS_BY_LINE,
    legend: true,
    scheme: 'green',
    showDataLabel: true,
  },
})
SchemePreset.storyName = '🧩 Scheme preset green'

export const CustomColors = Story({
  args: {
    ariaLabel: 'Population by country, USA in a custom color',
    customColors: [{ name: 'USA', value: '#c31622' }],
  },
})
CustomColors.storyName = '🧩 Highlight one bar'

export const ActiveEntries = Story({
  args: { activeEntries: [{ name: 'USA' }] },
})
ActiveEntries.storyName = '🧩 Active entries'

export const TooltipFormatting = Story({
  ...withRender(
    (args: Args) => `
<ds-bar-chart id="bar-chart-tooltip-formatting" ${propsWithJson(args, tag)}></ds-bar-chart>
<script>
  const chart = document.getElementById('bar-chart-tooltip-formatting')
  chart.tooltipFormatting = ({ name, formattedValue }) => name + ': ' + formattedValue + ' million'
</script>`,
  ),
})
TooltipFormatting.storyName = '🧩 Tooltip formatting'

export const DataTable = Story({
  args: { showDataTable: true },
})
DataTable.storyName = '🧩 Data table open'

export const FixedSize = Story({
  args: { view: [400, 240] },
})
FixedSize.storyName = '🧩 Fixed size'

export const LongLabels = Story({
  args: {
    ariaLabel: 'Premium volume per product',
    data: LONG_LABELS,
    showDataLabel: true,
    xAxisLabel: 'Product',
    yAxisLabel: 'Premium volume in CHF',
  },
})
LongLabels.storyName = '🧩 Long labels'

export const NoData = Story({
  args: {
    ariaLabel: 'Premium volume per product',
    data: [],
    legend: true,
  },
})
NoData.storyName = '🧩 No data'
