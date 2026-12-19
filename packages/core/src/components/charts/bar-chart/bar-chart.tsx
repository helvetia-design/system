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
import { DsComponentInterface, DsConfigState, DsLanguage, DsRegion, ListenToConfig, defaultConfig } from '@global'
import { ListenToResize, Logger, OneOf, Type, type LogInstance, type ResizeObserver } from '@utils'
import { isBarItemList, isBarSeriesList } from '../common/chart.props'
import { isActive, isInactive } from '../common/chart.active'
import { ChartController } from '../common/chart.controller'
import type { ChartCustomColors } from '../common/chart.inputs'
import { getNextCell } from '../common/chart.grid-nav'
import { readGridCell } from '../common/chart.focus'
import { formatTooltipValue, toCellName } from '../common/chart.format'
import { pickAxisInput } from '../common/chart.model'
import { getAxisName } from '../common/chart.name'
import type { ChartTooltipAnchor } from '../common/chart.tooltip-controller'
import type { ChartDataTableContent } from '../common/chart-data-table'
import { resolveColor, resolveLength } from '../common/chart.css'
import { fillTemplate, getBarSummaryTemplate } from '../common/chart.i18n'
import type { ChartTooltipContent } from '../common/chart-tooltip'
import { ChartShell } from '../common/chart-shell'
import { ChartAxes, ChartAxisLines } from '../common/chart-axes'
import { ChartCellGrid } from '../common/chart-cell-grid'
import {
  BAR_CHART_LEGEND_POSITIONS,
  BAR_CHART_ORIENTATIONS,
  BAR_CHART_VARIANTS,
  type BarChartActivateDetail,
  type BarChartActiveEntry,
  type BarChartColorScheme,
  type BarChartCustomColor,
  type BarChartItem,
  type BarChartLegendPosition,
  type BarChartOrientation,
  type BarChartSelectDetail,
  type BarChartSeries,
  type BarChartTickFormatter,
  type BarChartTooltipContext,
  type BarChartVariant,
} from './bar-chart.interfaces'
import {
  buildBarChartModel,
  getBarAt,
  getNearestBarCell,
  type BarChartBar,
  type BarChartLabelTone,
  type BarChartModel,
} from './bar-chart.model'

const BAR_BUDGET = 50
// ds-token-check: intentional — SVG geometry in user units, and fallbacks for the server, where a custom property does not resolve
const RING_OFFSET = 3
const MIN_CELL_SIZE = 2
const BAR_RADIUS_FALLBACK = 4
const BAR_RATIO_FALLBACK = 2 / 3
const LABEL_TONE_FALLBACKS: Record<BarChartLabelTone, string> = { default: '#000d6e', inverted: '#ffffff' }
const BAR_MAX_SIZE_FALLBACK = Infinity

interface Hover extends ChartTooltipAnchor {
  index: number
}

/**
 * Bar chart compares the values of categories as bars, upright or lying. Series data draws the bars of a category side by side or as a stack.
 *
 * `aria-label` and `aria-labelledby` on the host are read once when the chart loads. Set them before it loads or re-create the element to change them.
 *
 * @part header - The heading and subheading above the chart.
 * @part chart - The SVG drawing with axes, grid lines and bars.
 * @part legend - The legend container with its title and entries.
 * @part legend-item - One legend entry button: color swatch and the series name.
 * @part tooltip - The tooltip that shows the value of the hovered or focused bar.
 */
@Component({
  tag: 'ds-bar-chart',
  styleUrl: 'bar-chart.host.scss',
  shadow: true,
})
export class BarChart implements DsComponentInterface, ResizeObserver {
  private barRadius = BAR_RADIUS_FALLBACK
  private barRatio = BAR_RATIO_FALLBACK
  private labelTones = LABEL_TONE_FALLBACKS
  private multi = false
  private barMaxSize = BAR_MAX_SIZE_FALLBACK
  private chart = new ChartController<BarChartModel, Hover>(this, {
    name: 'bar-chart',
    fallbackName: 'barChartFallbackName',
    swatchKind: 'dot',
    readProbes: () => this.readBarProbes(),
    cellAnchor: cell => this.getCellAnchor(cell),
  })

