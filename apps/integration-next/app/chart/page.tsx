import { DsLineChart } from '@helvetia-design/react'

import { CHART_DATA } from '../chart-data/data'

export default function ChartServerPage() {
  return (
    <main>
      <h1>Line chart: server component (SSR)</h1>
      <DsLineChart
        data-testid="line-chart"
        heading="Revenue and costs"
        data={CHART_DATA}
        view={[640, 320]}
        legend
        timeline
        x-axis-label="Month"
        y-axis-label="CHF"
      />
    </main>
  )
}
