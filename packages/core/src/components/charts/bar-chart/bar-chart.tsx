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
import { isBarItemList, parseJsonProp } from '../common/chart.props'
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
import { createTryFormat, formatTooltipValue } from '../common/chart.format'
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
import { createColorResolver, resolveLength } from '../common/chart.css'
import { fillTemplate, getBarSummaryTemplate, i18nChart } from '../common/chart.i18n'
import { ChartLegend } from '../common/chart-legend'
import { ChartTooltip, positionTooltip, type ChartTooltipContent } from '../common/chart-tooltip'
import { ChartFrame, ChartPlot } from '../common/chart-frame'
import { ChartAxes } from '../common/chart-axes'
import { ChartCellGrid } from '../common/chart-cell-grid'
import {
  BAR_CHART_LEGEND_POSITIONS,
  BAR_CHART_ORIENTATIONS,
  type BarChartActivateDetail,
  type BarChartActiveEntry,
  type BarChartColorScheme,
  type BarChartCustomColor,
  type BarChartItem,
  type BarChartLegendPosition,
  type BarChartOrientation,
  type BarChartSelectDetail,
  type BarChartTickFormatter,
  type BarChartTooltipContext,
} from './bar-chart.interfaces'
import {
  buildBarChartModel,
  getNearestBarIndex,
  type BarChartBar,
  type BarChartModel,
  type BarChartModelInput,
} from './bar-chart.model'

const NAME = 'bar-chart'
const BLOCK = `ds-${NAME}`
const PALETTE = getChartPalette(NAME)
const BAR_BUDGET = 50
// ds-token-check: intentional — SVG geometry in user units, and fallbacks for the server, where a custom property does not resolve
const RING_OFFSET = 3
const MIN_CELL_SIZE = 2
const BAR_RADIUS_FALLBACK = 4
const BAR_GAP_FALLBACK = 8
const BAR_MAX_SIZE_FALLBACK = Infinity

interface Hover {
  index: number
  clientX: number
  clientY: number
  /** The focused grid cell when the keyboard drives the tooltip. */
  cell?: Element
  /** Half the screen size of the focused bar, the box the tooltip keeps clear of. */
  radius?: number
}

let chartIds = 0

/**
 * Bar chart compares the values of categories as bars, upright or lying.
 *
 * `aria-label` and `aria-labelledby` on the host are read once when the chart loads. Set them before it loads or re-create the element to change them.
 *
 * @part header - The heading and subheading above the chart.
 * @part chart - The SVG drawing with axes, grid lines and bars.
 * @part legend - The legend container with its title and entries.
 * @part legend-item - One legend entry button: color swatch and the category name.
 * @part tooltip - The tooltip that shows the value of the hovered or focused bar.
 */
@Component({
  tag: 'ds-bar-chart',
  styleUrl: 'bar-chart.host.scss',
  shadow: true,
})
export class BarChart implements DsComponentInterface, ResizeObserver {
  private tooltipId = `ds-bar-chart-tooltip-${chartIds++}`
  private readonly baseId = this.tooltipId.replace('-tooltip', '')
  private plotEl?: HTMLDivElement
  private tooltipEl?: HTMLDivElement
  private model?: BarChartModel
  private modelInput?: BarChartModelInput
  private inherited: Record<string, string> = {}
  private restoreFocus = false
  private remeasure = false
  private metrics: ChartMetrics = DEFAULT_CHART_METRICS
  private barRadius = BAR_RADIUS_FALLBACK
  private barGap = BAR_GAP_FALLBACK
  private barMaxSize = BAR_MAX_SIZE_FALLBACK
  private colors = createColorResolver(() => this.el)
  private warnName = createNameWarning(BLOCK)
  private unobserveFonts?: () => void
  private activeEntryCtl = new ChartActiveController(this)
  private table = new ChartTableController(() => forceUpdate(this))
  private swatch: ChartSwatchSize = {
    width: DEFAULT_CHART_METRICS.swatchHeight,
    height: DEFAULT_CHART_METRICS.swatchHeight,
    marker: 0,
  }
  private tooltip = new ChartTooltipController(() => this.clearHover())
  private logMessage = (message: string) => this.log(message)
  private tryFormat = createTryFormat(this.logMessage)

  log!: LogInstance

