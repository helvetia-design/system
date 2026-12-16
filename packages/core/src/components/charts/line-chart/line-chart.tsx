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
import { bisector } from 'd3-array'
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
import { getNextCell } from '../common/chart.grid-nav'
import {
  handleGridKey,
  hasCellFocus,
  isFocusVisible,
  moveTabStop,
  readGridCell,
  restoreCellFocus,
} from '../common/chart.focus'
import { ChartTableController } from '../common/chart.table-controller'
import { observeFonts } from '../common/chart.fonts'
import { createTryFormat, formatTooltipDate, formatTooltipValue, formatTooltipXValue } from '../common/chart.format'
import { DEFAULT_VIEW } from '../common/chart.layout'
import {
  DEFAULT_CHART_METRICS,
  getChartPalette,
  nextPlotSize,
  readChartMetrics,
  resolveChartSize,
  type ChartMetrics,
} from '../common/chart.metrics'
import { pickAxisInput, pickTextMetrics, sameInput } from '../common/chart.model'
import { createNameWarning, getAxisName, resolveChartName, type ChartName } from '../common/chart.name'
import { fitAxisLabel } from '../common/chart.ticks'
import { ChartTooltipController } from '../common/chart.tooltip-controller'
import type { ChartDataTableContent } from '../common/chart-data-table'
import type { ChartSwatchSize } from '../common/chart-swatch'
import { getMarkerExtent, getMarkerPath } from '../common/chart.markers'
import { createColorResolver, resolvePx } from '../common/chart.css'
import { fillTemplate, getSummaryTemplate, i18nChart } from '../common/chart.i18n'
import { ChartLegend, type ChartLegendEntry } from '../common/chart-legend'
import {
  ChartTimeline,
  clampSelection,
  panSelection,
  type TimelineHandle,
  type TimelineSelection,
} from '../common/chart-timeline'
import { ChartTooltip, positionTooltip, type ChartTooltipContent } from '../common/chart-tooltip'
import { ChartFrame, ChartPlot } from '../common/chart-frame'
import { ChartAxes } from '../common/chart-axes'
import { ChartCellGrid } from '../common/chart-cell-grid'
import type {
  ChartActivateDetail,
  ChartActiveEntry,
  ChartColorScheme,
  ChartCustomColor,
  ChartDataItem,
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
  LINE_CHART_CURVES,
  LINE_CHART_LEGEND_POSITIONS,
  LINE_CHART_MARKERS,
  LINE_CHART_SCALE_TYPES,
  LINE_CHART_SCHEME_TYPES,
  type LineChartCurve,
  type LineChartLegendPosition,
  type LineChartMarkers,
  type LineChartScaleType,
  type LineChartSchemeType,
  type LineChartSeries,
} from './line-chart.interfaces'
import {
  buildLineChartModel,
  hasRange,
  hasValue,
  rawNameOf,
  TICK_GAP,
  xKey,
  type Column,
  type GridCell,
  type GridRow,
  type LineChartModelInput,
  type Model,
} from './line-chart.model'

const MARKER_SPACING = 12
const POINT_RADIUS = 12
const RING_MIN_RADIUS = 10.5
const RING_CLEARANCE = 4
const TIMELINE_HIT_SIZE = 24
// ds-token-check: intentional — fallbacks for the server, where a custom property does not resolve
const MARKER_SIZE_FALLBACK = 8
const TIMELINE_HEIGHT_FALLBACK = 48
const LIVE_DELAY = 500
const POINT_BUDGET = 5000
const NAME = 'line-chart'
const BLOCK = `ds-${NAME}`
const PALETTE = getChartPalette(NAME)

const sameXBound = (a?: ChartXValue, b?: ChartXValue): boolean =>
  a === b || (a instanceof Date && b instanceof Date && a.getTime() === b.getTime())

interface FocusCell {
  rowIndex: number
  key: string | number
  index: number
}

interface Roving {
  row: number
  cell: number
}

interface TimelineDrag {
  mode: TimelineHandle | 'pan'
  startValue: number
  startSelection: TimelineSelection
  startClientX: number
  /** Distance from the pointer to the grabbed edge, so the edge does not jump to the pointer. */
  grabOffset: number
  moved: boolean
}

const DRAG_THRESHOLD = 3

interface Hover {
  column: number
  clientX: number
  clientY: number
  /** Index of the series whose point lies within the pointer radius, if any. */
  point?: number
  /** Index of the series whose point at this x is closest to the pointer. */
  nearest?: number
  /** The focused grid cell when the keyboard drives the tooltip. */
  cell?: Element
  /** Screen radius of the focus ring around the cell, the box the tooltip keeps clear of. */
  radius?: number
}

let chartIds = 0

/**
 * Line chart draws one or more series of values as lines on an x/y plot.
 *
 * `aria-label` and `aria-labelledby` on the host are read once when the chart loads. Set them before it loads or re-create the element to change them.
 *
 * @part header - The heading and subheading above the chart.
 * @part chart - The SVG drawing with axes, grid lines, series and timeline.
 * @part legend - The legend container with its title and entries.
 * @part legend-item - One legend entry button: swatch with marker and dash, and the series name.
 * @part tooltip - The tooltip that shows the values at the hovered or focused x position.
 */
