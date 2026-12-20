import { Component, Element, Event, EventEmitter, Host, Listen, Method, Prop, State, Watch, h } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import { HEADING_TAGS, type HeadingTag } from '../../structure/heading/heading.interfaces'
import { DsComponentInterface, DsConfigState, DsLanguage, DsRegion, ListenToConfig, defaultConfig } from '@global'
import { ListenToResize, Logger, OneOf, Type, type LogInstance, type ResizeObserver } from '@utils'
import type { ChartCustomColors } from '../common/chart.inputs'
import type { SeriesHover } from '../common/chart.pointer'
import type { SeriesFocusCell } from '../common/chart-series-grid'
import type { TimelineSelection } from '../common/chart-timeline'
import { SeriesChartController } from '../common/chart.series-controller'
import { ChartSeriesView, getSeriesPaint } from '../common/chart-series-view'
import { getAreaSummaryTemplate } from '../common/chart.i18n'
import type {
  ChartActivateDetail,
  ChartActiveEntry,
  ChartColorScheme,
  ChartCustomColor,
  ChartPointTooltipContext,
  ChartReferenceLine,
  ChartSelectDetail,
  ChartSeries,
  ChartSeriesTooltipContext,
  ChartXFormatter,
  ChartXValue,
  ChartYFormatter,
} from '../common/chart.interfaces'
import {
  AREA_CHART_CURVES,
  AREA_CHART_LEGEND_POSITIONS,
  AREA_CHART_MARKERS,
  AREA_CHART_SCALE_TYPES,
  AREA_CHART_SCHEME_TYPES,
  type AreaChartCurve,
  type AreaChartLegendPosition,
  type AreaChartMarkers,
  type AreaChartScaleType,
  type AreaChartSchemeType,
  type AreaChartSeries,
} from './area-chart.interfaces'
import { buildAreaChartModel, type AreaModel } from './area-chart.model'

/**
 * Area chart draws one or more series of values as filled areas on an x/y plot. The areas overlap in data order, so put the largest series first.
 *
 * `aria-label` and `aria-labelledby` on the host are read once when the chart loads. Set them before it loads or re-create the element to change them.
 *
 * @part header - The heading and subheading above the chart.
 * @part chart - The SVG drawing with axes, grid lines, areas and timeline.
 * @part legend - The legend container with its title and entries.
 * @part legend-item - One legend entry button: color swatch and series name.
 * @part tooltip - The tooltip that shows the values at the hovered or focused x position.
 */
@Component({
  tag: 'ds-area-chart',
  styleUrl: 'area-chart.host.scss',
  shadow: true,
})
export class AreaChart implements DsComponentInterface, ResizeObserver {
  private chart = new SeriesChartController<AreaModel>(this, {
    name: 'area-chart',
    fallbackName: 'areaChartFallbackName',
    swatchKind: 'dot',
    build: buildAreaChartModel,
    summaryTemplate: getAreaSummaryTemplate,
  })

  log!: LogInstance

  @Logger('area-chart')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  @State() language: DsLanguage = defaultConfig.language
  @State() region: DsRegion = defaultConfig.region
  @State() parsedResults: ChartSeries[] = []
  @State() parsedView: [number, number] | undefined
  @State() parsedReferenceLines: ChartReferenceLine[] = []
  @State() active: ChartActiveEntry[] = []
  @State() parsedXTicks?: ChartXValue[]
  @State() parsedYTicks?: number[]
  @State() parsedScheme?: ChartColorScheme
  @State() parsedCustomColors?: ChartCustomColors
  @State() hover?: SeriesHover
  @State() measured?: [number, number]
  @State() brush?: TimelineSelection
  @State() liveMessage = ''
  @State() focusCell?: SeriesFocusCell
  @State() ringVisible = false
  @State() tooltipDismissed = false
  @State() metricsVersion = 0

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * Heading above the chart. It names the chart for assistive technology when there is no `aria-label` or `aria-labelledby`.
   */
  @Prop()
  @Type('string')
  readonly heading: string = ''