  @Logger('bar-chart')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  @State() language: DsLanguage = defaultConfig.language
  @State() region: DsRegion = defaultConfig.region
  @State() parsedItems: BarChartItem[] = []
  @State() parsedView: [number, number] | undefined
  @State() active: BarChartActiveEntry[] = []
  @State() parsedScheme?: BarChartColorScheme
  @State() parsedCustomColors?: ChartCustomColors
  @State() hover?: Hover
  @State() measured?: [number, number]
  @State() focusIndex?: number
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
   * The data as a list of `{ name, value }` items, or as a JSON string when set through an attribute. Each item is one bar.
   */
  @Prop()
  readonly data: BarChartItem[] | string = []

  @Watch('data')
  dataChanged() {
    this.restoreFocus = hasCellFocus(this.el.shadowRoot)
    this.clearHover()
    this.parsedItems = parseJsonProp<BarChartItem[]>(this.data, 'data', [], this.logMessage, isBarItemList)
    warnDuplicateNames(this.parsedItems, 'item', this.logMessage)
    if (this.parsedItems.length > BAR_BUDGET) {
      console.warn(
        `[ds-bar-chart] "data" has ${this.parsedItems.length} bars. Above ${BAR_BUDGET} bars, the bars get too thin to compare and the axis hides labels.`,
      )
    }
  }

  /**
   * Direction of the bars. `vertical` draws upright bars with the categories on the x axis, `horizontal` draws lying bars with the categories on the y axis.
   */
  @Prop()
  @OneOf(BAR_CHART_ORIENTATIONS)
  readonly orientation: BarChartOrientation = 'vertical'

