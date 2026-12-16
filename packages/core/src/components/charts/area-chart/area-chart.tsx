import {
  Build,
  Component,
  Element,
  Event,
  EventEmitter,
  forceUpdate,
  Host,
  Listen,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import { HEADING_TAGS, type HeadingTag } from '../../structure/heading/heading.interfaces'
import { DsComponentInterface, DsConfigState, DsLanguage, DsRegion, ListenToConfig, defaultConfig } from '@global'
import {
  inheritAttributes,
  ListenToResize,
  Logger,
  OneOf,
  prefersReducedMotion,
  Type,
  type LogInstance,
  type ResizeObserver,
} from '@utils'
import { isNumberList, isReferenceLineList, isSeriesList, isXTickList, parseJsonProp } from '../common/chart.props'
import { isActive, isInactive } from '../common/chart.active'
import { ChartActiveController } from '../common/chart.active-controller'
import {
  parseActiveEntries,
  parseCustomColors,
  parseScheme,
  parseView,
  warnDuplicateNames,
  type ChartCustomColors,
} from '../common/chart.inputs'
import {
  handleGridKey,
  hasCellFocus,
  isFocusVisible,
  moveTabStop,
  readGridCell,
  restoreCellFocus,
} from '../common/chart.focus'
import { ChartTableController } from '../common/chart.table-controller'
import { createTryFormat } from '../common/chart.format'
import { DEFAULT_VIEW } from '../common/chart.layout'
import { DEFAULT_CHART_METRICS, getChartPalette, resolveChartSize } from '../common/chart.metrics'
import { ChartMetricsController } from '../common/chart.metrics-controller'
import { pickAxisInput, pickTextMetrics, sameInput } from '../common/chart.model'
import { createNameWarning, resolveChartName, type ChartName } from '../common/chart.name'
import { ChartTooltipController } from '../common/chart.tooltip-controller'
import { ChartTimelineController } from '../common/chart.timeline-controller'
import { hitTestSeries, resolvePointerHover, type SeriesHover } from '../common/chart.pointer'
import {
  ChartCellNameCache,
  dateDetail,
  formatTimelineValue,
  getSeriesSummary,
  getSeriesTableContent,
  getSeriesTooltipContent,
  type SeriesTextContext,
} from '../common/chart.series-text'
import {
  ChartSeriesFocusRing,
  ChartSeriesGrid,
  getNextSeriesCell,
  getSeriesRoving,
  staysInRow,
  type SeriesFocusCell,
  type SeriesRoving,
} from '../common/chart-series-grid'
import {
  ChartHitArea,
  ChartHover,
  ChartLiveRegion,
  ChartReferenceLines,
  ChartResetButton,
} from '../common/chart-series-overlay'
import { hasValue, rawNameOf, type GridRow } from '../common/chart.series-model'
import type { ChartSwatchSize } from '../common/chart-swatch'
import { getMarkerExtent } from '../common/chart.markers'
import { createColorResolver, resolvePx } from '../common/chart.css'
import { fillTemplate, getAreaSummaryTemplate, i18nChart } from '../common/chart.i18n'
import { ChartLegend, type ChartLegendEntry } from '../common/chart-legend'
import { ChartTimeline, type TimelineSelection } from '../common/chart-timeline'
import { ChartTooltip } from '../common/chart-tooltip'
import { ChartFrame, ChartPlot } from '../common/chart-frame'
import { ChartAxes } from '../common/chart-axes'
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
import { buildAreaChartModel, type AreaChartModelInput, type AreaModel as Model } from './area-chart.model'

const POINT_RADIUS = 12
const RING_MIN_RADIUS = 10.5
const RING_CLEARANCE = 4
const TIMELINE_HIT_SIZE = 24
// ds-token-check: intentional — fallbacks for the server, where a custom property does not resolve
const MARKER_SIZE_FALLBACK = 8
const TIMELINE_HEIGHT_FALLBACK = 48
const POINT_BUDGET = 5000
const NAME = 'area-chart'
const BLOCK = `ds-${NAME}`
const PALETTE = getChartPalette(NAME)

const sameXBound = (a?: ChartXValue, b?: ChartXValue): boolean =>
  a === b || (a instanceof Date && b instanceof Date && a.getTime() === b.getTime())

let chartIds = 0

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
  private tooltipId = `ds-area-chart-tooltip-${chartIds++}`
  private svgEl?: SVGElement
  private plotEl?: HTMLDivElement
  private timelineHeight = TIMELINE_HEIGHT_FALLBACK
  private tooltipEl?: HTMLDivElement
  private model?: Model
  private inherited: Record<string, string> = {}
  private restoreFocus = false
  private remeasure = false
  private modelInput?: AreaChartModelInput
  private colors = createColorResolver(() => this.el)
  private warnName = createNameWarning(BLOCK)
  private metricsCtl = new ChartMetricsController(() => this.el, NAME, {
    readProbes: () => {
      const changed = this.readSeriesProbes()
      this.colors.clear()
      if (this.model) this.warmColors(this.model)
      return changed
    },
    onChange: () => this.metricsVersion++,
  })
  private activeEntryCtl = new ChartActiveController(this)
  private table = new ChartTableController(() => forceUpdate(this))
  private timelineCtl = new ChartTimelineController({
    model: () => this.model,
    svg: () => this.svgEl,
    brush: () => this.brush,
    setBrush: brush => (this.brush = brush),
    rangeMessage: (from, to, model) =>
      fillTemplate(i18nChart[this.language].showingRange, {
        from: formatTimelineValue(from, model, this.locale),
        to: formatTimelineValue(to, model, this.locale),
      }),
    announce: message => (this.liveMessage = message),
  })
  private cellNames = new ChartCellNameCache()
  private markerSize = MARKER_SIZE_FALLBACK
  private swatch: ChartSwatchSize = {
    width: DEFAULT_CHART_METRICS.swatchHeight,
    height: DEFAULT_CHART_METRICS.swatchHeight,
    marker: MARKER_SIZE_FALLBACK,
  }
  private tooltip = new ChartTooltipController(() => this.clearHover())
  private tryFormat = createTryFormat(message => this.log(message))
  private readonly baseId = this.tooltipId.replace('-tooltip', '')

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
    this.clearBrushAndHover()
  }

  @Watch('xScaleType')
  xScaleTypeChanged() {
    this.clearBrushAndHover()
  }

  @Watch('xScaleMin')
  xScaleMinChanged(next?: ChartXValue, previous?: ChartXValue) {
    if (!sameXBound(next, previous)) this.clearBrushAndHover()
  }

  @Watch('xScaleMax')
  xScaleMaxChanged(next?: ChartXValue, previous?: ChartXValue) {
    if (!sameXBound(next, previous)) this.clearBrushAndHover()
  }

  @Watch('roundDomains')
  roundDomainsChanged() {
    this.clearBrushAndHover()
  }

  @Watch('data')
  dataChanged() {
    this.restoreFocus = hasCellFocus(this.el.shadowRoot)
    this.brush = undefined
    this.clearHover()
    this.parsedResults = parseJsonProp<ChartSeries[]>(this.data, 'data', [], this.logMessage, isSeriesList)
    warnDuplicateNames(this.parsedResults, 'series', this.logMessage)
    const points = this.parsedResults.reduce((sum, result) => sum + result.series.length, 0)
    if (points > POINT_BUDGET) {
      console.warn(
        `[ds-area-chart] "data" has ${points} points. Above ${POINT_BUDGET} points, hover and timeline drag get slow.`,
      )
    }
  }

  /**
   * Fixed size as `[width, height]`, or as a JSON string. Without it the chart fills its container.
   */
  @Prop()
  readonly view?: [number, number] | string

  @Watch('view')
  viewChanged() {
    this.parsedView = parseView(this.view, this.logMessage)
    this.remeasure = true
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
    this.remeasure = true
  }

  /**
   * Where the legend sits relative to the plot. Below 30rem host width a right legend sits below.
   */
  @Prop()
  @OneOf(AREA_CHART_LEGEND_POSITIONS)
  readonly legendPosition: AreaChartLegendPosition = 'below'

  @Watch('legendPosition')
  legendPositionChanged() {
    this.remeasure = true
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
    this.table.setOpen(this.showDataTable)
  }

  /**
   * Draws horizontal grid lines at the y axis ticks.
   */
  @Prop()
  @Type('boolean')
  readonly showGridLines: boolean = false

  /**
   * Fits the y domain to the data instead of including zero. The areas then grow from the plot bottom.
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
   * Rotates x tick labels by 30 degrees when they overlap.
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
    this.parsedXTicks = parseJsonProp<ChartXValue[] | undefined>(
      this.xAxisTicks,
      'xAxisTicks',
      undefined,
      this.logMessage,
      isXTickList,
    )
  }

  /**
   * Explicit y ticks as a list or a JSON string.
   */
  @Prop()
  readonly yAxisTicks?: number[] | string

  @Watch('yAxisTicks')
  yAxisTicksChanged() {
    this.parsedYTicks = parseJsonProp<number[] | undefined>(
      this.yAxisTicks,
      'yAxisTicks',
      undefined,
      this.logMessage,
      isNumberList,
    )
  }

  /**
   * Colors that replace the built-in palette, as `{ domain: [...] }` object or JSON string.
   */
  @Prop()
  readonly scheme?: ChartColorScheme | string

  @Watch('scheme')
  schemeChanged() {
    this.parsedScheme = parseScheme(this.scheme, this.logMessage)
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
    this.parsedCustomColors = parseCustomColors(this.customColors, this.logMessage)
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
    this.activeEntryCtl.setExternal(parseActiveEntries(this.activeEntries, this.logMessage))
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
    this.parsedReferenceLines = parseJsonProp<ChartReferenceLine[]>(
      this.referenceLines,
      'referenceLines',
      [],
      this.logMessage,
      isReferenceLineList,
    )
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
    this.showDataTableChanged()
    this.dataChanged()
    this.viewChanged()
    this.activeEntriesChanged()
    this.referenceLinesChanged()
    this.xAxisTicksChanged()
    this.yAxisTicksChanged()
    this.schemeChanged()
    this.customColorsChanged()
    this.inherited = inheritAttributes(this.el, ['aria-label', 'aria-labelledby'])
    this.metricsCtl.refresh()
  }

  connectedCallback() {
    this.metricsCtl.connect()
  }

  componentDidLoad() {
    this.measure()
    this.warnName(this.getChartName())
  }

  @ListenToResize()
  listenToResize() {
    this.measure()
  }

  componentDidRender() {
    if (this.restoreFocus) {
      this.restoreFocus = false
      restoreCellFocus(this.el.shadowRoot)
    }
    this.table.syncScroll()
    if (this.remeasure) {
      this.remeasure = false
      this.measure()
    }
    this.timelineCtl.afterRender(this.el.shadowRoot, BLOCK)
    if (this.hover && this.tooltipEl && !this.tooltipEl.hidden) {
      this.metricsCtl.placeTooltip(this.tooltipEl, this.hover.clientX, this.hover.clientY, this.hover.radius)
    }
  }

  disconnectedCallback() {
    this.tooltip.destroy()
    this.timelineCtl.destroy()
    this.metricsCtl.disconnect()
  }

  /**
   * PUBLIC LISTENERS
   * ─────────────────────────────────────────────────────
   */

  @Listen('pointerdown', { target: 'document' })
  listenToPointerDown(event: PointerEvent) {
    if (this.hover && !event.composedPath().includes(this.el)) this.clearHover()
  }

  @Listen('keydown', { target: 'document', capture: true })
  listenToKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !this.hover || this.tooltipDisabled || this.tooltipDismissed) return
    this.tooltipDismissed = true
  }

  @Listen('scroll', { target: 'window', capture: true, passive: true })
  listenToScroll() {
    const hover = this.hover
    if (!hover) return
    this.tooltip.followAnchor(
      hover.cell,
      () => this.tooltipEl,
      () => this.hover === hover,
      (clientX, clientY) => {
        hover.clientX = clientX
        hover.clientY = clientY
        this.metricsCtl.placeTooltip(this.tooltipEl, clientX, clientY, hover.radius)
      },
    )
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
   * EVENT HANDLERS
   * ─────────────────────────────────────────────────────
   */

  private applyPointer(clientX: number, clientY: number) {
    const hit = hitTestSeries(this.model, this.svgEl, clientX, clientY, POINT_RADIUS)
    if (!hit) return
    this.setPointerActive(hit.point)
    if (this.tooltipDisabled) return
    const previous = this.hover
    if (this.tooltipDismissed && previous?.column !== hit.column) this.tooltipDismissed = false
    const next = resolvePointerHover(previous, hit, clientX, clientY, this.tooltipEl)
    if (next === 'keep') return
    if (next === 'follow' && previous) {
      previous.clientY = clientY
      if (this.tooltipEl && !this.tooltipEl.hidden) {
        this.metricsCtl.placeTooltip(this.tooltipEl, previous.clientX, clientY)
      }
      return
    }
    if (typeof next === 'object') this.hover = next
  }

  private handlePointerMove = (event: PointerEvent) => {
    if (!this.model) return
    this.tooltip.queueMove(event.clientX, event.clientY, (clientX, clientY) => this.applyPointer(clientX, clientY))
  }

  private handleClick = (event: PointerEvent) => {
    if (this.model) {
      this.tooltip.dropMove()
      this.applyPointer(event.clientX, event.clientY)
    }
    const model = this.model
    const hit = hitTestSeries(model, this.svgEl, event.clientX, event.clientY, POINT_RADIUS)
    if (!model || hit?.point === undefined) return
    const column = model.columns[hit.column]
    const item = model.lookup[hit.point]?.get(column.key)
    if (!hasValue(item)) return
    this.dsSelectEventEmitter.emit({
      source: 'point',
      series: model.entries[hit.point].name,
      name: rawNameOf(item),
      ...dateDetail(model, item.name),
      value: item.value,
    })
  }

  private clearHover() {
    this.hover = undefined
    this.setPointerActive(undefined)
  }

  private clearBrushAndHover() {
    this.brush = undefined
    this.clearHover()
  }

  /** Highlights the series under the pointer, without dropping a highlight from keyboard focus or `activeEntries`. */
  private setPointerActive(index: number | undefined) {
    const name = index === undefined ? undefined : this.model?.entries[index]?.name
    this.activeEntryCtl.setPointer(name === undefined ? undefined : { name })
  }

  private handleCellFocus = (row: GridRow, cellIndex: number, event: FocusEvent) => {
    const model = this.model
    const cell = row.cells[cellIndex]
    if (!model || !cell) return
    const target = moveTabStop(this.el.shadowRoot, event)
    this.focusCell = { rowIndex: row.rowIndex, key: cell.key, index: cellIndex }
    this.tooltipDismissed = false
    this.ringVisible = isFocusVisible(target)
    this.activeEntryCtl.setKeyboard({ name: row.series })
    if (this.tooltipDisabled) return
    const rect = target.getBoundingClientRect()
    this.hover = {
      column: cell.columnIndex,
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2,
      nearest: row.rowIndex,
      cell: target,
      radius: this.ringRadius(row.rowIndex) * (rect.width / (2 * POINT_RADIUS)),
    }
  }

  private handleCellBlur = (row: GridRow, event: FocusEvent) => {
    this.ringVisible = false
    if (!staysInRow(row, event)) this.activeEntryCtl.releaseKeyboard()
    this.clearHover()
  }

  private handleGridKeyDown = (event: KeyboardEvent) => {
    const model = this.model
    const position = readGridCell(event)
    const row = position && model?.rows[position.row]
    const cell = position && row?.cells[position.cell]
    if (!model || !position || !row || !cell) return
    handleGridKey(event, this.el.shadowRoot, {
      select: () =>
        this.dsSelectEventEmitter.emit({
          source: 'point',
          series: row.series,
          name: rawNameOf(cell.item),
          ...dateDetail(model, cell.item.name),
          value: cell.item.value as number,
        }),
      next: key => getNextSeriesCell(model, row, position.cell, key, event.ctrlKey),
      onMove: () => (this.tooltipDismissed = false),
    })
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private getSize(): [number, number] {
    return resolveChartSize(this.parsedView, this.measured, DEFAULT_VIEW)
  }

  private measure() {
    const size = this.metricsCtl.measure(this.plotEl, this.parsedView, this.measured)
    if (size) this.measured = size
  }

  /** Reads the timeline height, the marker size and the square swatch size. Returns true when one of them changed. */
  private readSeriesProbes(): boolean {
    let changed = false
    const timelineHeight = resolvePx(this.el, '--_area-chart-timeline-height', TIMELINE_HEIGHT_FALLBACK)
    if (timelineHeight !== this.timelineHeight) {
      this.timelineHeight = timelineHeight
      changed = true
    }
    this.markerSize = resolvePx(this.el, '--_area-chart-marker-size', MARKER_SIZE_FALLBACK)
    const { swatchHeight: size } = this.metricsCtl.metrics
    if (size !== this.swatch.height || this.markerSize !== this.swatch.marker) {
      this.swatch = { width: size, height: size, marker: this.markerSize }
      changed = true
    }
    return changed
  }

  private warmColors(model: Model) {
    model.entries.forEach(entry => this.colors.resolve(entry.color))
  }

  private get locale(): string {
    return `${this.language}-${this.region}`
  }

  private ringRadius(rowIndex: number): number {
    const entry: ChartLegendEntry | undefined = this.model?.entries[rowIndex]
    const extent = entry ? getMarkerExtent(entry.marker, this.markerSize) : this.markerSize
    return Math.max(RING_MIN_RADIUS, extent + RING_CLEARANCE)
  }

  private logMessage = (message: string) => this.log(message)

  /** Returns the last model while every input is unchanged, so hover and focus renders skip the layout work. */
  private getModel(): Model {
    const [width, height] = this.getSize()
    const input: AreaChartModelInput = {
      width,
      height,
      ...pickAxisInput(this),
      results: this.parsedResults,
      xScaleType: this.xScaleType,
      timeline: this.timeline,
      timelineHeight: this.timelineHeight,
      referenceLines: this.parsedReferenceLines,
      autoScale: this.autoScale,
      yScaleMin: this.yScaleMin,
      yScaleMax: this.yScaleMax,
      xScaleMin: this.xScaleMin,
      xScaleMax: this.xScaleMax,
      xTicks: this.parsedXTicks,
      yTicks: this.parsedYTicks,
      brush: this.brush,
      locale: this.locale,
      ...pickTextMetrics(this.metricsCtl.metrics),
      palette: PALETTE,
      resolvedSchemeColors: this.metricsCtl.metrics.palette,
      scheme: this.parsedScheme,
      schemeType: this.schemeType,
      customColors: this.parsedCustomColors,
      curve: this.curve,
      gradientId: `${this.tooltipId}-value-gradient`,
      tryFormat: this.tryFormat,
      log: this.logMessage,
      metricsVersion: this.metricsVersion,
    }
    if (this.model && sameInput(this.modelInput, input)) return this.model
    this.modelInput = input
    this.model = buildAreaChartModel(input)
    this.warmColors(this.model)
    return this.model
  }

  private getTextContext(model: Model): SeriesTextContext {
    return {
      model,
      language: this.language,
      locale: this.locale,
      tryFormat: this.tryFormat,
      resolveColor: color => this.colors.resolve(color),
      referenceLines: this.parsedReferenceLines,
      xAxisLabel: this.xAxisLabel,
      yAxisLabel: this.yAxisLabel,
      tooltipFormatting: this.tooltipFormatting,
      seriesTooltipFormatting: this.seriesTooltipFormatting,
    }
  }

  private getLegendTitle(): string {
    return this.legendTitle ?? i18nChart[this.language].legend
  }

  private getChartName(): ChartName {
    const fallback = i18nChart[this.language].areaChartFallbackName
    return resolveChartName(this.el, this.inherited, this.heading, fallback)
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  private renderGrid(model: Model, text: SeriesTextContext, roving: SeriesRoving | undefined) {
    if (!roving) return null
    this.cellNames.refresh([
      this.parsedResults,
      this.language,
      this.region,
      this.xScaleType,
      this.tooltipFormatting,
      model.timeClock,
    ])
    return (
      <ChartSeriesGrid
        block={BLOCK}
        model={model}
        roving={roving}
        label={fillTemplate(i18nChart[this.language].dataPoints, { name: this.getChartName().name })}
        hintId={`${this.baseId}-hint`}
        radius={POINT_RADIUS}
        cellName={(row, cell) => this.cellNames.get(text, row, cell)}
        onKeyDown={this.handleGridKeyDown}
        onCellFocus={this.handleCellFocus}
        onCellBlur={this.handleCellBlur}
      />
    )
  }

  private renderTimeline(model: Model, timeline: NonNullable<Model['timeline']>) {
    const strings = i18nChart[this.language]
    const [start, end] = timeline.selection
    const ctl = this.timelineCtl
    return (
      <g key="timeline" transform={`translate(0,${timeline.top})`}>
        <ChartTimeline
          block={BLOCK}
          width={model.plotWidth}
          height={timeline.height}
          startX={timeline.toX(start)}
          endX={timeline.toX(end)}
          paths={timeline.paths}
          labels={{ group: strings.timeRange, start: strings.rangeStart, end: strings.rangeEnd }}
          values={{ min: timeline.fullDomain[0], max: timeline.fullDomain[1], start, end }}
          valueText={{
            start: formatTimelineValue(start, model, this.locale),
            end: formatTimelineValue(end, model, this.locale),
          }}
          hitSize={TIMELINE_HIT_SIZE}
          onTrackPointerDown={ctl.onTrackPointerDown}
          onSelectionPointerDown={ctl.onSelectionPointerDown}
          onHandlePointerDown={ctl.onHandlePointerDown}
          onHandlePointerMove={ctl.onHandlePointerMove}
          onHandlePointerUp={ctl.onHandlePointerUp}
          onHandleKeyDown={ctl.onHandleKeyDown}
        />
      </g>
    )
  }

  render() {
    const model = this.getModel()
    const text = this.getTextContext(model)
    const showLegend = this.legend && model.entries.length > 0
    const tooltipContent =
      this.hover && !this.tooltipDisabled && !this.tooltipDismissed
        ? getSeriesTooltipContent(text, this.hover)
        : undefined
    const roving = getSeriesRoving(model, this.focusCell)
    const chart = this.getChartName()
    const Heading = HEADING_TAGS.includes(this.headingLevel) ? this.headingLevel : 'h2'

    return (
      <Host
        class={{ 'is-animated': this.animations && Build.isBrowser && !prefersReducedMotion() }}
        style={this.parsedView ? { width: `${this.parsedView[0]}px` } : undefined}
      >
        <ChartFrame
          block={BLOCK}
          baseId={this.baseId}
          heading={this.heading}
          subheading={this.subheading}
          headingTag={Heading}
          name={chart}
          summary={getSeriesSummary(text, getAreaSummaryTemplate(this.language, model.results.length))}
          hint={roving ? i18nChart[this.language].keyboardHint : undefined}
          legendPosition={showLegend ? this.legendPosition : undefined}
          legend={
            showLegend && (
              <ChartLegend
                block={BLOCK}
                title={this.getLegendTitle()}
                label={i18nChart[this.language].legend}
                entries={model.entries}
                swatch={this.swatch}
                swatchKind="box"
                onActivate={name => this.activeEntryCtl.activate({ name })}
                onDeactivate={name => this.activeEntryCtl.releaseLegend(name)}
                onSelect={series => this.dsSelectEventEmitter.emit({ source: 'legend', series })}
              />
            )
          }
          table={roving ? getSeriesTableContent(text, chart.name) : undefined}
          tableController={this.table}
          tableToggleLabel={i18nChart[this.language].dataTable}
          tooltip={
            <ChartTooltip
              block={BLOCK}
              id={this.tooltipId}
              hidden={!tooltipContent}
              content={tooltipContent}
              swatch={this.swatch}
              swatchKind="box"
              onRef={el => (this.tooltipEl = el)}
              onPointerEnter={this.tooltip.cancelHide}
              onPointerLeave={this.tooltip.scheduleHide}
            />
          }
        >
          <ChartPlot
            block={BLOCK}
            width={model.width}
            height={model.height}
            fixed={!!this.parsedView}
            plotRef={el => (this.plotEl = el)}
            svgRef={el => (this.svgEl = el)}
          >
            <defs>
              {model.valueColor?.gradientId && (
                <linearGradient
                  key="value-gradient"
                  id={model.valueColor.gradientId}
                  class="ds-area-chart__value-gradient"
                  gradientUnits="userSpaceOnUse"
                  x1={0}
                  x2={0}
                  y1={model.yScale(model.valueColor.domain[0])}
                  y2={model.yScale(model.valueColor.domain[1])}
                >
                  {model.valueColor.stops.map(stop => (
                    <stop offset={stop.offset} style={{ stopColor: stop.color }} />
                  ))}
                </linearGradient>
              )}
              <clipPath key="clip" id={`${this.tooltipId}-clip`}>
                <rect
                  x={-1}
                  y={-POINT_RADIUS}
                  width={model.plotWidth + 2}
                  height={model.plotHeight + 2 * POINT_RADIUS}
                />
              </clipPath>
            </defs>
            <g transform={`translate(${model.plotLeft},${model.plotTop})`}>
              <ChartAxes
                block={BLOCK}
                model={model}
                xAxis={this.xAxis}
                yAxis={this.yAxis}
                yGrid={this.showGridLines}
                fitLabel={this.metricsCtl.fitLabel}
                xAxisLabel={this.xAxisLabel}
                yAxisLabel={this.yAxisLabel}
              />
              <g
                key="series"
                class="ds-area-chart__series-group"
                aria-hidden="true"
                clip-path={`url(#${this.tooltipId}-clip)`}
              >
                {model.results.map((result, index) => (
                  <g
                    key={`series-${index}`}
                    data-series={result.name}
                    class={{
                      'ds-area-chart__series': true,
                      'is-active': isActive(this.active, result.name),
                      'is-inactive': isInactive(this.active, result.name),
                    }}
                  >
                    <path
                      key="area"
                      data-series={result.name}
                      class="ds-area-chart__area"
                      d={model.paths[index].area}
                      style={{
                        '--_c':
                          model.valueColor?.gradientId && !model.valueColor.isSolid(result.name)
                            ? `url(#${model.valueColor.gradientId})`
                            : model.entries[index].color,
                      }}
                    />
                  </g>
                ))}
              </g>
              <ChartReferenceLines
                block={BLOCK}
                model={model}
                lines={this.parsedReferenceLines}
                showLabels={this.showRefLabels}
              />
              {!this.tooltipDisabled && (
                <ChartHover
                  block={BLOCK}
                  model={model}
                  hover={this.hover}
                  markers={this.markers !== 'none'}
                  markerSize={this.markerSize}
                />
              )}
              <ChartHitArea
                block={BLOCK}
                model={model}
                inset={POINT_RADIUS}
                onPointerMove={this.handlePointerMove}
                onClick={this.handleClick}
                onPointerLeave={this.tooltip.scheduleHide}
              />
              {this.renderGrid(model, text, roving)}
              <ChartSeriesFocusRing
                block={BLOCK}
                model={model}
                cell={this.focusCell}
                visible={this.ringVisible}
                radius={rowIndex => this.ringRadius(rowIndex)}
              />
              {model.timeline && this.renderTimeline(model, model.timeline)}
            </g>
          </ChartPlot>
          {model.timeline && this.brush && (
            <ChartResetButton
              block={BLOCK}
              label={i18nChart[this.language].resetRange}
              onClick={this.timelineCtl.reset}
            />
          )}
          <ChartLiveRegion block={BLOCK} message={this.liveMessage} />
        </ChartFrame>
      </Host>
    )
  }
}
