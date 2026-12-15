import {
  Build,
  Component,
  Element,
  Event,
  EventEmitter,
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
import {
  isActiveEntryList,
  isColorScheme,
  isCustomColorList,
  isNumberList,
  isReferenceLineList,
  isSeriesList,
  isViewTuple,
  isXTickList,
  parseJsonProp,
} from '../common/chart.props'
import { CHART_DEFAULT_COLORS } from '../common/chart.colors'
import { formatTooltipDate, formatTooltipValue, formatTooltipXValue, trimLabel } from '../common/chart.format'
import type { TextMeasurer } from '../common/chart.ticks'
import { createTextMeasurer } from '../common/chart.measure'
import { XAxis, YAxis } from '../common/chart-axis'
import type { ChartSwatchSize } from '../common/chart-swatch'
import { getMarkerExtent, getMarkerPath } from '../common/chart.markers'
import { resolveColor, resolvePx } from '../common/chart.css'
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
  DEFAULT_VIEW,
  hasRange,
  hasValue,
  rawNameOf,
  sameModelInput,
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
const SWATCH_WIDTH_FALLBACK = 24
const SWATCH_HEIGHT_FALLBACK = 16
const TIMELINE_HEIGHT_FALLBACK = 48
const TICK_FONT_FALLBACK = 12
const AXIS_LABEL_FONT_FALLBACK = 16
const TOOLTIP_OFFSET_FALLBACK = 8
const TOOLTIP_HIDE_DELAY = 100
const PAGE_STEP = 10
const LIVE_DELAY = 500
const POINT_BUDGET = 5000
const PALETTE = Array.from({ length: CHART_DEFAULT_COLORS.length }, (_, i) => `var(--_line-chart-color-${i + 1})`)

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
  private hideTimer?: ReturnType<typeof setTimeout>
  private model?: Model
  private inherited: Record<string, string> = {}
  private restoreFocus = false
  private nameWarned = false
  private moveFrame?: number
  private scrollFrame?: number
  private pendingMove?: { clientX: number; clientY: number }
  private remeasure = false
  private modelInput?: LineChartModelInput
  private pointerActive?: string
  private keyboardSeries?: string
  private parsedActiveEntries: ChartActiveEntry[] = []
  private tooltipOffset = TOOLTIP_OFFSET_FALLBACK
  private resolvedPalette: readonly string[] = CHART_DEFAULT_COLORS
  private colorCache = new Map<string, string>()
  private cellNames = new Map<string, string>()
  private cellNameInputs: unknown[] = []
  private warnedFormatters = new Set<string>()
  private tableWrapEl?: HTMLDivElement
  private markerSize = MARKER_SIZE_FALLBACK
  private swatch: ChartSwatchSize = {
    width: SWATCH_WIDTH_FALLBACK,
    height: SWATCH_HEIGHT_FALLBACK,
    marker: MARKER_SIZE_FALLBACK,
  }
  private tickFontSize = TICK_FONT_FALLBACK
  private axisLabelFontSize = AXIS_LABEL_FONT_FALLBACK
  private measureText: TextMeasurer = text => text.length * TICK_FONT_FALLBACK * 0.6
  private measurerKey = ''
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
  @State() parsedCustomColors?: ChartCustomColor[] | ((name: string) => string)
  @State() hover?: Hover
  @State() measured?: [number, number]
  @State() brush?: TimelineSelection
  @State() liveMessage = ''
  @State() focusCell?: FocusCell
  @State() ringVisible = false
  @State() tooltipDismissed = false
  @State() tableOpen = false
  @State() tableScrolls = false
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
    this.restoreFocus = !!this.el.shadowRoot?.activeElement?.matches?.('[role="gridcell"]')
    this.brush = undefined
    this.clearHover()
    this.parsedResults = parseJsonProp<ChartSeries[]>(this.data, 'data', [], this.logMessage, isSeriesList)
    const names = this.parsedResults.map(result => result.name)
    const duplicates = [...new Set(names.filter((name, index) => names.indexOf(name) !== index))]
    if (duplicates.length > 0) {
      this.log(
        `"data" has more than one series named ${duplicates.map(name => `"${name}"`).join(', ')}. They share color, highlight and events.`,
      )
    }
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
    this.parsedView = parseJsonProp<[number, number] | undefined>(
      this.view,
      'view',
      undefined,
      this.logMessage,
      isViewTuple,
    )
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
    this.tableOpen = this.showDataTable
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
    this.parsedScheme = parseJsonProp<ChartColorScheme | undefined>(
      this.scheme,
      'scheme',
      undefined,
      this.logMessage,
      isColorScheme,
    )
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
    this.parsedCustomColors = parseJsonProp<ChartCustomColor[] | ((name: string) => string) | undefined>(
      this.customColors,
      'customColors',
      undefined,
      this.logMessage,
      value => typeof value === 'function' || isCustomColorList(value),
    )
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
    this.parsedActiveEntries = parseJsonProp<ChartActiveEntry[]>(
      this.activeEntries,
      'activeEntries',
      [],
      this.logMessage,
      isActiveEntryList,
    )
    this.active = this.parsedActiveEntries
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
    if (!Build.isBrowser || !document.fonts) return
    document.fonts.addEventListener('loadingdone', this.handleFontsLoaded)
    void document.fonts.ready.then(this.handleFontsLoaded)
  }

  componentDidLoad() {
    this.measure()
    if (this.getChartName().fallback && !this.nameWarned) {
      this.nameWarned = true
      console.warn('[ds-line-chart] The chart has no accessible name. Set `aria-label` or `aria-labelledby`.')
    }
  }

  @ListenToResize()
  listenToResize() {
    this.measure()
  }

  componentDidRender() {
    if (this.restoreFocus) {
      this.restoreFocus = false
      this.el.shadowRoot?.querySelector<SVGElement>('[role="gridcell"][tabindex="0"]')?.focus()
    }
    if (this.tableOpen && this.tableWrapEl) {
      const scrolls = this.tableWrapEl.scrollWidth > this.tableWrapEl.clientWidth
      if (scrolls !== this.tableScrolls) this.tableScrolls = scrolls
    }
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
    if (this.moveFrame !== undefined) cancelAnimationFrame(this.moveFrame)
    if (this.scrollFrame !== undefined) cancelAnimationFrame(this.scrollFrame)
    this.moveFrame = undefined
    this.scrollFrame = undefined
    clearTimeout(this.hideTimer)
    clearTimeout(this.liveTimer)
    if (Build.isBrowser && document.fonts) document.fonts.removeEventListener('loadingdone', this.handleFontsLoaded)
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
    const cell = hover?.cell
    if (!hover || !cell?.isConnected || !this.tooltipEl || this.tooltipEl.hidden) return
    if (this.scrollFrame !== undefined) cancelAnimationFrame(this.scrollFrame)
    this.scrollFrame = requestAnimationFrame(() => {
      this.scrollFrame = undefined
      if (!this.tooltipEl || this.hover !== hover || !cell.isConnected) return
      const rect = cell.getBoundingClientRect()
      hover.clientX = rect.left + rect.width / 2
      hover.clientY = rect.top + rect.height / 2
      this.placeTooltip(hover.clientX, hover.clientY, hover.radius)
    })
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
    clearTimeout(this.hideTimer)
    this.pendingMove = { clientX: event.clientX, clientY: event.clientY }
    if (this.moveFrame !== undefined) return
    this.moveFrame = requestAnimationFrame(() => {
      this.moveFrame = undefined
      const move = this.pendingMove
      this.pendingMove = undefined
      if (move) this.applyPointer(move.clientX, move.clientY)
    })
  }

  private handleClick = (event: PointerEvent) => {
    if (this.model) {
      clearTimeout(this.hideTimer)
      this.pendingMove = undefined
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

  private scheduleHide = (event?: PointerEvent) => {
    if (event?.pointerType === 'touch') return
    clearTimeout(this.hideTimer)
    this.hideTimer = setTimeout(() => this.clearHover(), TOOLTIP_HIDE_DELAY)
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
    if (name === this.pointerActive) return
    const previous = this.pointerActive
    this.pointerActive = name
    if (previous !== undefined && !this.isHeldElsewhere(previous)) this.deactivateEntry({ name: previous })
    if (name !== undefined) this.activateEntry({ name })
  }

  private isHeldElsewhere(name: string): boolean {
    return this.keyboardSeries === name || this.parsedActiveEntries.some(entry => entry.name === name)
  }

  private handleFontsLoaded = () => {
    this.measurerKey = ''
    this.refreshProbes()
  }

  private cancelHide = () => clearTimeout(this.hideTimer)

  private handleCellFocus(row: GridRow, cellIndex: number, event: FocusEvent) {
    const model = this.model
    const cell = row.cells[cellIndex]
    if (!model || !cell) return
    // Moves the tab stop now, not on the next render, so a Tab right after an arrow key leaves from the focused cell.
    this.el.shadowRoot
      ?.querySelectorAll('[role="gridcell"]')
      .forEach(element => element.setAttribute('tabindex', element === event.target ? '0' : '-1'))
    this.focusCell = { rowIndex: row.rowIndex, key: cell.key, index: cellIndex }
    this.keyboardSeries = row.series
    this.tooltipDismissed = false
    const target = event.target as SVGElement
    try {
      this.ringVisible = target.matches(':focus-visible')
    } catch {
      this.ringVisible = true
    }
    this.activateEntry({ name: row.series })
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
    this.keyboardSeries = undefined
    if (this.pointerActive !== row.series && !this.parsedActiveEntries.some(entry => entry.name === row.series)) {
      this.deactivateEntry({ name: row.series })
    }
    this.clearHover()
  }

  private handleGridKeyDown = (event: KeyboardEvent) => {
    const model = this.model
    const target = event.target as Element
    if (!model || target.getAttribute('role') !== 'gridcell') return
    const rowIndex = Number(target.getAttribute('data-row'))
    const cellIndex = Number(target.getAttribute('data-cell'))
    const row = model.rows[rowIndex]
    const cell = row?.cells[cellIndex]
    if (!row || !cell) return
    const filled = model.rows.filter(entry => entry.cells.length > 0)
    const lastCell = row.cells.length - 1
    let next: Roving | undefined

    const verticalTarget = (direction: 1 | -1): Roving | undefined => {
      const position = filled.findIndex(entry => entry.rowIndex === rowIndex)
      const neighbor = filled[position + direction]
      if (!neighbor) return undefined
      const x = model.columns[cell.columnIndex].x
      let best = 0
      neighbor.cells.forEach((candidate, index) => {
        if (
          Math.abs(model.columns[candidate.columnIndex].x - x) <
          Math.abs(model.columns[neighbor.cells[best].columnIndex].x - x)
        )
          best = index
      })
      return { row: neighbor.rowIndex, cell: best }
    }

    switch (event.key) {
      case 'ArrowRight':
        next = { row: rowIndex, cell: Math.min(cellIndex + 1, lastCell) }
        break
      case 'ArrowLeft':
        next = { row: rowIndex, cell: Math.max(cellIndex - 1, 0) }
        break
      case 'ArrowDown':
        next = verticalTarget(1) ?? { row: rowIndex, cell: cellIndex }
        break
      case 'ArrowUp':
        next = verticalTarget(-1) ?? { row: rowIndex, cell: cellIndex }
        break
      case 'PageDown':
        next = { row: rowIndex, cell: Math.min(cellIndex + PAGE_STEP, lastCell) }
        break
      case 'PageUp':
        next = { row: rowIndex, cell: Math.max(cellIndex - PAGE_STEP, 0) }
        break
      case 'Home':
        next = event.ctrlKey ? { row: filled[0].rowIndex, cell: 0 } : { row: rowIndex, cell: 0 }
        break
      case 'End': {
        const lastRow = filled[filled.length - 1]
        next = event.ctrlKey
          ? { row: lastRow.rowIndex, cell: lastRow.cells.length - 1 }
          : { row: rowIndex, cell: lastCell }
        break
      }
      case 'Enter':
      case ' ':
        event.preventDefault()
        this.dsSelectEventEmitter.emit({
          source: 'point',
          series: row.series,
          name: rawNameOf(cell.item),
          ...this.dateDetail(model, cell.item.name),
          value: cell.item.value as number,
        })
        return
      default:
        return
    }
    event.preventDefault()
    this.tooltipDismissed = false
    this.focusGridCell(next.row, next.cell)
  }

  private toggleTable = () => {
    this.tableOpen = !this.tableOpen
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private getSize(): [number, number] {
    if (this.parsedView) return [this.measured?.[0] ?? this.parsedView[0], this.parsedView[1]]
    return this.measured ?? DEFAULT_VIEW
  }

  private measure() {
    this.refreshProbes()
    if (!this.plotEl) return
    const rect = this.plotEl.getBoundingClientRect()
    const width = Math.round(rect.width)
    const height = this.parsedView?.[1] ?? (Math.round(rect.height) || DEFAULT_VIEW[1])
    if (width <= 0) return
    if (this.measured?.[0] === width && this.measured?.[1] === height) return
    this.measured = [width, height]
  }

  /** Reads the CSS metrics the model needs. Probing forces a layout, so it runs on load, resize and font load, never per render. */
  private refreshProbes() {
    let changed = this.refreshMeasurer()
    const timelineHeight = resolvePx(this.el, '--_line-chart-timeline-height', TIMELINE_HEIGHT_FALLBACK)
    if (timelineHeight !== this.timelineHeight) {
      this.timelineHeight = timelineHeight
      changed = true
    }
    this.markerSize = resolvePx(this.el, '--_line-chart-marker-size', MARKER_SIZE_FALLBACK)
    const width = resolvePx(this.el, '--_line-chart-swatch-width', SWATCH_WIDTH_FALLBACK)
    const height = resolvePx(this.el, '--_line-chart-swatch-height', SWATCH_HEIGHT_FALLBACK)
    if (width !== this.swatch.width || height !== this.swatch.height || this.markerSize !== this.swatch.marker) {
      this.swatch = { width, height, marker: this.markerSize }
      changed = true
    }
    this.tooltipOffset = resolvePx(this.el, '--_line-chart-tooltip-offset', TOOLTIP_OFFSET_FALLBACK)
    this.colorCache.clear()
    const palette = PALETTE.map((color, index) => {
      const resolved = resolveColor(this.el, color)
      return resolved.startsWith('var(') ? CHART_DEFAULT_COLORS[index] : resolved
    })
    if (palette.some((color, index) => color !== this.resolvedPalette[index])) {
      this.resolvedPalette = palette
      changed = true
    }
    if (this.model) this.warmColors(this.model)
    if (changed) this.metricsVersion++
  }

  private refreshMeasurer(): boolean {
    const fontSize = resolvePx(this.el, '--_line-chart-tick-font-size', TICK_FONT_FALLBACK)
    const labelFontSize = resolvePx(this.el, '--_line-chart-axis-label-font-size', AXIS_LABEL_FONT_FALLBACK)
    const family = Build.isBrowser ? getComputedStyle(this.el).fontFamily || 'sans-serif' : 'sans-serif'
    const key = `${fontSize}|${labelFontSize}|${family}`
    if (key === this.measurerKey) return false
    this.measurerKey = key
    this.tickFontSize = fontSize
    this.axisLabelFontSize = labelFontSize
    this.measureText = createTextMeasurer(fontSize, family)
    return true
  }

  private warmColors(model: Model) {
    model.entries.forEach(entry => this.colorOf(entry.color))
  }

  private get locale(): string {
    return `${this.language}-${this.region}`
  }

  private fitLabel(text: string | undefined, available: number): string | undefined {
    if (!text) return text
    const width = (this.measureText(text) * this.axisLabelFontSize) / this.tickFontSize
    const fit = available * 0.9
    if (width <= fit || fit <= 0) return text
    return trimLabel(text, Math.max(2, Math.floor((text.length * fit) / width)))
  }

  private placeTooltip(clientX: number, clientY: number, radius?: number) {
    if (!this.tooltipEl) return
    void positionTooltip(this.tooltipEl, clientX, clientY, this.tooltipOffset, radius)
  }

  private markerColor(model: Model, entry: ChartLegendEntry, value: number): string {
    const valueColor = model.valueColor
    return valueColor && !valueColor.isSolid(entry.name) ? valueColor.colorAt(value) : entry.color
  }

  private ringRadius(entry: ChartLegendEntry | undefined): number {
    const extent = entry ? getMarkerExtent(entry.marker, this.markerSize) : this.markerSize
    return Math.max(RING_MIN_RADIUS, extent + RING_CLEARANCE)
  }

  private tryFormat = <A,>(label: string, formatter: (argument: A) => unknown, argument: A): string | undefined => {
    try {
      return String(formatter(argument) ?? '')
    } catch (error) {
      if (!this.warnedFormatters.has(label)) {
        this.warnedFormatters.add(label)
        this.log(`"${label}" threw, using the default text instead: ${String(error)}`)
      }
      return undefined
    }
  }

  private logMessage = (message: string) => this.log(message)

  /** Returns the last model while every input is unchanged, so hover and focus renders skip the layout work. */
  private getModel(): Model {
    const [width, height] = this.getSize()
    const input: LineChartModelInput = {
      width,
      height,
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
      xAxis: this.xAxis,
      yAxis: this.yAxis,
      xAxisLabel: this.xAxisLabel,
      yAxisLabel: this.yAxisLabel,
      roundDomains: this.roundDomains,
      xTicks: this.parsedXTicks,
      yTicks: this.parsedYTicks,
      trimXAxisTicks: this.trimXAxisTicks,
      trimYAxisTicks: this.trimYAxisTicks,
      maxXAxisTickLength: this.maxXAxisTickLength,
      maxYAxisTickLength: this.maxYAxisTickLength,
      rotateXAxisTicks: this.rotateXAxisTicks,
      wrapTicks: this.wrapTicks,
      xAxisTickFormatting: this.xAxisTickFormatting,
      yAxisTickFormatting: this.yAxisTickFormatting,
      brush: this.brush,
      locale: this.locale,
      tickFontSize: this.tickFontSize,
      axisLabelFontSize: this.axisLabelFontSize,
      measureText: this.measureText,
      palette: PALETTE,
      resolvedSchemeColors: this.resolvedPalette,
      scheme: this.parsedScheme,
      schemeType: this.schemeType,
      customColors: this.parsedCustomColors,
      curve: this.curve,
      gradientId: `${this.tooltipId}-value-gradient`,
      tryFormat: this.tryFormat,
      log: this.logMessage,
      metricsVersion: this.metricsVersion,
    }
    if (this.model && sameModelInput(this.modelInput, input)) return this.model
    this.modelInput = input
    this.model = buildLineChartModel(input)
    this.warmColors(this.model)
    return this.model
  }

  private activateEntry(entry: ChartActiveEntry) {
    if (this.active.some(item => item.name === entry.name)) return
    this.active = [...this.active, entry]
    this.dsActivateEventEmitter.emit({ value: entry, entries: this.active })
  }

  private deactivateEntry(entry: ChartActiveEntry) {
    if (!this.active.some(item => item.name === entry.name)) return
    this.active = this.active.filter(item => item.name !== entry.name)
    this.dsDeactivateEventEmitter.emit({ value: entry, entries: this.active })
  }

  private isActive(name: string): boolean {
    return this.active.some(item => item.name === name)
  }

  private isInactive(name: string): boolean {
    return this.active.length > 0 && !this.isActive(name)
  }

  private getLegendTitle(): string {
    return this.legendTitle ?? i18nChart[this.language].legend
  }

  private colorOf(color: string): string {
    let resolved = this.colorCache.get(color)
    if (resolved === undefined) {
      resolved = resolveColor(this.el, color)
      this.colorCache.set(color, resolved)
    }
    return resolved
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
      color: this.colorOf(entry.color),
    }
  }

  private getChartName(): { name: string; fallback: boolean; fromHeading: boolean } {
    const label = this.inherited['aria-label']?.trim()
    if (label) return { name: label, fallback: false, fromHeading: false }
    const ids = this.inherited['aria-labelledby']?.split(/\s+/).filter(Boolean) ?? []
    const root = this.el.getRootNode() as Document | ShadowRoot
    const text = ids
      .map(id => root.getElementById?.(id)?.textContent?.trim() ?? '')
      .filter(Boolean)
      .join(' ')
    if (text) return { name: text, fallback: false, fromHeading: false }
    if (this.heading.trim()) return { name: this.heading.trim(), fallback: false, fromHeading: true }
    return { name: i18nChart[this.language].lineChartFallbackName, fallback: true, fromHeading: false }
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

  private getAxisName(word: string, label: string | undefined): string {
    const text = label?.trim()
    return text ? `${word} (${text})` : word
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
        xAxis: this.getAxisName(strings.xAxis, this.xAxisLabel),
        yAxis: this.getAxisName(strings.yAxis, this.yAxisLabel),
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

  private focusGridCell(rowIndex: number, cellIndex: number) {
    this.el.shadowRoot
      ?.querySelector<SVGElement>(`[role="gridcell"][data-row="${rowIndex}"][data-cell="${cellIndex}"]`)
      ?.focus()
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
      <g
        key="grid"
        role="grid"
        aria-label={fillTemplate(strings.dataPoints, { name })}
        aria-describedby={`${this.baseId}-hint`}
        aria-rowcount={model.results.length}
        aria-colcount={model.colIndex.size + 1}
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
      </g>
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

  private renderDataTable(model: Model, chartName: string) {
    const strings = i18nChart[this.language]
    const tableId = `${this.baseId}-table`
    const columns = model.columns
    const first = columns.length ? this.formatXName(columns[0].name, model) : ''
    const last = columns.length ? this.formatXName(columns[columns.length - 1].name, model) : ''
    const references = this.getReferenceTexts()
    const xLabel = this.xAxisLabel?.trim()
    const yLabel = this.yAxisLabel?.trim()
    const xRange = columns.length > 1 ? `${first} – ${last}` : ''
    const caption = [chartName, [xLabel, xRange].filter(Boolean).join(' '), yLabel].filter(Boolean).join(', ')
    const cellText = (item: ChartDataItem | undefined): string => {
      if (!hasValue(item)) return strings.noValue
      const value = this.formatValue(item.value)
      if (!hasRange(item)) return value
      return `${value} (${this.formatRange(item.min as number, item.max as number)})`
    }
    return (
      <div class="ds-line-chart__table-block">
        <button
          type="button"
          class="ds-line-chart__table-toggle"
          aria-expanded={this.tableOpen ? 'true' : 'false'}
          aria-controls={tableId}
          onClick={this.toggleTable}
        >
          {strings.dataTable}
        </button>
        <div id={tableId} hidden={!this.tableOpen}>
          {this.tableOpen && (
            <div
              class="ds-line-chart__table-wrap"
              ref={el => (this.tableWrapEl = el)}
              tabindex={this.tableScrolls ? 0 : undefined}
              role={this.tableScrolls ? 'region' : undefined}
              aria-label={this.tableScrolls ? caption : undefined}
            >
              <table class="ds-line-chart__table">
                <caption>{caption}</caption>
                <thead>
                  <tr>
                    <th>{xLabel || strings.xAxis}</th>
                    {model.results.map(result => (
                      <th scope="col">{result.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {columns.map(column => (
                    <tr>
                      <th scope="row">{this.formatXName(column.name, model)}</th>
                      {model.results.map((_, index) => (
                        <td>{cellText(model.lookup[index]?.get(column.key))}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {this.tableOpen && references.length > 0 && (
            <ul class="ds-line-chart__table-refs">
              {references.map(text => (
                <li>{text}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    )
  }

  private renderTimeline(model: Model, timeline: NonNullable<Model['timeline']>) {
    const strings = i18nChart[this.language]
    const [start, end] = timeline.selection
    return (
      <g key="timeline" transform={`translate(0,${timeline.top})`}>
        <ChartTimeline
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
        {(this.heading || this.subheading) && (
          <div part="header" class="ds-line-chart__header">
            {this.heading && (
              <Heading id={`${this.baseId}-heading`} class="ds-line-chart__heading">
                {this.heading}
              </Heading>
            )}
            {this.subheading && <p class="ds-line-chart__subheading">{this.subheading}</p>}
          </div>
        )}
        <figure
          class={{
            'ds-line-chart': true,
            'is-legend-right': showLegend && this.legendPosition === 'right',
            'is-legend-below': showLegend && this.legendPosition === 'below',
          }}
          aria-label={chart.fromHeading ? undefined : chart.name}
          aria-labelledby={chart.fromHeading ? `${this.baseId}-heading` : undefined}
          aria-describedby={`${this.baseId}-summary`}
        >
          <p id={`${this.baseId}-summary`} class="ds-line-chart__summary" hidden>
            {this.getSummary(model)}
          </p>
          {roving && (
            <p id={`${this.baseId}-hint`} hidden>
              {i18nChart[this.language].keyboardHint}
            </p>
          )}
          <div class="ds-line-chart__main">
            <div
              class="ds-line-chart__plot"
              ref={el => (this.plotEl = el)}
              style={this.parsedView ? { height: `${model.height}px` } : undefined}
            >
              <svg
                part="chart"
                class="ds-line-chart__svg"
                role="none"
                ref={el => (this.svgEl = el)}
                viewBox={`0 0 ${model.width} ${model.height}`}
                preserveAspectRatio="xMinYMin meet"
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
                      this.isActive(result.name) && (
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
                  {this.yAxis && (
                    <YAxis
                      ticks={model.yTicks}
                      plotWidth={model.plotWidth}
                      plotHeight={model.plotHeight}
                      tickGap={TICK_GAP}
                      showGrid={this.showGridLines}
                      label={this.fitLabel(this.yAxisLabel, model.plotHeight)}
                      labelX={model.yLabelX}
                    />
                  )}
                  {this.xAxis && (
                    <XAxis
                      ticks={model.xTicks}
                      angle={model.xAngle}
                      plotWidth={model.plotWidth}
                      plotHeight={model.plotHeight}
                      tickGap={TICK_GAP}
                      lineHeight={model.lineHeight}
                      label={this.fitLabel(this.xAxisLabel, model.plotWidth)}
                      labelY={model.xLabelY}
                    />
                  )}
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
                          'is-active': this.isActive(result.name),
                          'is-inactive': this.isInactive(result.name),
                        }}
                      >
                        {this.isActive(result.name) && (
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
                    onPointerLeave={this.scheduleHide}
                  />
                  {this.renderGrid(model, roving)}
                  {this.renderFocusRing(model)}
                  {model.timeline && this.renderTimeline(model, model.timeline)}
                </g>
              </svg>
            </div>
            {model.timeline && this.brush && (
              <button type="button" class="ds-line-chart__reset" onClick={this.resetBrush}>
                {i18nChart[this.language].resetRange}
              </button>
            )}
            <div class="ds-line-chart__sr-only" role="status" aria-live="polite">
              {this.liveMessage}
            </div>
          </div>
          {showLegend && (
            <ChartLegend
              title={this.getLegendTitle()}
              label={i18nChart[this.language].legend}
              entries={model.entries}
              swatch={this.swatch}
              onActivate={name => this.activateEntry({ name })}
              onDeactivate={name => {
                if (!this.isHeldElsewhere(name)) this.deactivateEntry({ name })
              }}
              onSelect={series => this.dsSelectEventEmitter.emit({ source: 'legend', series })}
            />
          )}
          {roving && this.renderDataTable(model, chart.name)}
          <ChartTooltip
            id={this.tooltipId}
            hidden={!tooltipContent}
            content={tooltipContent}
            swatch={this.swatch}
            onRef={el => (this.tooltipEl = el)}
            onPointerEnter={this.cancelHide}
            onPointerLeave={this.scheduleHide}
          />
        </figure>
      </Host>
    )
  }
}
