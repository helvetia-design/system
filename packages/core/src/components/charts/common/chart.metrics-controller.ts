import { positionTooltip } from './chart-tooltip'
import { observeFonts } from './chart.fonts'
import { DEFAULT_VIEW } from './chart.layout'
import { DEFAULT_CHART_METRICS, nextPlotSize, readChartMetrics, type ChartMetrics } from './chart.metrics'
import { fitAxisLabel } from './chart.ticks'

export interface ChartMetricsHost {
  /** Reads the probes only this chart has, after the shared metrics. Returns true when a value its model uses changed. */
  readProbes: (metrics: ChartMetrics) => boolean
  /** Called when a probed value changed, so the model rebuilds. */
  onChange: () => void
}

/**
 * Owns the CSS metrics of a chart: the probes, their refresh on load, resize and font load, and what reads them.
 * The component keeps `metricsVersion` and the measured size as state and updates them from `onChange` and `measure`.
 */
export class ChartMetricsController {
  metrics: ChartMetrics = DEFAULT_CHART_METRICS
  private unobserveFonts?: () => void

  constructor(
    private readonly getEl: () => HTMLElement,
    private readonly name: string,
    private readonly host: ChartMetricsHost,
  ) {}

  connect() {
    this.unobserveFonts = observeFonts(this.handleFontsLoaded)
  }

  disconnect() {
    this.unobserveFonts?.()
    this.unobserveFonts = undefined
  }

  /** Probing forces a layout, so it runs on load, resize and font load, never per render. */
  refresh() {
    const read = readChartMetrics(this.getEl(), this.name, this.metrics)
    this.metrics = read.metrics
    const ownChanged = this.host.readProbes(this.metrics)
    if (read.changed || ownChanged) this.host.onChange()
  }

  /** Refreshes the probes and returns the plot size when it differs from `current`. */
  measure(
    plotEl: Element | undefined,
    view: [number, number] | undefined,
    current: [number, number] | undefined,
  ): [number, number] | undefined {
    this.refresh()
    return nextPlotSize(plotEl, view, current, DEFAULT_VIEW)
  }

  fitLabel = (text: string | undefined, available: number): string | undefined => {
    const { measureText, axisLabelFontSize, tickFontSize } = this.metrics
    return fitAxisLabel(text, available, measureText, axisLabelFontSize / tickFontSize)
  }

  placeTooltip(tooltipEl: HTMLElement | undefined, clientX: number, clientY: number, radius?: number) {
    if (!tooltipEl) return
    void positionTooltip(tooltipEl, clientX, clientY, this.metrics.tooltipOffset, radius)
  }

  private handleFontsLoaded = () => {
    this.metrics = { ...this.metrics, measurerKey: '' }
    this.refresh()
  }
}