@Component({
  tag: 'ds-line-chart',
  styleUrl: 'line-chart.host.scss',
  shadow: true,
})
export class LineChart implements DsComponentInterface, ResizeObserver {
  private tooltipId = `ds-line-chart-tooltip-${chartIds++}`
  private svgEl?: SVGElement
  private plotEl?: HTMLDivElement
  private timelineHeight = TIMELINE_HEIGHT_FALLBACK
  private drag?: TimelineDrag
  private liveTimer?: ReturnType<typeof setTimeout>
  private focusStartHandle = false
  private tooltipEl?: HTMLDivElement
  private model?: Model
  private inherited: Record<string, string> = {}
  private restoreFocus = false
  private remeasure = false
  private modelInput?: LineChartModelInput
  private metrics: ChartMetrics = DEFAULT_CHART_METRICS
  private colors = createColorResolver(() => this.el)
  private warnName = createNameWarning(BLOCK)
  private unobserveFonts?: () => void
  private activeEntryCtl = new ChartActiveController(this)
  private table = new ChartTableController(() => forceUpdate(this))
  private cellNames = new Map<string, string>()
  private cellNameInputs: unknown[] = []
  private markerSize = MARKER_SIZE_FALLBACK
  private swatch: ChartSwatchSize = {
    width: DEFAULT_CHART_METRICS.swatchWidth,
    height: DEFAULT_CHART_METRICS.swatchHeight,
    marker: MARKER_SIZE_FALLBACK,
  }
  private tooltip = new ChartTooltipController(() => this.clearHover())
  private tryFormat = createTryFormat(message => this.log(message))
  private readonly baseId = this.tooltipId.replace('-tooltip', '')

  log!: LogInstance

  @Logger('line-chart')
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
  @State() hover?: Hover
  @State() measured?: [number, number]
  @State() brush?: TimelineSelection
  @State() liveMessage = ''
  @State() focusCell?: FocusCell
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
   * The data as a list of series, or as a JSON string when set through an attribute.
   */
  @Prop()
  readonly data: LineChartSeries[] | string = []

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
        `[ds-line-chart] "data" has ${points} points. Above ${POINT_BUDGET} points, hover and timeline drag get slow.`,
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
  @OneOf(LINE_CHART_SCALE_TYPES)
  readonly xScaleType: LineChartScaleType = 'auto'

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
  @OneOf(LINE_CHART_LEGEND_POSITIONS)
  readonly legendPosition: LineChartLegendPosition = 'below'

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
  readonly showGridLines: boolean = true

  /**
   * Fits the y domain to the data instead of including zero.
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
   * Colors that replace the built-in palette, as `{ domain: [...] }` object or JSON string. Markers and dashes stay.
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
  @OneOf(LINE_CHART_SCHEME_TYPES)
  readonly schemeType: LineChartSchemeType = 'ordinal'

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
   * Shows a timeline under the plot to zoom the x range. Hidden for an ordinal x scale.
   */
  @Prop()
  @Type('boolean')
  readonly timeline: boolean = false

  /**
   * Reveals the lines with a short animation. Off on the server and under reduced motion.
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
   * Curve that joins the points. Parameterized d3 curves have no equivalent.
   */
  @Prop()
  @OneOf(LINE_CHART_CURVES)
  readonly curve: LineChartCurve = 'linear'

