import type { ArgTypes } from '@storybook/html-vite'

/**
 * Arg types and sample data that the line chart and the area chart stories share.
 */

export type SeriesChartStoryArgs = { ariaLabel?: string }

export const series = (name: string, values: number[], firstYear = 2016) => ({
  name,
  series: values.map((value, index) => ({ name: firstYear + index, value })),
})

export const PREMIUMS = [
  series('Motor', [310, 332, 341, 305, 358, 372]),
  series('Household', [182, 190, 197, 204, 219, 226]),
  series('Liability', [96, 98, 104, 101, 110, 118]),
]

export const DAILY_CLAIMS = [
  {
    name: 'Reported claims',
    series: Array.from({ length: 30 }, (_, day) => ({
      name: new Date(Date.UTC(2025, 0, day + 1)).toISOString().slice(0, 10),
      value: 38 + ((day * 7) % 23) + Math.round(day / 3),
    })),
  },
]

export const EIGHT_SERIES = Array.from({ length: 8 }, (_, index) => ({
  name: `Region ${index + 1}`,
  series: Array.from({ length: 6 }, (_, point) => ({
    name: 2016 + point,
    value: 20 + index * 9 + ((point * (index + 3)) % 11),
  })),
}))

export const SERIES_CHART_ARG_TYPES: ArgTypes = {
  data: { control: 'object' },
  roundDomains: { control: 'select', options: ['y', 'true', 'false'] },
  ariaLabel: {
    control: 'text',
    description: 'Accessible name, set as the `aria-label` attribute on the host.',
    table: { category: 'properties' },
  },
}
