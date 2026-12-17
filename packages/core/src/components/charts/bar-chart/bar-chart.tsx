import { Component, Element, Event, EventEmitter, Host, Listen, Method, Prop, State, Watch, h } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import { HEADING_TAGS, type HeadingTag } from '../../structure/heading/heading.interfaces'
import { DsComponentInterface, DsConfigState, DsLanguage, DsRegion, ListenToConfig, defaultConfig } from '@global'
import { ListenToResize, Logger, OneOf, Type, type LogInstance, type ResizeObserver } from '@utils'
import { isBarItemList } from '../common/chart.props'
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
import { resolveLength } from '../common/chart.css'
import { fillTemplate, getBarSummaryTemplate } from '../common/chart.i18n'
import type { ChartTooltipContent } from '../common/chart-tooltip'
import { ChartShell } from '../common/chart-shell'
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
import { buildBarChartModel, getNearestBarIndex, type BarChartBar, type BarChartModel } from './bar-chart.model'

const BAR_BUDGET = 50
// ds-token-check: intentional — SVG geometry in user units, and fallbacks for the server, where a custom property does not resolve
const RING_OFFSET = 3
const MIN_CELL_SIZE = 2
const BAR_RADIUS_FALLBACK = 4
const BAR_GAP_FALLBACK = 8
const BAR_MAX_SIZE_FALLBACK = Infinity

interface Hover extends ChartTooltipAnchor {
  index: number
}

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
  private barRadius = BAR_RADIUS_FALLBACK
  private barGap = BAR_GAP_FALLBACK
  private barMaxSize = BAR_MAX_SIZE_FALLBACK
  private chart = new ChartController<BarChartModel, Hover>(this, {
    name: 'bar-chart',
    fallbackName: 'barChartFallbackName',
    swatchKind: 'box',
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
    this.parsedItems = this.chart.parseData<BarChartItem>(this.data, 'item', isBarItemList)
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
    this.chart.parseScheme()
  }

  /**
   * Color per bar name, as `[{ name, value }]`, a JSON string, or a function that returns a color. A function is a JS property only.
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
   * Bars to highlight from outside, as a list or a JSON string. Hover and keyboard focus highlight more bars and never drop these.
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
    const categoryAxis = this.horizontal ? this.yAxis : this.xAxis
    if (!categoryAxis && !this.legend && this.parsedItems.length > 1) {
      this.log('Without the category axis and the legend the bars differ by color only. Show one of them.')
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
    this.chart.activeEntries.setPointer({ name: bar.name, value: bar.value })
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

  private handlePointerMove(hitIndex: number, event: PointerEvent) {
    const index = this.getPointerIndex(hitIndex, event)
    this.chart.tooltip.queueMove(event.clientX, event.clientY, (clientX, clientY) =>
      this.applyPointer(index, clientX, clientY),
    )
  }

  private handleClick(hitIndex: number, event: MouseEvent) {
    const index = this.getPointerIndex(hitIndex, event)
    const bar = this.chart.model?.bars[index]
    if (!bar) return
    this.chart.tooltip.dropMove()
    this.applyPointer(index, event.clientX, event.clientY)
    this.dsSelectEventEmitter.emit({ source: 'bar', name: bar.name, value: bar.value })
  }

  private handleCellFocus(bar: BarChartBar, event: FocusEvent) {
    this.focusIndex = bar.index
    const target = this.chart.focusCell(event, { name: bar.name, value: bar.value })
    if (this.tooltipDisabled) return
    this.hover = { index: bar.index, cell: target, ...this.getCellAnchor(target) }
  }

  private handleGridKeyDown = (event: KeyboardEvent) => {
    const position = readGridCell(event)
    const bars = this.chart.model?.bars ?? []
    const bar = position && bars[position.cell]
    if (!position || !bar) return
    this.chart.handleGridKey(
      event,
      () => this.dsSelectEventEmitter.emit({ source: 'bar', name: bar.name, value: bar.value }),
      key => {
        const next = getNextCell(key, { row: 0, cell: position.cell }, { rowLengths: [bars.length] })
        return next && `[data-cell="${next.cell}"]`
      },
    )
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private getPointerIndex(hitIndex: number, event: MouseEvent): number {
    const model = this.chart.model
    const rect = (event.currentTarget as Element | null)?.getBoundingClientRect()
    if (!model?.bars[hitIndex] || !rect || rect.width <= 0 || rect.height <= 0) return hitIndex
    const fraction =
      model.orientation === 'horizontal'
        ? (event.clientY - rect.top) / rect.height
        : (event.clientX - rect.left) / rect.width
    return getNearestBarIndex(model, hitIndex, fraction)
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
    const gap = resolveLength(this.el, '--_bar-chart-bar-gap', BAR_GAP_FALLBACK)
    const maxSize = resolveLength(this.el, '--bar-chart-bar-max-size', BAR_MAX_SIZE_FALLBACK)
    if (radius === this.barRadius && gap === this.barGap && maxSize === this.barMaxSize) return false
    this.barRadius = radius
    this.barGap = gap
    this.barMaxSize = maxSize
    return true
  }

  private get horizontal(): boolean {
    return this.orientation === 'horizontal'
  }

  private getModel(): BarChartModel {
    return this.chart.memoModel(
      {
        ...this.chart.getBaseModelInput(),
        ...pickAxisInput(this),
        items: this.parsedItems,
        orientation: this.horizontal ? 'horizontal' : 'vertical',
        scaleMax: this.scaleMax,
        showDataLabel: this.showDataLabel,
        dataLabelFormatting: this.dataLabelFormatting,
        barGap: this.barGap,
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
      value: bar.value,
      formattedValue: this.formatValue(bar.value),
      color: this.chart.colors.resolve(bar.color),
    }
    return this.chart.tryFormat('tooltipFormatting', this.tooltipFormatting, context)
  }

  private getCellName(bar: BarChartBar): string {
    const custom = this.getCustomTooltip(bar)
    if (custom !== undefined) return toCellName(custom)
    return `${bar.name}, ${this.formatValue(bar.value)}`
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

  private getTableContent(model: BarChartModel, chartName: string): ChartDataTableContent {
    const strings = this.chart.strings
    const categoryLabel = (this.horizontal ? this.yAxisLabel : this.xAxisLabel)?.trim()
    const valueLabel = (this.horizontal ? this.xAxisLabel : this.yAxisLabel)?.trim()
    return {
      caption: [chartName, categoryLabel, valueLabel].filter(Boolean).join(', '),
      cornerHeader: categoryLabel || (this.horizontal ? strings.yAxis : strings.xAxis),
      columnHeaders: [valueLabel || (this.horizontal ? strings.xAxis : strings.yAxis)],
      rows: () => model.bars.map(bar => ({ header: bar.name, cells: [this.formatValue(bar.value)] })),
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
            onPointerLeave={this.chart.tooltip.scheduleHide}
            onClick={event => this.handleClick(bar.index, event)}
          />
        ))}
      </g>
    )
  }

  private renderGrid(model: BarChartModel, roving: number | undefined) {
    if (roving === undefined) return null
    return (
      <ChartCellGrid
        label={fillTemplate(this.chart.strings.dataPoints, { name: this.chart.getName().name })}
        hintId={`${this.chart.baseId}-hint`}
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
              onBlur={() => this.chart.blurCell()}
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
            {this.renderHitAreas(model)}
            {this.renderGrid(model, roving)}
            {this.renderFocusRing(model)}
          </g>
        </ChartShell>
      </Host>
    )
  }
}