  /**
   * When the point markers show: on every point (`always`), only at the hovered or focused x position (`hover`), or never (`none`). With `hover` and `none`, up to eight series differ by color alone (WCAG 1.4.1), so keep the legend or data table visible.
   */
  @Prop()
  @OneOf(LINE_CHART_MARKERS)
  readonly markers: LineChartMarkers = 'always'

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
   * Opacity of the min/max band of points that carry `min` and `max`. Defaults to the Chart token.
   */
  @Prop()
  @Type('number')
  readonly rangeFillOpacity?: number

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
    this.refreshProbes()
  }

  connectedCallback() {
    this.unobserveFonts = observeFonts(this.handleFontsLoaded)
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
    if (this.focusStartHandle) {
      this.focusStartHandle = false
      this.el.shadowRoot?.querySelector<SVGElement>('.ds-line-chart__timeline-thumb[data-handle="start"]')?.focus()
    }
    if (this.hover && this.tooltipEl && !this.tooltipEl.hidden) {
      this.placeTooltip(this.hover.clientX, this.hover.clientY, this.hover.radius)
    }
  }

  disconnectedCallback() {
    this.tooltip.destroy()
    clearTimeout(this.liveTimer)
    this.unobserveFonts?.()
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
        this.placeTooltip(clientX, clientY, hover.radius)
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

  private hitTest(clientX: number, clientY: number) {
    const model = this.model
    if (!model || !this.svgEl || model.columns.length === 0) return undefined
    const rect = this.svgEl.getBoundingClientRect()
    if (rect.width === 0) return undefined
    const scale = model.width / rect.width
    const pointerX = (clientX - rect.left) * scale - model.plotLeft
    const column = bisector<Column, number>(entry => entry.x).center(model.columns, pointerX)
    const pointerY = (clientY - rect.top) * scale - model.plotTop
    const screenX = rect.left + (model.plotLeft + model.columns[column].x) / scale

    let nearest: number | undefined
    let nearestDistance = Infinity
    model.lookup.forEach((items, index) => {
      const item = items.get(model.columns[column].key)
      if (!hasValue(item)) return
      const distance = Math.hypot(model.columns[column].x - pointerX, model.yScale(item.value) - pointerY)
      if (distance < nearestDistance) {
        nearest = index
        nearestDistance = distance
      }
    })
    const point = nearestDistance <= POINT_RADIUS ? nearest : undefined
    return { column, screenX, point, nearest }
  }

  /** True while the pointer crosses the gap between the column and the tooltip, so the tooltip stays reachable. */
  private isHeadingToTooltip(clientX: number, clientY: number, from: Hover): boolean {
    const tooltip = this.tooltipEl
    if (!tooltip || tooltip.hidden) return false
    const rect = tooltip.getBoundingClientRect()
    if (clientY < rect.top || clientY > rect.bottom) return false
    if (rect.left >= from.clientX) return clientX >= from.clientX && clientX < rect.left
    return clientX <= from.clientX && clientX > rect.right
  }

  private applyPointer(clientX: number, clientY: number) {
    const hit = this.hitTest(clientX, clientY)
    if (!hit) return
    this.setPointerActive(hit.point)
    if (this.tooltipDisabled) return
    const previous = this.hover
    if (this.tooltipDismissed && previous?.column !== hit.column) this.tooltipDismissed = false
    if (
      previous &&
      !previous.cell &&
      previous.column !== hit.column &&
      this.isHeadingToTooltip(clientX, clientY, previous)
    )
      return
    if (
      previous &&
      !previous.cell &&
      previous.column === hit.column &&
      previous.point === hit.point &&
      previous.nearest === hit.nearest
    ) {
      previous.clientY = clientY
      if (this.tooltipEl && !this.tooltipEl.hidden) {
        this.placeTooltip(previous.clientX, clientY)
      }
      return
    }
    this.hover = { column: hit.column, clientX: hit.screenX, clientY, point: hit.point, nearest: hit.nearest }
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
    const hit = this.hitTest(event.clientX, event.clientY)
    if (!model || hit?.point === undefined) return
    const column = model.columns[hit.column]
    const item = model.lookup[hit.point]?.get(column.key)
    if (!hasValue(item)) return
    this.dsSelectEventEmitter.emit({
      source: 'point',
      series: model.entries[hit.point].name,
      name: rawNameOf(item),
      ...this.dateDetail(model, item.name),
      value: item.value,
    })
  }

  private dateDetail(model: Model, name: ChartXValue): { date?: Date } {
    return model.scaleType === 'time' && name instanceof Date ? { date: name } : {}
  }

  private timelineValueAt(clientX: number, model: Model, clamp = true): number | undefined {
    const timeline = model.timeline
    if (!timeline || !this.svgEl) return undefined
    const rect = this.svgEl.getBoundingClientRect()
    if (rect.width === 0) return undefined
    const px = (clientX - rect.left) * (model.width / rect.width) - model.plotLeft
    const raw = px / (model.plotWidth || 1)
    const fraction = clamp ? Math.min(1, Math.max(0, raw)) : raw
    return timeline.fullDomain[0] + fraction * (timeline.fullDomain[1] - timeline.fullDomain[0])
  }

  private commitBrush(selection: TimelineSelection, model: Model) {
    const { fullDomain: full, allX } = model.timeline!
    let [from, to] = selection
    if (allX.length > 0 && !allX.some(value => value >= from && value <= to)) {
      const middle = (from + to) / 2
      const nearest = allX.reduce((best, value) => (Math.abs(value - middle) < Math.abs(best - middle) ? value : best))
      from = Math.min(from, nearest)
      to = Math.max(to, nearest)
    }
    this.brush = from <= full[0] && to >= full[1] ? undefined : [from, to]
  }

  private announceRange() {
    clearTimeout(this.liveTimer)
    this.liveTimer = setTimeout(() => {
      const model = this.model
      if (!model?.timeline) return
      const [from, to] = model.timeline.selection
      this.liveMessage = fillTemplate(i18nChart[this.language].showingRange, {
        from: this.formatTimelineValue(from, model),
        to: this.formatTimelineValue(to, model),
      })
    }, LIVE_DELAY)
  }

  private formatTimelineValue(value: number, model: Model): string {
    return this.formatXName(model.scaleType === 'time' ? new Date(value) : value, model)
  }

  private moveNearerEdge(value: number, model: Model, timeline: NonNullable<Model['timeline']>) {
    const [start, end] = timeline.selection
    const handle: TimelineHandle = Math.abs(value - start) <= Math.abs(value - end) ? 'start' : 'end'
    this.commitBrush(clampSelection(timeline.selection, handle, value, timeline.fullDomain), model)
    this.announceRange()
  }

  private handleTrackPointerDown = (event: PointerEvent) => {
    const model = this.model
    const timeline = model?.timeline
    if (!model || !timeline) return
    const value = this.timelineValueAt(event.clientX, model)
    if (value !== undefined) this.moveNearerEdge(value, model, timeline)
  }

  private startDrag(mode: TimelineDrag['mode'], event: PointerEvent) {
    const model = this.model
    const timeline = model?.timeline
    const value = model ? this.timelineValueAt(event.clientX, model, false) : undefined
    if (!timeline || value === undefined) return
    ;(event.currentTarget as Element).setPointerCapture?.(event.pointerId)
    const edge = mode === 'start' ? timeline.selection[0] : mode === 'end' ? timeline.selection[1] : value
    this.drag = {
      mode,
      startValue: value,
      startSelection: timeline.selection,
      startClientX: event.clientX,
      grabOffset: edge - value,
      moved: false,
    }
  }

  private handleSelectionPointerDown = (event: PointerEvent) => this.startDrag('pan', event)

  private handleHandlePointerDown = (handle: TimelineHandle, event: PointerEvent) => this.startDrag(handle, event)

  private handleHandlePointerMove = (event: PointerEvent) => {
    const model = this.model
    const timeline = model?.timeline
    const drag = this.drag
    if (!model || !timeline || !drag) return
    if (Math.abs(event.clientX - drag.startClientX) > DRAG_THRESHOLD) drag.moved = true
    if (!drag.moved) return
    const value = this.timelineValueAt(event.clientX, model, false)
    if (value === undefined) return
    if (drag.mode === 'pan') {
      this.commitBrush(panSelection(drag.startSelection, value - drag.startValue, timeline.fullDomain), model)
    } else {
      this.commitBrush(
        clampSelection(drag.startSelection, drag.mode, value + drag.grabOffset, timeline.fullDomain),
        model,
      )
    }
  }

  private handleHandlePointerUp = (event: PointerEvent) => {
    const drag = this.drag
    if (!drag) return
    ;(event.currentTarget as Element).releasePointerCapture?.(event.pointerId)
    this.drag = undefined
    const model = this.model
    if (drag.mode === 'pan' && !drag.moved && model?.timeline) {
      this.moveNearerEdge(drag.startValue, model, model.timeline)
      return
    }
    this.announceRange()
  }

  private handleHandleKeyDown = (handle: TimelineHandle, event: KeyboardEvent) => {
    const model = this.model
    const timeline = model?.timeline
    if (!model || !timeline) return
    const { allX, fullDomain } = timeline
    const selection = this.brush ?? timeline.selection
    const current = handle === 'start' ? selection[0] : selection[1]
    const found = allX.findIndex(value => value >= current)
    const index = found === -1 ? allX.length - 1 : found
    const page = Math.max(1, Math.round(allX.length * 0.1))
    let next: number | undefined
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        next = allX.find(value => value > current) ?? allX[allX.length - 1]
        break
      case 'ArrowLeft':
      case 'ArrowDown':
        next = [...allX].reverse().find(value => value < current) ?? allX[0]
        break
      case 'PageUp':
        next = allX[Math.min(allX.length - 1, index + page)]
        break
      case 'PageDown':
        next = allX[Math.max(0, index - page)]
        break
      case 'Home':
        next = handle === 'start' ? fullDomain[0] : selection[0]
        break
      case 'End':
        next = handle === 'start' ? selection[1] : fullDomain[1]
        break
      default:
        return
    }
    event.preventDefault()
    if (next === undefined) return
    this.commitBrush(clampSelection(selection, handle, next, fullDomain), model)
    this.announceRange()
  }

  private resetBrush = () => {
    this.brush = undefined
    this.focusStartHandle = true
    this.announceRange()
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

  private handleFontsLoaded = () => {
    this.metrics = { ...this.metrics, measurerKey: '' }
    this.refreshProbes()
  }

  private handleCellFocus(row: GridRow, cellIndex: number, event: FocusEvent) {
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
      radius: this.ringRadius(model.entries[row.rowIndex]) * (rect.width / (2 * POINT_RADIUS)),
    }
  }

  private handleCellBlur(row: GridRow, event: FocusEvent) {
    const next = event.relatedTarget as Element | null
    const staysInRow =
      next?.getAttribute?.('role') === 'gridcell' && next.getAttribute('data-row') === String(row.rowIndex)
    this.ringVisible = false
    if (staysInRow) {
      this.clearHover()
      return
    }
    this.activeEntryCtl.releaseKeyboard()
    this.clearHover()
  }

  private handleGridKeyDown = (event: KeyboardEvent) => {
    const model = this.model
    const position = readGridCell(event)
    const row = position && model?.rows[position.row]
    const cell = position && row?.cells[position.cell]
    if (!model || !position || !row || !cell) return
    const filled = model.rows.filter(entry => entry.cells.length > 0)
    handleGridKey(event, this.el.shadowRoot, {
      select: () =>
        this.dsSelectEventEmitter.emit({
          source: 'point',
          series: row.series,
          name: rawNameOf(cell.item),
          ...this.dateDetail(model, cell.item.name),
          value: cell.item.value as number,
        }),
      next: key => {
        const next = getNextCell(
          key,
          { row: filled.indexOf(row), cell: position.cell },
          {
            rowLengths: filled.map(entry => entry.cells.length),
            ctrlKey: event.ctrlKey,
            nearestCell: (from, index, to) => this.getNearestCell(model, filled[from].cells[index], filled[to]),
          },
        )
        return next && `[data-row="${filled[next.row].rowIndex}"][data-cell="${next.cell}"]`
      },
      onMove: () => (this.tooltipDismissed = false),
    })
  }

  /** The cell of `row` whose x position is nearest to the x position of `cell`. */
  private getNearestCell(model: Model, cell: GridCell, row: GridRow): number {
    const x = model.columns[cell.columnIndex].x
    let best = 0
    row.cells.forEach((candidate, index) => {
      if (
        Math.abs(model.columns[candidate.columnIndex].x - x) <
        Math.abs(model.columns[row.cells[best].columnIndex].x - x)
      )
        best = index
    })
    return best
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private getSize(): [number, number] {
    return resolveChartSize(this.parsedView, this.measured, DEFAULT_VIEW)
  }

  private measure() {
    this.refreshProbes()
    const size = nextPlotSize(this.plotEl, this.parsedView, this.measured, DEFAULT_VIEW)
    if (size) this.measured = size
  }

  /** Reads the CSS metrics the model needs. Probing forces a layout, so it runs on load, resize and font load, never per render. */
  private refreshProbes() {
    const read = readChartMetrics(this.el, NAME, this.metrics)
    this.metrics = read.metrics
    const lineChanged = this.readLineProbes()
    this.colors.clear()
    if (this.model) this.warmColors(this.model)
    if (read.changed || lineChanged) this.metricsVersion++
  }

  /** Reads the timeline height, the marker size and the swatch size. Returns true when one of them changed. */
  private readLineProbes(): boolean {
    let changed = false
    const timelineHeight = resolvePx(this.el, '--_line-chart-timeline-height', TIMELINE_HEIGHT_FALLBACK)
    if (timelineHeight !== this.timelineHeight) {
      this.timelineHeight = timelineHeight
      changed = true
    }
    this.markerSize = resolvePx(this.el, '--_line-chart-marker-size', MARKER_SIZE_FALLBACK)
    const { swatchWidth: width, swatchHeight: height } = this.metrics
    if (width !== this.swatch.width || height !== this.swatch.height || this.markerSize !== this.swatch.marker) {
      this.swatch = { width, height, marker: this.markerSize }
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

  private fitLabel = (text: string | undefined, available: number): string | undefined => {
    const { measureText, axisLabelFontSize, tickFontSize } = this.metrics
    return fitAxisLabel(text, available, measureText, axisLabelFontSize / tickFontSize)
  }

  private placeTooltip(clientX: number, clientY: number, radius?: number) {
    if (!this.tooltipEl) return
    void positionTooltip(this.tooltipEl, clientX, clientY, this.metrics.tooltipOffset, radius)
  }

  private markerColor(model: Model, entry: ChartLegendEntry, value: number): string {
    const valueColor = model.valueColor
    return valueColor && !valueColor.isSolid(entry.name) ? valueColor.colorAt(value) : entry.color
  }

  private ringRadius(entry: ChartLegendEntry | undefined): number {
    const extent = entry ? getMarkerExtent(entry.marker, this.markerSize) : this.markerSize
    return Math.max(RING_MIN_RADIUS, extent + RING_CLEARANCE)
  }

  private logMessage = (message: string) => this.log(message)

  /** Returns the last model while every input is unchanged, so hover and focus renders skip the layout work. */
  private getModel(): Model {
    const [width, height] = this.getSize()
    const input: LineChartModelInput = {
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
      ...pickTextMetrics(this.metrics),
      palette: PALETTE,
      resolvedSchemeColors: this.metrics.palette,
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
    this.model = buildLineChartModel(input)
    this.warmColors(this.model)
    return this.model
  }

  private getLegendTitle(): string {
    return this.legendTitle ?? i18nChart[this.language].legend
  }

  private formatXName(name: ChartXValue, model: Model): string {
    if (model.scaleType === 'time') {
      return formatTooltipDate(name instanceof Date ? name : new Date(name), this.locale, model.timeClock)
    }
    if (model.scaleType === 'linear') return formatTooltipXValue(Number(name), this.locale)
    return String(name)
  }

  private getPointContext(
    entry: ChartLegendEntry,
    item: ChartDataItem,
    formattedName: string,
    model: Model,
  ): ChartPointTooltipContext {
    return {
      series: entry.name,
      name: rawNameOf(item),
      ...this.dateDetail(model, item.name),
      value: item.value as number,
      min: item.min,
      max: item.max,
      formattedName,
      formattedValue: this.formatValue(item.value as number),
      color: this.colors.resolve(entry.color),
    }
  }

  private getChartName(): ChartName {
    const fallback = i18nChart[this.language].lineChartFallbackName
    return resolveChartName(this.el, this.inherited, this.heading, fallback)
  }

  private refreshCellNames(model: Model) {
    const inputs = [
      this.parsedResults,
      this.language,
      this.region,
      this.xScaleType,
      this.tooltipFormatting,
      model.timeClock,
    ]
    if (
      inputs.length === this.cellNameInputs.length &&
      inputs.every((input, index) => input === this.cellNameInputs[index])
    )
      return
    this.cellNameInputs = inputs
    this.cellNames.clear()
  }

  private getCellName(model: Model, row: GridRow, cell: GridCell): string {
    const cacheKey = `${row.rowIndex}\u0000${cell.key}`
    let name = this.cellNames.get(cacheKey)
    if (name === undefined) {
      name = this.buildCellName(model, row, cell)
      this.cellNames.set(cacheKey, name)
    }
    return name
  }

  private buildCellName(model: Model, row: GridRow, cell: GridCell): string {
    const entry = model.entries[row.rowIndex]
    const column = model.columns[cell.columnIndex]
    const formattedName = this.formatXName(column.name, model)
    const context = this.getPointContext(entry, cell.item, formattedName, model)
    const custom = this.tooltipFormatting
      ? this.tryFormat('tooltipFormatting', this.tooltipFormatting, context)
      : undefined
    if (custom !== undefined) return custom.replace(/\s*\n\s*/g, ', ')
    const range = hasRange(cell.item) ? `, ${this.formatRange(cell.item.min as number, cell.item.max as number)}` : ''
    return `${row.series}, ${formattedName}, ${this.formatValue(cell.item.value as number)}${range}`
  }

  /** The exact value text of the cell names, the data table and the tooltip. */
  private formatValue(value: number): string {
    return formatTooltipValue(value, this.locale)
  }

  private formatRange(min: number, max: number): string {
    return fillTemplate(i18nChart[this.language].range, { min: this.formatValue(min), max: this.formatValue(max) })
  }

  private getSummary(model: Model): string {
    const strings = i18nChart[this.language]
    if (model.columns.length === 0) return strings.noData
    const first = this.formatXName(model.columns[0].name, model)
    const last = this.formatXName(model.columns[model.columns.length - 1].name, model)
    const parts = [
      fillTemplate(getSummaryTemplate(this.language, model.results.length), {
        count: model.results.length,
        xAxis: getAxisName(strings.xAxis, this.xAxisLabel),
        yAxis: getAxisName(strings.yAxis, this.yAxisLabel),
        xMin: first,
        xMax: last,
        yMin: formatTooltipValue(model.yDomain[0], this.locale),
        yMax: formatTooltipValue(model.yDomain[1], this.locale),
      }),
      ...this.getReferenceTexts(),
      strings.dataTableAvailable,
    ]
    return parts.join(' ')
  }

  private getReferenceTexts(): string[] {
    return this.parsedReferenceLines.map(ref =>
      fillTemplate(i18nChart[this.language].referenceLine, {
        name: ref.name,
        value: formatTooltipValue(ref.value, this.locale),
      }),
    )
  }

  private getRoving(model: Model): Roving | undefined {
    const filled = model.rows.filter(row => row.cells.length > 0)
    if (filled.length === 0) return undefined
    const last = this.focusCell
    const row = last ? filled.find(entry => entry.rowIndex === last.rowIndex) : undefined
    if (!last || !row) return { row: filled[0].rowIndex, cell: 0 }
    const exact = row.cells.findIndex(cell => cell.key === last.key)
    if (exact >= 0) return { row: row.rowIndex, cell: exact }
    if (model.scaleType === 'ordinal') return { row: row.rowIndex, cell: Math.min(last.index, row.cells.length - 1) }
    let best = 0
    row.cells.forEach((cell, index) => {
      if (Math.abs(Number(cell.key) - Number(last.key)) < Math.abs(Number(row.cells[best].key) - Number(last.key)))
        best = index
    })
    return { row: row.rowIndex, cell: best }
  }

  private getTooltipContent(model: Model): ChartTooltipContent | undefined {
    if (!this.hover || this.tooltipDisabled || this.tooltipDismissed) return undefined
    const column = model.columns[this.hover.column]
    if (!column) return undefined
    const formattedName = this.formatXName(column.name, model)
    const items = model.entries.flatMap((entry, index) => {
      const item = model.lookup[index]?.get(column.key)
      if (!hasValue(item)) return []
      const context = this.getPointContext(entry, item, formattedName, model)
      return [{ entry, index, context }]
    })
    const toRow = ({ entry, context }: (typeof items)[number]) => {
      const range =
        context.min !== undefined && context.max !== undefined ? ` (${this.formatRange(context.min, context.max)})` : ''
      return {
        series: entry.name,
        color: entry.color,
        marker: entry.marker,
        markerFilled: entry.markerFilled,
        dashArray: entry.dashArray,
        text: `${entry.name}: ${context.formattedValue}${range}`,
      }
    }

    const point = this.hover.point
    const pointItem = point === undefined ? undefined : items.find(({ index }) => index === point)
    if (pointItem) {
      return {
        title: formattedName,
        rows: [toRow(pointItem)],
        custom: this.tooltipFormatting
          ? this.tryFormat('tooltipFormatting', this.tooltipFormatting, pointItem.context)
          : undefined,
      }
    }
    return {
      title: formattedName,
      rows: items.map(toRow),
      custom: this.seriesTooltipFormatting
        ? this.tryFormat('seriesTooltipFormatting', this.seriesTooltipFormatting, {
            name: column.rawName,
            ...this.dateDetail(model, column.name),
            formattedName,
            items: items.map(({ context }) => context),
          })
        : undefined,
    }
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  private renderMarkers(model: Model) {
    if (this.markers !== 'always') return null
    let spacing = Infinity
    for (let index = 1; index < model.columns.length; index++) {
      spacing = Math.min(spacing, model.columns[index].x - model.columns[index - 1].x)
    }
    const step = Math.max(1, Math.ceil(MARKER_SPACING / spacing))
    const visibleKeys = new Set(model.columns.map(column => column.key))
    return model.results.map((result, seriesIndex) => {
      const entry = model.entries[seriesIndex]
      return result.series
        .filter(item => visibleKeys.has(xKey(item.name)))
        .filter((item, index) => index % step === 0 && hasValue(item))
        .map(item => (
          <path
            class={{ 'ds-line-chart__marker': true, 'is-filled': entry.markerFilled }}
            data-series={result.name}
            d={getMarkerPath(entry.marker, this.markerSize)}
            transform={`translate(${model.xPosition(item.name)},${model.yScale(item.value as number)})`}
            style={this.getMarkerStyle(model, entry, item.value as number)}
          />
        ))
    })
  }

  private getMarkerStyle(model: Model, entry: ChartLegendEntry, value: number) {
    return { '--_c': this.markerColor(model, entry, value) }
  }

  private renderHover(model: Model) {
    if (!this.hover || this.tooltipDisabled) return null
    const column = model.columns[this.hover.column]
    if (!column) return null
    return (
      <g key="hover" class="ds-line-chart__hover" aria-hidden="true">
        <line class="ds-line-chart__crosshair" x1={column.x} x2={column.x} y1={0} y2={model.plotHeight} />
        {this.markers !== 'none' &&
          model.results.map((result, index) => {
            const item = model.lookup[index]?.get(column.key)
            if (!hasValue(item)) return null
            const entry = model.entries[index]
            return (
              <path
                class={{ 'ds-line-chart__hover-marker': true, 'is-filled': entry.markerFilled }}
                data-series={result.name}
                d={getMarkerPath(entry.marker, this.markerSize)}
                transform={`translate(${column.x},${model.yScale(item.value)})`}
                style={this.getMarkerStyle(model, entry, item.value)}
              />
            )
          })}
      </g>
    )
  }

  private renderGrid(model: Model, roving: Roving | undefined) {
    if (!roving) return null
    this.refreshCellNames(model)
    const strings = i18nChart[this.language]
    const name = this.getChartName().name
    return (
      <ChartCellGrid
        label={fillTemplate(strings.dataPoints, { name })}
        hintId={`${this.baseId}-hint`}
        rowCount={model.results.length}
        colCount={model.colIndex.size + 1}
        onKeyDown={this.handleGridKeyDown}
      >
        {model.rows.map(row => (
          <g key={`row-${row.rowIndex}`} role="row" aria-rowindex={row.rowIndex + 1} data-series={row.series}>
            <text role="rowheader" class="ds-line-chart__rowheader" aria-colindex={1}>
              {row.series}
            </text>
            {row.cells.map((cell, cellIndex) => (
              <circle
                role="gridcell"
                class="ds-line-chart__cell"
                data-row={row.rowIndex}
                data-cell={cellIndex}
                aria-colindex={(model.colIndex.get(cell.key) ?? 0) + 1}
                aria-label={this.getCellName(model, row, cell)}
                tabindex={roving.row === row.rowIndex && roving.cell === cellIndex ? 0 : -1}
                cx={model.columns[cell.columnIndex].x}
                cy={model.yScale(cell.item.value as number)}
                r={POINT_RADIUS}
                onFocus={event => this.handleCellFocus(row, cellIndex, event)}
                onBlur={event => this.handleCellBlur(row, event)}
              />
            ))}
          </g>
        ))}
      </ChartCellGrid>
    )
  }

  private renderFocusRing(model: Model) {
    const cell = this.focusCell
    if (!this.ringVisible || !cell) return null
    const row = model.rows[cell.rowIndex]
    const target = row?.cells.find(entry => entry.key === cell.key)
    if (!row || !target) return null
    const cx = model.columns[target.columnIndex].x
    const cy = model.yScale(target.item.value as number)
    const r = this.ringRadius(model.entries[row.rowIndex])
    return (
      <g key="ring" aria-hidden="true">
        <circle class="ds-line-chart__focus-ring-halo" cx={cx} cy={cy} r={r} />
        <circle class="ds-line-chart__focus-ring" cx={cx} cy={cy} r={r} />
      </g>
    )
  }

  private getTableContent(model: Model, chartName: string): ChartDataTableContent {
    const strings = i18nChart[this.language]
    const columns = model.columns
    const first = columns.length ? this.formatXName(columns[0].name, model) : ''
    const last = columns.length ? this.formatXName(columns[columns.length - 1].name, model) : ''
    const xLabel = this.xAxisLabel?.trim()
    const xRange = columns.length > 1 ? `${first} – ${last}` : ''
    const cellText = (item: ChartDataItem | undefined): string => {
      if (!hasValue(item)) return strings.noValue
      const value = this.formatValue(item.value)
      if (!hasRange(item)) return value
      return `${value} (${this.formatRange(item.min as number, item.max as number)})`
    }
    return {
      caption: [chartName, [xLabel, xRange].filter(Boolean).join(' '), this.yAxisLabel?.trim()]
        .filter(Boolean)
        .join(', '),
      cornerHeader: xLabel || strings.xAxis,
      columnHeaders: model.results.map(result => result.name),
      rows: () =>
        columns.map(column => ({
          header: this.formatXName(column.name, model),
          cells: model.results.map((_, index) => cellText(model.lookup[index]?.get(column.key))),
        })),
      notes: this.getReferenceTexts(),
    }
  }

  private renderTimeline(model: Model, timeline: NonNullable<Model['timeline']>) {
    const strings = i18nChart[this.language]
    const [start, end] = timeline.selection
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
            start: this.formatTimelineValue(start, model),
            end: this.formatTimelineValue(end, model),
          }}
          hitSize={TIMELINE_HIT_SIZE}
          onTrackPointerDown={this.handleTrackPointerDown}
          onSelectionPointerDown={this.handleSelectionPointerDown}
          onHandlePointerDown={this.handleHandlePointerDown}
          onHandlePointerMove={this.handleHandlePointerMove}
          onHandlePointerUp={this.handleHandlePointerUp}
          onHandleKeyDown={this.handleHandleKeyDown}
        />
      </g>
    )
  }

  render() {
    const model = this.getModel()
    const showLegend = this.legend && model.entries.length > 0
    const tooltipContent = this.getTooltipContent(model)
    const roving = this.getRoving(model)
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
          summary={this.getSummary(model)}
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
                onActivate={name => this.activeEntryCtl.activate({ name })}
                onDeactivate={name => this.activeEntryCtl.releaseLegend(name)}
                onSelect={series => this.dsSelectEventEmitter.emit({ source: 'legend', series })}
              />
            )
          }
          table={roving ? this.getTableContent(model, chart.name) : undefined}
          tableController={this.table}
          tableToggleLabel={i18nChart[this.language].dataTable}
          tooltip={
            <ChartTooltip
              block={BLOCK}
              id={this.tooltipId}
              hidden={!tooltipContent}
              content={tooltipContent}
              swatch={this.swatch}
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
                  class="ds-line-chart__value-gradient"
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
              {model.results.map(
                (result, index) =>
                  isActive(this.active, result.name) && (
                    <linearGradient
                      key={`highlight-${index}`}
                      id={`${this.tooltipId}-highlight-${index}`}
                      x1={0}
                      x2={0}
                      y1={0}
                      y2={1}
                    >
                      <stop offset={0} style={{ stopColor: model.entries[index].color, stopOpacity: '1' }} />
                      <stop offset={1} style={{ stopColor: model.entries[index].color, stopOpacity: '0' }} />
                    </linearGradient>
                  ),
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
                fitLabel={this.fitLabel}
                xAxisLabel={this.xAxisLabel}
                yAxisLabel={this.yAxisLabel}
                tickGap={TICK_GAP}
              />
              <g
                key="series"
                class="ds-line-chart__series-group"
                aria-hidden="true"
                clip-path={`url(#${this.tooltipId}-clip)`}
              >
                {model.results.map((result, index) => (
                  <g
                    key={`series-${index}`}
                    data-series={result.name}
                    class={{
                      'ds-line-chart__series': true,
                      'is-active': isActive(this.active, result.name),
                      'is-inactive': isInactive(this.active, result.name),
                    }}
                  >
                    {isActive(this.active, result.name) && (
                      <path
                        key="highlight"
                        class="ds-line-chart__highlight"
                        d={model.paths[index].highlight}
                        fill={`url(#${this.tooltipId}-highlight-${index})`}
                      />
                    )}
                    {model.paths[index].range !== undefined && (
                      <path
                        key="range"
                        data-series={result.name}
                        class="ds-line-chart__range"
                        d={model.paths[index].range}
                        style={{
                          '--_c': model.entries[index].color,
                          ...(this.rangeFillOpacity !== undefined && {
                            fillOpacity: String(this.rangeFillOpacity),
                          }),
                        }}
                      />
                    )}
                    <path
                      key="line"
                      data-series={result.name}
                      class="ds-line-chart__line"
                      d={model.paths[index].line}
                      stroke-dasharray={model.entries[index].dashArray}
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
              {this.parsedReferenceLines.map((ref, index) => (
                <g key={`ref-${index}`} class="ds-line-chart__ref" aria-hidden="true">
                  <line
                    class="ds-line-chart__ref-line"
                    x1={0}
                    x2={model.plotWidth}
                    y1={model.yScale(ref.value)}
                    y2={model.yScale(ref.value)}
                  />
                  {this.showRefLabels && (
                    <text
                      class="ds-line-chart__ref-label"
                      x={model.plotWidth}
                      y={model.yScale(ref.value) - 4}
                      text-anchor="end"
                    >
                      {ref.name}
                    </text>
                  )}
                </g>
              ))}
              <g key="markers" aria-hidden="true">
                {this.renderMarkers(model)}
              </g>
              {this.renderHover(model)}
              <rect
                key="hit"
                class="ds-line-chart__hit-area"
                aria-hidden="true"
                x={-POINT_RADIUS}
                y={-POINT_RADIUS}
                width={model.plotWidth + 2 * POINT_RADIUS}
                height={model.plotHeight + 2 * POINT_RADIUS}
                onPointerMove={this.handlePointerMove}
                onPointerDown={this.handlePointerMove}
                onClick={this.handleClick}
                onPointerLeave={this.tooltip.scheduleHide}
              />
              {this.renderGrid(model, roving)}
              {this.renderFocusRing(model)}
              {model.timeline && this.renderTimeline(model, model.timeline)}
            </g>
          </ChartPlot>
          {model.timeline && this.brush && (
            <button type="button" class="ds-line-chart__reset" onClick={this.resetBrush}>
              {i18nChart[this.language].resetRange}
            </button>
          )}
          <div class="ds-line-chart__sr-only" role="status" aria-live="polite">
            {this.liveMessage}
          </div>
        </ChartFrame>
      </Host>
    )
  }
}
