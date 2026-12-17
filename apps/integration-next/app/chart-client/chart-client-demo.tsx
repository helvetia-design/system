'use client'

import { useState } from 'react'
import { DsLineChart } from '@helvetia-design/react'

import { CHART_DATA } from '../chart-data/data'

export default function ChartClientDemo({ mode }: { mode: string }) {
  const [selection, setSelection] = useState('none')

  return (
    <main>
      <h1>Line chart: {mode}</h1>
      <p data-testid="chart-selection">Chart selection: {selection}</p>
      <DsLineChart
        data-testid="line-chart"
        heading="Revenue and costs"
        subheading={mode}
        data={CHART_DATA}
        legend
        legendPosition="right"
        curve="monotone-x"
        onDsSelect={event => setSelection(String(event.detail.series))}
      />
    </main>
  )
}