  log!: LogInstance

  @Logger('bar-chart')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  @State() language: DsLanguage = defaultConfig.language
  @State() region: DsRegion = defaultConfig.region
  @State() parsedSeries: BarChartSeries[] = []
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
   * The data, or its JSON string when set through an attribute. A list of `{ name, value }` items draws one bar per item. A list of `{ name, series: [{ name, value }] }` draws one bar per series in every category, arranged by `variant`.
   */
  @Prop()
  readonly data: BarChartItem[] | BarChartSeries[] | string = []

  @Watch('data')
  dataChanged() {
    const raw = this.data
    const hasSeries =
      typeof raw === 'string'
        ? raw.includes('"series"')
        : Array.isArray(raw) && raw.some(entry => typeof entry === 'object' && entry !== null && 'series' in entry)
    const parsed = this.chart.parseData<BarChartItem | BarChartSeries>(
      raw,
      hasSeries ? 'series' : 'item',
      value => isBarItemList(value) || isBarSeriesList(value),
    )
    this.multi = parsed.length > 0 && isBarSeriesList(parsed)
    this.parsedSeries = this.multi ? (parsed as BarChartSeries[]) : [{ name: '', series: parsed as BarChartItem[] }]
    const count = this.parsedSeries.reduce((sum, entry) => sum + entry.series.length, 0)
    if (count > BAR_BUDGET) {
      console.warn(
        `[ds-bar-chart] "data" has ${count} bars. Above ${BAR_BUDGET} bars, the bars get too thin to compare and the axis hides labels.`,
      )
    }
  }

  /**
   * How the bars of one category are arranged with series data: side by side (`grouped`) or on top of each other (`stacked`). A plain item list ignores it.
   */
  @Prop()
  @OneOf(BAR_CHART_VARIANTS)
  readonly variant: BarChartVariant = 'grouped'

  @Watch('variant')
  variantChanged() {
    this.chart.clearHover()
  }

  /**
   * Direction of the bars. `vertical` draws upright bars with the categories on the x axis, `horizontal` draws lying bars with the categories on the y axis.
   */
  @Prop()
  @OneOf(BAR_CHART_ORIENTATIONS)
  readonly orientation: BarChartOrientation = 'vertical'

  @Watch('orientation')
  orientationChanged() {
    this.chart.clearHover()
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
   * Shows the legend with one entry per series. A plain item list has no series, so it has no legend.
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
  @OneOf(BAR_CHART_LEGEND_POSITIONS)
  readonly legendPosition: BarChartLegendPosition = 'below'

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
    this.chart.syncDataTable()
  }

  /**
   * Draws grid lines at the ticks of the value axis. They need that axis to be shown.
   */
  @Prop()
  @Type('boolean')
  readonly showGridLines: boolean = true

  /**
   * Shows the value inside each bar, at its value end. A value that does not fit, or that has too little contrast on the bar color, sits past the bar end. In a stack it is left out.
   */
  @Prop()
  @Type('boolean')
  readonly showDataLabel: boolean = false

  /**
   * Formats the value label of each bar. JS property only.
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
   * Colors that replace the built-in palette: a preset name (`green`, `purple`, `yellow`, `red`), a `{ domain: [...] }` object or its JSON string. The presets hold light colors below 3:1 contrast, so pair them with data labels or a data table.
   */
  @Prop()
  readonly scheme?: BarChartColorScheme | string

  @Watch('scheme')
  schemeChanged() {
    this.chart.parseScheme()
  }