  /**
   * Defines the heading element. Changes the semantics only, never the visual size. Use `span` or `p` for a non-heading.
   */
  @Prop()
  @OneOf(HEADING_TAGS)
  readonly headingLevel: HeadingTag = 'h2'

  /**
   * Subheading below the heading.
   */
  @Prop()
  @Type('string')
  readonly subheading: string = ''

  /**
   * The data as a list of series, or as a JSON string when set through an attribute. `min` and `max` of a point are ignored.
   */
  @Prop()
  readonly data: AreaChartSeries[] | string = []

  @Watch('timeline')
  timelineChanged() {
    this.chart.resetRange()
  }

  @Watch('xScaleType')
  xScaleTypeChanged() {
    this.chart.resetRange()
  }

  @Watch('xScaleMin')
  xScaleMinChanged(next?: ChartXValue, previous?: ChartXValue) {
    this.chart.xBoundChanged(next, previous)
  }

  @Watch('xScaleMax')
  xScaleMaxChanged(next?: ChartXValue, previous?: ChartXValue) {
    this.chart.xBoundChanged(next, previous)
  }

  @Watch('roundDomains')
  roundDomainsChanged() {
    this.chart.resetRange()
  }

  @Watch('data')
  dataChanged() {
    this.chart.parseResults()
  }

  /**
   * Fixed size as `[width, height]`, or as a JSON string. Without it the chart fills its container.
   */
  @Prop()
  readonly view?: [number, number] | string

  @Watch('view')
  viewChanged() {
    this.chart.parseView()
  }

  /**
   * Type of the x scale. `auto` infers it from the values: dates are time, numbers are linear, anything else is ordinal.
   */
  @Prop()
  @OneOf(AREA_CHART_SCALE_TYPES)
  readonly xScaleType: AreaChartScaleType = 'auto'

  /**
   * Shows the legend with one entry per series.
   */
  @Prop()
  @Type('boolean')
  readonly legend: boolean = false

  /**
   * Visible title of the legend. Without it the title is a translated "Legend". An empty string hides the title.
   */
  @Prop()
  @Type('string')
  readonly legendTitle?: string

  @Watch('legend')
  legendChanged() {
    this.chart.requestMeasure()
  }

  /**
   * Where the legend sits relative to the plot. Below 30rem host width a right legend sits below.
   */
  @Prop()
  @OneOf(AREA_CHART_LEGEND_POSITIONS)
  readonly legendPosition: AreaChartLegendPosition = 'below'

  @Watch('legendPosition')
  legendPositionChanged() {
    this.chart.requestMeasure()
  }

  /**
   * Shows the x axis with ticks. Set `false` to hide it.
   */
  @Prop()
  @Type('boolean')
  readonly xAxis: boolean = true

  /**
   * Shows the y axis with ticks. Set `false` to hide it.
   */
  @Prop()
  @Type('boolean')
  readonly yAxis: boolean = true

  /**
   * Text of the x axis label. Shows when the x axis is shown.
   */
  @Prop()
  @Type('string')
  readonly xAxisLabel?: string

  /**
   * Text of the y axis label. Shows when the y axis is shown.
   */
  @Prop()
  @Type('string')
  readonly yAxisLabel?: string

  /**
   * Renders the data table open from the start. The toggle still opens and closes it.
   */
  @Prop()
  @Type('boolean')
  readonly showDataTable: boolean = false

  @Watch('showDataTable')
  showDataTableChanged() {
    this.chart.syncDataTable()
  }

  /**
   * Draws horizontal grid lines at the y axis ticks.
   */
  @Prop()
  @Type('boolean')
  readonly showGridLines: boolean = true

  /**
   * Fits the y domain to the data instead of including zero. The areas then grow from the plot edge nearer
   * to zero, or from the zero line when the data crosses zero.
   */
  @Prop()
  @Type('boolean')
  readonly autoScale: boolean = false

  /**
   * Rounds the domains to nice values, so an axis ends on a round tick at or above the data maximum. `'y'` rounds only the y axis, `true` rounds both axes and `false` keeps the raw data extent.
   */
  @Prop()
  readonly roundDomains: boolean | 'y' = 'y'