  @Watch('orientation')
  orientationChanged() {
    this.clearHover()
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
   * Shows the legend with one entry per bar.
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
  @OneOf(BAR_CHART_LEGEND_POSITIONS)
  readonly legendPosition: BarChartLegendPosition = 'below'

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
   * Text of the x axis label, the axis at the bottom in both orientations. Shows when the x axis is shown.
   */
  @Prop()
  @Type('string')
  readonly xAxisLabel?: string

  /**
   * Text of the y axis label, the axis at the left in both orientations. Shows when the y axis is shown.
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
   * Draws grid lines at the ticks of the value axis. They need that axis to be shown.
   */
  @Prop()
  @Type('boolean')
  readonly showGridLines: boolean = false

  /**
   * Shows the value at the end of each bar.
   */
  @Prop()
  @Type('boolean')
  readonly showDataLabel: boolean = false

  /**
   * Formats the value at the end of each bar. JS property only.
   */
  @Prop()
  readonly dataLabelFormatting?: (value: number) => string

  /**
   * Rounds the value axis to nice values, so it ends on a round tick at or above the largest value.
   */
  @Prop()
  @Type('boolean')
  readonly roundDomains: boolean = false

  /**
   * Upper bound of the value axis. Bars with a larger value end at the edge of the plot.
   */
  @Prop()
  @Type('number')
  readonly scaleMax?: number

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
   * Formats x tick labels: category names for vertical bars, values for horizontal bars. JS property only.
   */
  @Prop()
  readonly xAxisTickFormatting?: BarChartTickFormatter

  /**
   * Formats y tick labels: values for vertical bars, category names for horizontal bars. It shapes the axis ticks only. JS property only.
   */
  @Prop()
  readonly yAxisTickFormatting?: BarChartTickFormatter

  /**
   * Colors that replace the built-in palette, as `{ domain: [...] }` object or JSON string.
   */
  @Prop()
  readonly scheme?: BarChartColorScheme | string

  @Watch('scheme')
  schemeChanged() {
    this.parsedScheme = parseScheme(this.scheme, this.logMessage)
  }

  /**
   * Color per bar name, as `[{ name, value }]`, a JSON string, or a function that returns a color. A function is a JS property only.
   */
  @Prop()
  readonly customColors?: BarChartCustomColor[] | string | ((name: string) => string)

  @Watch('customColors')
  customColorsChanged() {
    this.parsedCustomColors = parseCustomColors(this.customColors, this.logMessage)
  }

  /**
   * Reveals the bars with a short animation. Off on the server and under reduced motion.
   */
  @Prop()
  @Type('boolean')
  readonly animations: boolean = true

  /**
   * Turns the tooltip off.
   */
  @Prop()
  @Type('boolean')
  readonly tooltipDisabled: boolean = false

  /**
   * Bars to highlight from outside, as a list or a JSON string. Hover and keyboard focus highlight more bars and never drop these.
   */
  @Prop()
  readonly activeEntries: BarChartActiveEntry[] | string = []

  @Watch('activeEntries')
  activeEntriesChanged() {
    this.activeEntryCtl.setExternal(parseActiveEntries(this.activeEntries, this.logMessage))
  }

  /**
   * Returns plain text for the tooltip of a bar. Replaces the default content. JS property only.
   */
  @Prop()
  readonly tooltipFormatting?: (context: BarChartTooltipContext) => string

  /**
   * Emits when a bar or a legend entry is selected.
   */
  @Event({ eventName: 'dsSelect' }) dsSelectEventEmitter!: EventEmitter<BarChartSelectDetail>

  /**
   * Emits when a bar gets highlighted: pointer hover, keyboard focus, or hover or focus on its legend entry.
   */
  @Event({ eventName: 'dsActivate' }) dsActivateEventEmitter!: EventEmitter<BarChartActivateDetail>

  /**
   * Emits when the highlight of a bar ends.
   */
  @Event({ eventName: 'dsDeactivate' }) dsDeactivateEventEmitter!: EventEmitter<BarChartActivateDetail>

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  componentWillLoad() {
    this.showDataTableChanged()
    this.dataChanged()
    this.viewChanged()
    this.activeEntriesChanged()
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
    const categoryAxis = this.orientation === 'horizontal' ? this.yAxis : this.xAxis
    if (!categoryAxis && !this.legend && this.parsedItems.length > 1) {
      this.log('Without the category axis and the legend the bars differ by color only. Show one of them.')
    }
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
    if (this.hover && this.tooltipEl && !this.tooltipEl.hidden) {
      this.placeTooltip(this.hover.clientX, this.hover.clientY, this.hover.radius)
    }
  }

  disconnectedCallback() {
    this.tooltip.destroy()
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
      () => {
        if (!hover.cell) return
        Object.assign(hover, this.getCellAnchor(hover.cell))
        this.placeTooltip(hover.clientX, hover.clientY, hover.radius)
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

  private applyPointer(index: number, clientX: number, clientY: number) {
    const bar = this.model?.bars[index]
    if (!bar) return
    this.activeEntryCtl.setPointer({ name: bar.name, value: bar.value })
    if (this.tooltipDisabled) return
    const previous = this.hover
    if (this.tooltipDismissed && previous?.index !== index) this.tooltipDismissed = false
    if (previous && !previous.cell && previous.index === index) {
      previous.clientX = clientX
      previous.clientY = clientY
      if (this.tooltipEl && !this.tooltipEl.hidden) this.placeTooltip(clientX, clientY)
      return
    }
    this.hover = { index, clientX, clientY }
  }

  private getPointerIndex(hitIndex: number, event: MouseEvent): number {
    const rect = (event.currentTarget as Element | null)?.getBoundingClientRect()
    if (!this.model?.bars[hitIndex] || !rect || rect.width <= 0 || rect.height <= 0) return hitIndex
    const fraction =
      this.model.orientation === 'horizontal'
        ? (event.clientY - rect.top) / rect.height
        : (event.clientX - rect.left) / rect.width
    return getNearestBarIndex(this.model, hitIndex, fraction)
  }

  private handlePointerMove(hitIndex: number, event: PointerEvent) {
    const index = this.getPointerIndex(hitIndex, event)
    this.tooltip.queueMove(event.clientX, event.clientY, (clientX, clientY) =>
      this.applyPointer(index, clientX, clientY),
    )
  }

  private handleClick(hitIndex: number, event: MouseEvent) {
    const index = this.getPointerIndex(hitIndex, event)
    const bar = this.model?.bars[index]
    if (!bar) return
    this.tooltip.dropMove()
    this.applyPointer(index, event.clientX, event.clientY)
    this.dsSelectEventEmitter.emit({ source: 'bar', name: bar.name, value: bar.value })
  }

  private clearHover() {
    this.hover = undefined
    this.activeEntryCtl.setPointer(undefined)
  }

  private handleFontsLoaded = () => {
    this.metrics = { ...this.metrics, measurerKey: '' }
    this.refreshProbes()
  }

  /** The screen point the tooltip of a focused bar hangs on, with the box it keeps clear of. */
  private getNextBarSelector(key: string, cell: number, count: number): string | undefined {
    const next = getNextCell(key, { row: 0, cell }, { rowLengths: [count] })
    return next && `[data-cell="${next.cell}"]`
  }

  private getCellAnchor(cell: Element): { clientX: number; clientY: number; radius: number } {
    const rect = cell.getBoundingClientRect()
    if (this.orientation === 'horizontal') {
      const radius = rect.height / 2 + RING_OFFSET
      return { clientX: Math.max(rect.left, rect.right - rect.height / 2), clientY: rect.top + rect.height / 2, radius }
    }
    return {
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2,
      radius: rect.width / 2 + RING_OFFSET,
    }
  }

  private handleCellFocus(bar: BarChartBar, event: FocusEvent) {
    const target = moveTabStop(this.el.shadowRoot, event)
    this.focusIndex = bar.index
    this.tooltipDismissed = false
    this.ringVisible = isFocusVisible(target)
    this.activeEntryCtl.setKeyboard({ name: bar.name, value: bar.value })
    if (this.tooltipDisabled) return
    this.hover = { index: bar.index, cell: target, ...this.getCellAnchor(target) }
  }

  private handleCellBlur() {
    this.ringVisible = false
    this.activeEntryCtl.releaseKeyboard()
    this.clearHover()
  }

  private handleGridKeyDown = (event: KeyboardEvent) => {
    const position = readGridCell(event)
    const bars = this.model?.bars ?? []
    const bar = position && bars[position.cell]
    if (!position || !bar) return
    handleGridKey(event, this.el.shadowRoot, {
      select: () => this.dsSelectEventEmitter.emit({ source: 'bar', name: bar.name, value: bar.value }),
      next: key => this.getNextBarSelector(key, position.cell, bars.length),
      onMove: () => (this.tooltipDismissed = false),
    })
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private measure() {
    this.refreshProbes()
    const size = nextPlotSize(this.plotEl, this.parsedView, this.measured, DEFAULT_VIEW)
    if (size) this.measured = size
  }

  /** Reads the CSS metrics the model needs. Probing forces a layout, so it runs on load, resize and font load, never per render. */
  private refreshProbes() {
    const read = readChartMetrics(this.el, NAME, this.metrics)
    this.metrics = read.metrics
    const barChanged = this.readBarProbes()
    this.colors.clear()
    if (read.changed || barChanged) this.metricsVersion++
  }

  /** Reads the bar variables and the swatch size. Returns true when a value the model uses changed. */
  private readBarProbes(): boolean {
    const radius = resolveLength(this.el, '--_bar-chart-bar-radius', BAR_RADIUS_FALLBACK)
    const gap = resolveLength(this.el, '--_bar-chart-bar-gap', BAR_GAP_FALLBACK)
    const maxSize = resolveLength(this.el, '--bar-chart-bar-max-size', BAR_MAX_SIZE_FALLBACK)
    const size = this.metrics.swatchHeight
    if (size !== this.swatch.height) this.swatch = { width: size, height: size, marker: 0 }
    if (radius === this.barRadius && gap === this.barGap && maxSize === this.barMaxSize) return false
    this.barRadius = radius
    this.barGap = gap
    this.barMaxSize = maxSize
    return true
  }

  private get locale(): string {
    return `${this.language}-${this.region}`
  }

  private get horizontal(): boolean {
    return this.orientation === 'horizontal'
  }

  private fitLabel = (text: string | undefined, available: number): string | undefined => {
    const { measureText, axisLabelFontSize, tickFontSize } = this.metrics
    return fitAxisLabel(text, available, measureText, axisLabelFontSize / tickFontSize)
  }

  private placeTooltip(clientX: number, clientY: number, radius?: number) {
    if (!this.tooltipEl) return
    void positionTooltip(this.tooltipEl, clientX, clientY, this.metrics.tooltipOffset, radius)
  }

  /** Returns the last model while every input is unchanged, so hover and focus renders skip the layout work. */
  private getModel(): BarChartModel {
    const [width, height] = resolveChartSize(this.parsedView, this.measured, DEFAULT_VIEW)
    const input: BarChartModelInput = {
      width,
      height,
      ...pickAxisInput(this),
      items: this.parsedItems,
      orientation: this.horizontal ? 'horizontal' : 'vertical',
      scaleMax: this.scaleMax,
      showDataLabel: this.showDataLabel,
      dataLabelFormatting: this.dataLabelFormatting,
      locale: this.locale,
      ...pickTextMetrics(this.metrics),
      palette: PALETTE,
      scheme: this.parsedScheme,
      customColors: this.parsedCustomColors,
      barGap: this.barGap,
      barMaxSize: this.barMaxSize,
      barRadius: this.barRadius,
      tryFormat: this.tryFormat,
      metricsVersion: this.metricsVersion,
    }
    if (this.model && sameInput(this.modelInput, input)) return this.model
    this.modelInput = input
    this.model = buildBarChartModel(input)
    return this.model
  }

  private getLegendTitle(): string {
    return this.legendTitle ?? i18nChart[this.language].legend
  }

  private getChartName(): ChartName {
    const fallback = i18nChart[this.language].barChartFallbackName
    return resolveChartName(this.el, this.inherited, this.heading, fallback)
  }

  /** The exact value text of the cell names, the data table and the tooltip. */
  private formatValue(value: number): string {
    return formatTooltipValue(value, this.locale)
  }

  private getTooltipContext(bar: BarChartBar): BarChartTooltipContext {
    return {
      name: bar.name,
      value: bar.value,
      formattedValue: this.formatValue(bar.value),
      color: this.colors.resolve(bar.color),
    }
  }

  private getCustomTooltip(bar: BarChartBar): string | undefined {
    return this.tooltipFormatting
      ? this.tryFormat('tooltipFormatting', this.tooltipFormatting, this.getTooltipContext(bar))
      : undefined
  }

  private getCellName(bar: BarChartBar): string {
    const custom = this.getCustomTooltip(bar)
    if (custom !== undefined) return custom.replace(/\s*\n\s*/g, ', ')
    return `${bar.name}, ${this.formatValue(bar.value)}`
  }

  private getSummary(model: BarChartModel): string {
    const strings = i18nChart[this.language]
    if (model.bars.length === 0) return strings.noData
    const valueAxis = this.horizontal
      ? getAxisName(strings.xAxis, this.xAxisLabel)
      : getAxisName(strings.yAxis, this.yAxisLabel)
    const summary = fillTemplate(getBarSummaryTemplate(this.language, model.bars.length), {
      count: model.bars.length,
      valueAxis,
      min: this.formatValue(model.valueDomain[0]),
      max: this.formatValue(model.valueDomain[1]),
    })
    return `${summary} ${strings.dataTableAvailable}`
  }

  private getRoving(model: BarChartModel): number | undefined {
    if (model.bars.length === 0) return undefined
    return Math.min(this.focusIndex ?? 0, model.bars.length - 1)
  }

  private getTooltipContent(model: BarChartModel): ChartTooltipContent | undefined {
    if (!this.hover || this.tooltipDisabled || this.tooltipDismissed) return undefined
    const bar = model.bars[this.hover.index]
    if (!bar) return undefined
    return {
      title: bar.name,
      rows: [
        {
          series: bar.name,
          color: bar.color,
          marker: 'square',
          markerFilled: true,
          text: this.formatValue(bar.value),
        },
      ],
      custom: this.getCustomTooltip(bar),
    }
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  private renderBars(model: BarChartModel) {
    return (
      <g key="bars" class="ds-bar-chart__bars" aria-hidden="true">
        {model.bars.map(bar => (
          <path
            key={`bar-${bar.index}`}
            class={{
              'ds-bar-chart__bar': true,
              'is-active': isActive(this.active, bar.name),
              'is-inactive': isInactive(this.active, bar.name),
            }}
            data-name={bar.name}
            d={bar.path}
            style={{ '--_c': bar.color }}
          />
        ))}
        {model.bars.map(
          bar =>
            bar.label && (
              <text
                key={`label-${bar.index}`}
                class="ds-bar-chart__data-label"
                x={bar.label.x}
                y={bar.label.y}
                text-anchor={bar.label.anchor}
                dominant-baseline={bar.label.baseline}
              >
                {bar.label.text}
              </text>
            ),
        )}
      </g>
    )
  }

  private renderHitAreas(model: BarChartModel) {
    return (
      <g key="hits" aria-hidden="true">
        {model.bars.map(bar => (
          <rect
            key={`hit-${bar.index}`}
            class="ds-bar-chart__hit"
            data-index={bar.index}
            x={bar.hit.x}
            y={bar.hit.y}
            width={bar.hit.width}
            height={bar.hit.height}
            onPointerMove={event => this.handlePointerMove(bar.index, event)}
            onPointerDown={event => this.handlePointerMove(bar.index, event)}
            onPointerLeave={this.tooltip.scheduleHide}
            onClick={event => this.handleClick(bar.index, event)}
          />
        ))}
      </g>
    )
  }

  private renderGrid(model: BarChartModel, roving: number | undefined, chartName: string) {
    if (roving === undefined) return null
    return (
      <ChartCellGrid
        label={fillTemplate(i18nChart[this.language].dataPoints, { name: chartName })}
        hintId={`${this.baseId}-hint`}
        rowCount={1}
        colCount={model.bars.length}
        onKeyDown={this.handleGridKeyDown}
      >
        <g role="row" aria-rowindex={1}>
          {model.bars.map(bar => (
            <rect
              key={`cell-${bar.index}`}
              role="gridcell"
              class="ds-bar-chart__cell"
              data-cell={bar.index}
              data-name={bar.name}
              aria-colindex={bar.index + 1}
              aria-label={this.getCellName(bar)}
              tabindex={roving === bar.index ? 0 : -1}
              x={bar.rect.x}
              y={bar.rect.y}
              width={Math.max(bar.rect.width, MIN_CELL_SIZE)}
              height={Math.max(bar.rect.height, MIN_CELL_SIZE)}
              onFocus={event => this.handleCellFocus(bar, event)}
              onBlur={() => this.handleCellBlur()}
            />
          ))}
        </g>
      </ChartCellGrid>
    )
  }

  private renderFocusRing(model: BarChartModel) {
    const bar = this.focusIndex === undefined ? undefined : model.bars[this.focusIndex]
    if (!this.ringVisible || !bar) return null
    const ring = {
      x: bar.rect.x - RING_OFFSET,
      y: bar.rect.y - RING_OFFSET,
      width: Math.max(bar.rect.width, MIN_CELL_SIZE) + 2 * RING_OFFSET,
      height: Math.max(bar.rect.height, MIN_CELL_SIZE) + 2 * RING_OFFSET,
      rx: this.barRadius + RING_OFFSET,
    }
    return (
      <g key="ring" aria-hidden="true">
        <rect class="ds-bar-chart__focus-ring-halo" {...ring} />
        <rect class="ds-bar-chart__focus-ring" {...ring} />
      </g>
    )
  }

  private getTableContent(model: BarChartModel, chartName: string): ChartDataTableContent {
    const strings = i18nChart[this.language]
    const categoryLabel = (this.horizontal ? this.yAxisLabel : this.xAxisLabel)?.trim()
    const valueLabel = (this.horizontal ? this.xAxisLabel : this.yAxisLabel)?.trim()
    return {
      caption: [chartName, categoryLabel, valueLabel].filter(Boolean).join(', '),
      cornerHeader: categoryLabel || (this.horizontal ? strings.yAxis : strings.xAxis),
      columnHeaders: [valueLabel || (this.horizontal ? strings.xAxis : strings.yAxis)],
      rows: () => model.bars.map(bar => ({ header: bar.name, cells: [this.formatValue(bar.value)] })),
    }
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
        class={{
          'is-animated': this.animations && Build.isBrowser && !prefersReducedMotion(),
          'is-horizontal': this.horizontal,
        }}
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
          hint={roving !== undefined ? i18nChart[this.language].barKeyboardHint : undefined}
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
                onSelect={name => this.dsSelectEventEmitter.emit({ source: 'legend', name })}
              />
            )
          }
          table={roving !== undefined ? this.getTableContent(model, chart.name) : undefined}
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
          >
            <g transform={`translate(${model.plotLeft},${model.plotTop})`}>
              <ChartAxes
                block={BLOCK}
                model={model}
                xAxis={this.xAxis}
                yAxis={this.yAxis}
                xGrid={this.showGridLines && this.horizontal}
                yGrid={this.showGridLines && !this.horizontal}
                fitLabel={this.fitLabel}
                xAxisLabel={this.xAxisLabel}
                yAxisLabel={this.yAxisLabel}
              />
              {this.renderBars(model)}
              {this.renderHitAreas(model)}
              {this.renderGrid(model, roving, chart.name)}
              {this.renderFocusRing(model)}
            </g>
          </ChartPlot>
        </ChartFrame>
      </Host>
    )
  }
}
