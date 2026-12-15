import type { JSX } from '@helvetia-design/core'
import type { Meta } from '@storybook/html-vite'
import kebabCase from 'lodash/kebabCase'
import { props, StoryFactory, withComponentControls, withRender } from '../../../utils'

type Args = JSX.DsBarChart & { ariaLabel?: string }

const tag = 'ds-bar-chart'

const COUNTRIES = [
  { name: 'Germany', value: 83 },
  { name: 'USA', value: 311 },
  { name: 'France', value: 65 },
]

const CITIES = [
  { name: 'Zurich', value: 434 },
  { name: 'Geneva', value: 204 },
  { name: 'Basel', value: 178 },
  { name: 'Lausanne', value: 141 },
  { name: 'Bern', value: 134 },
  // cspell:disable-next-line
  { name: 'Winterthur', value: 115 },
  { name: 'Lucerne', value: 83 },
  // cspell:disable-next-line
  { name: 'St. Gallen', value: 76 },
  // cspell:disable-next-line
  { name: 'Lugano', value: 62 },
  { name: 'Biel', value: 55 },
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

const render = (args: Args) => `<ds-bar-chart ${attributes(args)}></ds-bar-chart>`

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
  args: { legend: true, legendPosition: 'right', legendTitle: 'Country' },
})
LegendRight.storyName = '🧩 Legend right with title'

export const LegendBelow = Story({
  args: {
    ariaLabel: 'Population of ten cities',
    data: CITIES,
    legend: true,
  },
})
LegendBelow.storyName = '🧩 Legend below, ten bars'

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
    legend: true,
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
    ariaLabel: 'Population by country with a custom scheme',
    legend: true,
    scheme: { domain: ['#00818f', '#8861a9', '#c31622'] },
  },
})
CustomScheme.storyName = '🧩 Custom scheme'

export const CustomColors = Story({
  args: {
    ariaLabel: 'Population by country, USA in a custom color',
    legend: true,
    customColors: [{ name: 'USA', value: '#c31622' }],
  },
})
CustomColors.storyName = '🧩 Custom colors'

export const ActiveEntries = Story({
  args: { activeEntries: [{ name: 'USA' }] },
})
ActiveEntries.storyName = '🧩 Active entries'

export const TooltipFormatting = Story({
  ...withRender(
    (args: Args) => `
<ds-bar-chart id="bar-chart-tooltip-formatting" ${attributes(args)}></ds-bar-chart>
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
    legend: true,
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