  /**
   * Color per category name or series name, as `[{ name, value }]`, a JSON string, or a function that returns a color. A category name wins over a series name, so one bar can stand out. A function is a JS property only.
   */
  @Prop()
  readonly customColors?: BarChartCustomColor[] | string | ((name: string) => string)

  @Watch('customColors')
  customColorsChanged() {
    this.chart.parseCustomColors()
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
   * Bars to highlight from outside, as a list or a JSON string. With series data the name is a series name, else a category name. Hover and keyboard focus highlight more bars and never drop these.
   */
  @Prop()
  readonly activeEntries: BarChartActiveEntry[] | string = []

  @Watch('activeEntries')
  activeEntriesChanged() {
    this.chart.parseActiveEntries()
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
    this.dataChanged()
    this.chart.willLoad()
  }

  connectedCallback() {
    this.chart.connect()
  }

  componentDidLoad() {
    this.chart.didLoad()
    if (this.multi && this.parsedSeries.length > 1 && !this.legend) {
      this.log('Without the legend the series differ by color only. Show it.')
    }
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
   * EVENT HANDLERS
   * ─────────────────────────────────────────────────────
   */

  private applyPointer(index: number, clientX: number, clientY: number) {
    const bar = this.chart.model?.bars[index]
    if (!bar) return
    this.chart.activeEntries.setPointer(this.toEntry(bar))
    if (this.tooltipDisabled) return
    const previous = this.hover
    if (this.tooltipDismissed && previous?.index !== index) this.tooltipDismissed = false
    if (previous && !previous.cell && previous.index === index) {
      previous.clientX = clientX
      previous.clientY = clientY
      if (this.chart.tooltipEl && !this.chart.tooltipEl.hidden) this.chart.placeTooltip(previous)
      return
    }
    this.hover = { index, clientX, clientY }
  }

  private handlePointerMove(categoryIndex: number, event: PointerEvent) {
    const index = this.getPointerIndex(categoryIndex, event)
    if (index === undefined) return
    this.chart.tooltip.queueMove(event.clientX, event.clientY, (clientX, clientY) =>
      this.applyPointer(index, clientX, clientY),
    )
  }

  private handleClick(categoryIndex: number, event: MouseEvent) {
    const index = this.getPointerIndex(categoryIndex, event)
    const bar = index === undefined ? undefined : this.chart.model?.bars[index]
    if (index === undefined || !bar) return
    this.chart.tooltip.dropMove()
    this.applyPointer(index, event.clientX, event.clientY)
    this.emitSelect(bar)
  }

  private handleCellFocus(bar: BarChartBar, event: FocusEvent) {
    this.focusIndex = bar.index
    const target = this.chart.focusCell(event, this.toEntry(bar))
    if (this.tooltipDisabled) return
    this.hover = { index: bar.index, cell: target, ...this.getCellAnchor(target) }
  }

  /** Keeps the highlight of a series while the focus moves to another bar of it. */
  private handleCellBlur(event: FocusEvent) {
    const from = event.target as Element | null
    const to = event.relatedTarget as Element | null
    const staysInSeries =
      this.multi &&
      to?.getAttribute?.('role') === 'gridcell' &&
      to.getAttribute('data-row') === from?.getAttribute('data-row')
    this.chart.blurCell(!staysInSeries)
  }

  private handleGridKeyDown = (event: KeyboardEvent) => {
    const position = readGridCell(event)
    const model = this.chart.model
    const bar = position && model?.bars[model.rows[position.row]?.bars[position.cell]]
    if (!position || !model || !bar) return
    this.chart.handleGridKey(
      event,
      () => this.emitSelect(bar),
      key => {
        const next = getNextCell(key, position, {
          rowLengths: model.rows.map(row => row.bars.length),
          ctrlKey: event.ctrlKey,
          // With one row the up and down arrows move along it, so both orientations feel the same.
          nearestCell: model.rows.length > 1 ? (from, cell, to) => getNearestBarCell(model, from, cell, to) : undefined,
        })
        return next && `[data-row="${next.row}"][data-cell="${next.cell}"]`
      },
    )
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  /** The entry a bar highlights: its series with series data, else the bar itself. */
  private toEntry(bar: BarChartBar): BarChartActiveEntry {
    return this.multi ? { name: bar.activeName } : { name: bar.activeName, value: bar.value }
  }

  private emitSelect(bar: BarChartBar) {
    this.dsSelectEventEmitter.emit({
      source: 'bar',
      name: bar.name,
      value: bar.value,
      ...(this.multi ? { series: bar.series } : {}),
    })
  }

  /** The bar under the pointer, from the category target the event comes from. */
  private getPointerIndex(categoryIndex: number, event: MouseEvent): number | undefined {
    const model = this.chart.model
    const rect = (event.currentTarget as Element | null)?.getBoundingClientRect()
    if (!model) return undefined
    if (!rect || rect.width <= 0 || rect.height <= 0) return model.categories[categoryIndex]?.bars[0]
    return getBarAt(
      model,
      categoryIndex,
      (event.clientX - rect.left) / rect.width,
      (event.clientY - rect.top) / rect.height,
    )
  }

  /** The screen point the tooltip of a focused bar hangs on, with the box it keeps clear of. */
  private getCellAnchor(cell: Element): { clientX: number; clientY: number; radius: number } {
    const rect = cell.getBoundingClientRect()
    if (this.horizontal) {
      const radius = rect.height / 2 + RING_OFFSET
      return { clientX: Math.max(rect.left, rect.right - rect.height / 2), clientY: rect.top + rect.height / 2, radius }
    }
    return {
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2,
      radius: rect.width / 2 + RING_OFFSET,
    }
  }

  /** Reads the bar variables. Returns true when one of them changed. */
  private readBarProbes(): boolean {
    const radius = resolveLength(this.el, '--_bar-chart-bar-radius', BAR_RADIUS_FALLBACK)
    const maxSize = resolveLength(this.el, '--bar-chart-bar-max-size', BAR_MAX_SIZE_FALLBACK)
    const ratio = this.readBarRatio()
    const tones = this.readLabelTones()
    if (
      radius === this.barRadius &&
      ratio === this.barRatio &&
      maxSize === this.barMaxSize &&
      tones.default === this.labelTones.default &&
      tones.inverted === this.labelTones.inverted
    ) {
      return false
    }
    this.barRadius = radius
    this.barRatio = ratio
    this.barMaxSize = maxSize
    this.labelTones = tones
    return true
  }

  /** The ratio has no unit, so a width probe cannot read it. */
  private readBarRatio(): number {
    if (!Build.isBrowser) return BAR_RATIO_FALLBACK
    const ratio = parseFloat(getComputedStyle(this.el).getPropertyValue('--_bar-chart-bar-ratio'))
    return Number.isFinite(ratio) && ratio > 0 && ratio <= 1 ? ratio : BAR_RATIO_FALLBACK
  }

  /** The two text colors of a data label inside a bar, as computed colors for the contrast check. */
  private readLabelTones(): Record<BarChartLabelTone, string> {
    const read = (tone: BarChartLabelTone, variable: string) => {
      const color = resolveColor(this.el, `var(${variable})`)
      return color.startsWith('var(') ? LABEL_TONE_FALLBACKS[tone] : color
    }
    return {
      default: read('default', '--_bar-chart-tick-color'),
      inverted: read('inverted', '--_bar-chart-data-label-inverted-color'),
    }
  }

  private resolveFill = (color: string): string => this.chart.colors.resolve(color)

  private get horizontal(): boolean {
    return this.orientation === 'horizontal'
  }

  private getModel(): BarChartModel {
    return this.chart.memoModel(
      {
        ...this.chart.getBaseModelInput(),
        ...pickAxisInput(this),
        series: this.parsedSeries,
        multi: this.multi,
        variant: this.variant === 'stacked' ? 'stacked' : 'grouped',
        orientation: this.horizontal ? 'horizontal' : 'vertical',
        scaleMax: this.scaleMax,
        showDataLabel: this.showDataLabel,
        dataLabelFormatting: this.dataLabelFormatting,
        barRatio: this.barRatio,
        resolveColor: this.resolveFill,
        labelTones: this.labelTones,
        barMaxSize: this.barMaxSize,
        barRadius: this.barRadius,
      },
      buildBarChartModel,
    )
  }

  /** The exact value text of the cell names, the data table and the tooltip. */
  private formatValue(value: number): string {
    return formatTooltipValue(value, this.chart.locale)
  }

  private getCustomTooltip(bar: BarChartBar): string | undefined {
    if (!this.tooltipFormatting) return undefined
    const context: BarChartTooltipContext = {
      name: bar.name,
      ...(this.multi ? { series: bar.series } : {}),
      value: bar.value,
      formattedValue: this.formatValue(bar.value),
      color: this.chart.colors.resolve(bar.color),
    }
    return this.chart.tryFormat('tooltipFormatting', this.tooltipFormatting, context)
  }

  private getCellName(bar: BarChartBar): string {
    const custom = this.getCustomTooltip(bar)
    if (custom !== undefined) return toCellName(custom)
    const names = this.multi ? [bar.series, bar.name] : [bar.name]
    return [...names, this.formatValue(bar.value)].join(', ')
  }

  private getSummary(model: BarChartModel): string {
    const strings = this.chart.strings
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
          series: this.multi ? bar.series : bar.name,
          color: bar.color,
          marker: 'circle',
          markerFilled: true,
          text: this.multi ? `${bar.series}: ${this.formatValue(bar.value)}` : this.formatValue(bar.value),
        },
      ],
      custom: this.getCustomTooltip(bar),
    }
  }

