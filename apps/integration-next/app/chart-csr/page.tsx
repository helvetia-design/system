'use client'

import dynamic from 'next/dynamic'

const ChartClientDemo = dynamic(() => import('../chart-client/chart-client-demo'), { ssr: false })

export default function ChartCsrPage() {
  return <ChartClientDemo mode="Client only, no SSR" />
}