  /**
   * Lower bound of the x domain.
   */
  @Prop()
  readonly xScaleMin?: number | string | Date

  /**
   * Upper bound of the x domain.
   */
  @Prop()
  readonly xScaleMax?: number | string | Date

  /**
   * Lower bound of the y domain.
   */
  @Prop()
  @Type('number')
  readonly yScaleMin?: number

  /**
   * Upper bound of the y domain.
   */
  @Prop()
  @Type('number')
  readonly yScaleMax?: number

  /**
   * Shortens x tick labels to `maxXAxisTickLength` characters.
   */
  @Prop()
  @Type('boolean')
  readonly trimXAxisTicks: boolean = true

  /**
   * Shortens y tick labels to `maxYAxisTickLength` characters.
   */
  @Prop()
  @Type('boolean')
  readonly trimYAxisTicks: boolean = true

  /**
   * Maximum length of an x tick label when trimmed.
   */
  @Prop()
  @Type('number')
  readonly maxXAxisTickLength: number = 16

  /**
   * Maximum length of a y tick label when trimmed.
   */
  @Prop()
  @Type('number')
  readonly maxYAxisTickLength: number = 16

  /**
   * Turns x tick labels upright when they overlap. They then read from bottom to top.
   */
  @Prop()
  @Type('boolean')
  readonly rotateXAxisTicks: boolean = true

  /**
   * Wraps x tick labels onto two lines when they overlap.
   */
  @Prop()
  @Type('boolean')
  readonly wrapTicks: boolean = false

  /**
   * Formats x tick labels. JS property only.
   */
  @Prop()
  readonly xAxisTickFormatting?: ChartXFormatter

  /**
   * Formats y tick labels. It shapes the axis ticks only: point names, tooltip and data table use the tooltip value format. JS property only.
   */
  @Prop()
  readonly yAxisTickFormatting?: ChartYFormatter

  /**
   * Explicit x ticks as a list or a JSON string.
   */
  @Prop()
  readonly xAxisTicks?: ChartXValue[] | string

  @Watch('xAxisTicks')
  xAxisTicksChanged() {
    this.chart.parseXTicks()
  }

  /**
   * Explicit y ticks as a list or a JSON string.
   */
  @Prop()
  readonly yAxisTicks?: number[] | string

  @Watch('yAxisTicks')
  yAxisTicksChanged() {
    this.chart.parseYTicks()
  }

  /**
   * Colors that replace the built-in palette: a preset name (`green`, `purple`, `yellow`, `red`), a `{ domain: [...] }` object or its JSON string. The presets hold light colors below 3:1 contrast, so pair them with data labels or a data table.
   */
  @Prop()
  readonly scheme?: ChartColorScheme | string

  @Watch('scheme')
  schemeChanged() {
    this.chart.parseScheme()
  }

  /**
   * How the scheme colors map to the series. `ordinal` picks one color per series, `linear` interpolates across the series and `quantile` groups them.
   */
  @Prop()
  @OneOf(AREA_CHART_SCHEME_TYPES)
  readonly schemeType: AreaChartSchemeType = 'ordinal'

  /**
   * Color per series name, as `[{ name, value }]`, a JSON string, or a function that returns a color. A function is a JS property only.
   */
  @Prop()
  readonly customColors?: ChartCustomColor[] | string | ((name: string) => string)

  @Watch('customColors')
  customColorsChanged() {
    this.chart.parseCustomColors()
  }

  /**
   * Shows a timeline with small areas under the plot to zoom the x range. Hidden for an ordinal x scale.
   */
  @Prop()
  @Type('boolean')
  readonly timeline: boolean = false

  /**
   * Reveals the areas with a short animation. Off on the server and under reduced motion.
   */
  @Prop()
  @Type('boolean')
  readonly animations: boolean = true

  /**
   * Turns the tooltip and the crosshair off.
   */
  @Prop()
  @Type('boolean')
  readonly tooltipDisabled: boolean = false

  /**
   * Series to highlight from outside, as a list or a JSON string. Hover and keyboard focus highlight more series and never drop these.
   */
  @Prop()
  readonly activeEntries: ChartActiveEntry[] | string = []