  private getTableContent(model: BarChartModel, chartName: string): ChartDataTableContent {
    const strings = this.chart.strings
    const categoryLabel = (this.horizontal ? this.yAxisLabel : this.xAxisLabel)?.trim()
    const valueLabel = (this.horizontal ? this.xAxisLabel : this.yAxisLabel)?.trim()
    return {
      caption: [chartName, categoryLabel, valueLabel].filter(Boolean).join(', '),
      cornerHeader: categoryLabel || (this.horizontal ? strings.yAxis : strings.xAxis),
      columnHeaders: this.multi
        ? this.parsedSeries.map(entry => entry.name)
        : [valueLabel || (this.horizontal ? strings.xAxis : strings.yAxis)],
      rows: () =>
        model.categories.map(category => {
          const bars = category.bars.map(index => model.bars[index])
          const cellOf = (bar: BarChartBar | undefined) => (bar ? this.formatValue(bar.value) : '')
          return {
            header: category.name,
            cells: this.multi
              ? this.parsedSeries.map((_, seriesIndex) => cellOf(bars.find(bar => bar.seriesIndex === seriesIndex)))
              : [cellOf(bars[0])],
          }
        }),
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
              'is-active': isActive(this.active, bar.activeName),
              'is-inactive': isInactive(this.active, bar.activeName),
            }}
            data-name={bar.name}
            data-series={this.multi ? bar.series : undefined}
            d={bar.path}
            style={{ '--_c': bar.color }}
          />
        ))}
        {model.bars.map(
          bar =>
            bar.label && (
              <text
                key={`label-${bar.index}`}
                class={{
                  'ds-bar-chart__data-label': true,
                  'is-inside': bar.label.inside,
                  'is-inverted': bar.label.tone === 'inverted',
                }}
                transform={`translate(${bar.label.x},${bar.label.y})${bar.label.rotated ? ' rotate(-90)' : ''}`}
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
        {model.categories.map(category => (
          <rect
            key={`hit-${category.index}`}
            class="ds-bar-chart__hit"
            data-index={category.index}
            x={category.hit.x}
            y={category.hit.y}
            width={category.hit.width}
            height={category.hit.height}
            onPointerMove={event => this.handlePointerMove(category.index, event)}
            onPointerDown={event => this.handlePointerMove(category.index, event)}
            onPointerLeave={this.chart.tooltip.scheduleHide}
            onClick={event => this.handleClick(category.index, event)}
          />
        ))}
      </g>
    )
  }

  private renderGrid(model: BarChartModel, roving: number | undefined) {
    if (roving === undefined) return null
    const headerColumns = model.multi ? 1 : 0
    return (
      <ChartCellGrid
        label={fillTemplate(this.chart.strings.dataPoints, { name: this.chart.getName().name })}
        hintId={`${this.chart.baseId}-hint`}
        rowCount={model.rows.length}
        colCount={model.categories.length + headerColumns}
        onKeyDown={this.handleGridKeyDown}
      >
        {model.rows.map((row, rowIndex) => (
          <g key={`row-${row.seriesIndex}`} role="row" aria-rowindex={rowIndex + 1}>
            {model.multi && (
              <text role="rowheader" class="ds-bar-chart__rowheader" aria-colindex={1}>
                {row.series}
              </text>
            )}
            {row.bars.map((barIndex, cellIndex) => {
              const bar = model.bars[barIndex]
              return (
                <rect
                  key={`cell-${bar.index}`}
                  role="gridcell"
                  class="ds-bar-chart__cell"
                  data-row={rowIndex}
                  data-cell={cellIndex}
                  data-name={bar.name}
                  data-series={model.multi ? bar.series : undefined}
                  aria-colindex={bar.categoryIndex + 1 + headerColumns}
                  aria-label={this.getCellName(bar)}
                  tabindex={roving === bar.index ? 0 : -1}
                  x={bar.rect.x}
                  y={bar.rect.y}
                  width={Math.max(bar.rect.width, MIN_CELL_SIZE)}
                  height={Math.max(bar.rect.height, MIN_CELL_SIZE)}
                  onFocus={event => this.handleCellFocus(bar, event)}
                  onBlur={event => this.handleCellBlur(event)}
                />
              )
            })}
          </g>
        ))}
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

  render() {
    const model = this.getModel()
    const roving = this.getRoving(model)
    return (
      <Host {...this.chart.hostAttributes({ 'is-horizontal': this.horizontal })}>
        <ChartShell
          chart={this.chart}
          model={model}
          summary={this.getSummary(model)}
          hint={roving !== undefined ? this.chart.strings.barKeyboardHint : undefined}
          table={name => this.getTableContent(model, name)}
          tooltip={this.getTooltipContent(model)}
          onLegendSelect={name => this.dsSelectEventEmitter.emit({ source: 'legend', name })}
        >
          <g transform={`translate(${model.plotLeft},${model.plotTop})`}>
            <ChartAxes
              block="ds-bar-chart"
              model={model}
              xAxis={this.xAxis}
              yAxis={this.yAxis}
              xGrid={this.showGridLines && this.horizontal}
              yGrid={this.showGridLines && !this.horizontal}
              fitLabel={this.chart.metrics.fitLabel}
              xAxisLabel={this.xAxisLabel}
              yAxisLabel={this.yAxisLabel}
            />
            {this.renderBars(model)}
            <ChartAxisLines
              block="ds-bar-chart"
              model={model}
              xAxis={this.xAxis}
              yAxis={this.yAxis}
              xLineY={this.horizontal ? undefined : model.zero}
              yLineX={this.horizontal ? model.zero : undefined}
            />
            {this.renderHitAreas(model)}
            {this.renderGrid(model, roving)}
            {this.renderFocusRing(model)}
          </g>
        </ChartShell>
      </Host>
    )
  }
}