  @Watch('activeEntries')
  activeEntriesChanged() {
    this.chart.parseActiveEntries()
  }

  /**
   * Curve of the upper area edge. Parameterized d3 curves have no equivalent.
   */
  @Prop()
  @OneOf(AREA_CHART_CURVES)
  readonly curve: AreaChartCurve = 'linear'

  /**
   * When the point markers show: at the hovered or focused x position (`hover`), or never (`none`). The crosshair shows in both cases. Up to eight series differ by color alone (WCAG 1.4.1), so keep the legend or data table visible.
   */
  @Prop()
  @OneOf(AREA_CHART_MARKERS)
  readonly markers: AreaChartMarkers = 'hover'

  /**
   * Horizontal reference lines as `[{ name, value }]`, or as a JSON string. The y domain extends to cover them.
   */
  @Prop()
  readonly referenceLines?: ChartReferenceLine[] | string

  @Watch('referenceLines')
  referenceLinesChanged() {
    this.chart.parseReferenceLines()
  }

  /**
   * Shows the name of each reference line next to it.
   */
  @Prop()
  @Type('boolean')
  readonly showRefLabels: boolean = true

  /**
   * Returns plain text for the tooltip of a single point. Replaces the default content. JS property only.
   */
  @Prop()
  readonly tooltipFormatting?: (context: ChartPointTooltipContext) => string

  /**
   * Returns plain text for the tooltip that lists every series at one x position. Replaces the default content. JS property only.
   */
  @Prop()
  readonly seriesTooltipFormatting?: (context: ChartSeriesTooltipContext) => string

  /**
   * Emits when a point or a legend entry is selected.
   */
  @Event({ eventName: 'dsSelect' }) dsSelectEventEmitter!: EventEmitter<ChartSelectDetail>

  /**
   * Emits when a series gets highlighted: pointer hover on one of its points, keyboard focus on a point, or hover or focus on its legend entry.
   */
  @Event({ eventName: 'dsActivate' }) dsActivateEventEmitter!: EventEmitter<ChartActivateDetail>

  /**
   * Emits when the highlight of a series ends.
   */
  @Event({ eventName: 'dsDeactivate' }) dsDeactivateEventEmitter!: EventEmitter<ChartActivateDetail>

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  componentWillLoad() {
    this.chart.willLoad()
  }

  connectedCallback() {
    this.chart.connect()
  }

  componentDidLoad() {
    this.chart.didLoad()
  }

  @ListenToResize()
  listenToResize() {
    this.chart.measure()
  }

  componentDidRender() {
    this.chart.didRender()
  }

  disconnectedCallback() {
    this.chart.disconnect()
  }

  /**
   * PUBLIC LISTENERS
   * ─────────────────────────────────────────────────────
   */

  @Listen('pointerdown', { target: 'document' })
  listenToPointerDown(event: PointerEvent) {
    this.chart.onDocumentPointerDown(event)
  }

  @Listen('keydown', { target: 'document', capture: true })
  listenToKeyDown(event: KeyboardEvent) {
    this.chart.onDocumentKeyDown(event)
  }

  @Listen('scroll', { target: 'window', capture: true, passive: true })
  listenToScroll() {
    this.chart.onScroll()
  }

  /**
   * PUBLIC METHODS
   * ─────────────────────────────────────────────────────
   */

  /**
   * @internal define config for the component
   */
  @Method()
  @ListenToConfig()
  async configChanged(state: DsConfigState): Promise<void> {
    this.language = state.language
    this.region = state.region
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const model = this.chart.getModel()
    return (
      <Host {...this.chart.hostAttributes()}>
        <ChartSeriesView
          chart={this.chart}
          model={model}
          xLineY={model.baseline}
          renderSeries={index => (
            <path
              key="area"
              data-series={model.results[index].name}
              class="ds-area-chart__area"
              d={model.paths[index].area}
              style={{ '--_c': getSeriesPaint(model, index) }}
            />
          )}
        />
      </Host>
    )
  }
}
