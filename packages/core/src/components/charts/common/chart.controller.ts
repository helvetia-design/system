import { Build, forceUpdate, readTask } from '@stencil/core'
import type { DsLanguage, DsRegion } from '@global'
import { inheritAttributes, prefersReducedMotion, type LogInstance } from '@utils'
import { HEADING_TAGS, type HeadingTag } from '../../structure/heading/heading.interfaces'
import { ChartActiveController, type ChartActiveHost } from './chart.active-controller'
import { createColorResolver } from './chart.css'
import { handleGridKey, hasCellFocus, isFocusVisible, moveTabStop, restoreCellFocus } from './chart.focus'
import { createTryFormat } from './chart.format'
import { i18nChart, type I18nChart } from './chart.i18n'
import {
  parseActiveEntries,
  parseCustomColors,
  parseScheme,
  parseView,
  warnDuplicateNames,
  type ChartCustomColors,
} from './chart.inputs'
import type { ChartActiveEntry, ChartColorScheme, ChartLegendPosition } from './chart.interfaces'
import { DEFAULT_VIEW } from './chart.layout'
import { DEFAULT_CHART_METRICS, getChartPalette, resolveChartSize } from './chart.metrics'
import { ChartMetricsController } from './chart.metrics-controller'
import { pickTextMetrics, sameInput } from './chart.model'
import { createNameWarning, resolveChartName, type ChartName } from './chart.name'
import { parseJsonProp } from './chart.props'
import { ChartTableController } from './chart.table-controller'
import { ChartTooltipController, type ChartTooltipAnchor } from './chart.tooltip-controller'
import type { ChartLegendEntry } from './chart-legend'
import type { ChartSwatchKind, ChartSwatchSize } from './chart-swatch'

/** The props, state and events of a chart component that its controller reads and writes. */
export interface ChartHost<THover extends ChartTooltipAnchor> extends ChartActiveHost {
  readonly el: HTMLElement
  readonly heading: string
  readonly subheading: string
  readonly legend: boolean
  readonly legendPosition: ChartLegendPosition
  readonly headingLevel: HeadingTag
  readonly legendTitle?: string
  readonly animations: boolean
  readonly tooltipDisabled: boolean
  readonly showDataTable: boolean
  readonly view?: [number, number] | string
  readonly scheme?: ChartColorScheme | string
  readonly customColors?: ChartCustomColors | string
  readonly activeEntries: ChartActiveEntry[] | string
  language: DsLanguage
  region: DsRegion
  parsedView?: [number, number]
  parsedScheme?: ChartColorScheme
  parsedCustomColors?: ChartCustomColors
  measured?: [number, number]
  hover?: THover
  ringVisible: boolean
  tooltipDismissed: boolean
  metricsVersion: number
  log: LogInstance
}

export interface ChartControllerOptions {
  /** Component name without the `ds-` prefix, for example `bar-chart`. */
  name: string
  fallbackName: keyof Pick<I18nChart, 'lineChartFallbackName' | 'areaChartFallbackName' | 'barChartFallbackName'>
  /** `dot` gives a square swatch, `line` a wide one with the series marker. */
  swatchKind: ChartSwatchKind
  /** Reads the CSS probes only this chart has. Returns true when a value its model uses changed. */
  readProbes?: () => boolean
  /** The screen point the tooltip of a focused cell hangs on. Defaults to the cell center. */
  cellAnchor?: (cell: Element) => Pick<ChartTooltipAnchor, 'clientX' | 'clientY' | 'radius'>
}

let chartIds = 0

/**
 * The wiring every chart shares: ids, CSS metrics, colors, highlight, data table, tooltip, accessible name,
 * the memoized model, prop parsing, and what the lifecycle hooks and `@Listen` methods do.
 * Props, state, events and the hooks themselves stay on the component, which calls in here.
 */
export class ChartController<TModel extends { entries: ChartLegendEntry[] }, THover extends ChartTooltipAnchor> {
  readonly block: string
  readonly baseId: string
  readonly tooltipId: string
  readonly palette: string[]
  readonly colors = createColorResolver(() => this.host.el)
  readonly log = (message: string) => this.host.log(message)
  readonly tryFormat = createTryFormat(this.log)
  readonly metrics: ChartMetricsController
  readonly activeEntries: ChartActiveController
  readonly table = new ChartTableController(() => forceUpdate(this.host))
  readonly tooltip = new ChartTooltipController(() => this.clearHover())
  swatch: ChartSwatchSize
  model?: TModel
  plotEl?: HTMLDivElement
  tooltipEl?: HTMLDivElement
  private modelInput?: object
  private inherited: Record<string, string> = {}
  private restoreFocus = false
  private remeasure = false
  private readonly warnName: (name: ChartName) => void

  constructor(
    readonly host: ChartHost<THover>,
    protected readonly options: ChartControllerOptions,
  ) {
    const id = chartIds++
    this.block = `ds-${options.name}`
    this.baseId = `${this.block}-${id}`
    this.tooltipId = `${this.block}-tooltip-${id}`
    this.palette = getChartPalette(options.name)
    this.warnName = createNameWarning(this.block)
    this.swatch = this.getSwatch(DEFAULT_CHART_METRICS.swatchWidth, DEFAULT_CHART_METRICS.swatchHeight, 0)
    this.activeEntries = new ChartActiveController(host)
    this.metrics = new ChartMetricsController(() => this.host.el, options.name, {
      readProbes: () => {
        const changed = this.readProbes()
        this.colors.clear()
        if (this.model) this.warmColors(this.model)
        return changed
      },
      onChange: () => this.host.metricsVersion++,
    })
  }

  get locale(): string {
    return `${this.host.language}-${this.host.region}`
  }

  get strings(): I18nChart {
    return i18nChart[this.host.language]
  }

  get legendTitle(): string {
    return this.host.legendTitle ?? this.strings.legend
  }

  get swatchKind(): ChartSwatchKind {
    return this.options.swatchKind
  }

  get headingTag(): HeadingTag {
    return HEADING_TAGS.includes(this.host.headingLevel) ? this.host.headingLevel : 'h2'
  }

  getName(): ChartName {
    return resolveChartName(this.host.el, this.inherited, this.host.heading, this.strings[this.options.fallbackName])
  }

  /** Class and style of the `Host` element. */
  hostAttributes(classes: Record<string, boolean> = {}) {
    const view = this.host.parsedView
    return {
      class: { 'is-animated': this.host.animations && Build.isBrowser && !prefersReducedMotion(), ...classes },
      style: view ? { width: `${view[0]}px` } : undefined,
    }
  }

  /** Parses `data` and warns about repeated names. Keeps the focus on the grid across the re-render. */
  parseData<T extends { name: string }>(value: T[] | string, noun: string, isValid: (parsed: unknown) => boolean): T[] {
    this.restoreFocus = hasCellFocus(this.host.el.shadowRoot)
    this.clearHover()
    const items = parseJsonProp<T[]>(value, 'data', [], this.log, isValid)
    warnDuplicateNames(items, noun, this.log)
    return items
  }

  parseView() {
    this.host.parsedView = parseView(this.host.view, this.log)
    this.requestMeasure()
  }

  parseScheme() {
    this.host.parsedScheme = parseScheme(this.host.scheme, this.log)
  }

  parseCustomColors() {
    this.host.parsedCustomColors = parseCustomColors(this.host.customColors, this.log)
  }

  parseActiveEntries() {
    this.activeEntries.setExternal(parseActiveEntries(this.host.activeEntries, this.log))
  }

  syncDataTable() {
    this.table.setOpen(this.host.showDataTable)
  }

  /** Measures the plot again after the next render, for a change that moves the plot edges. */
  requestMeasure() {
    this.remeasure = true
  }

  /** Call from `componentWillLoad`, after the chart parsed its own props. */
  willLoad() {
    this.syncDataTable()
    this.parseView()
    this.parseActiveEntries()
    this.parseScheme()
    this.parseCustomColors()
    this.inherited = inheritAttributes(this.host.el, ['aria-label', 'aria-labelledby'])
    this.metrics.refresh()
  }

  connect() {
    this.metrics.connect()
  }

  didLoad() {
    this.measure()
    this.warnName(this.getName())
  }

  didRender() {
    if (this.restoreFocus) {
      this.restoreFocus = false
      restoreCellFocus(this.host.el.shadowRoot)
    }
    this.table.syncScroll()
    if (this.remeasure) {
      this.remeasure = false
      this.measure()
    }
    const hover = this.host.hover
    if (hover && this.tooltipEl && !this.tooltipEl.hidden) this.placeTooltip(hover)
  }

  disconnect() {
    this.tooltip.destroy()
    this.metrics.disconnect()
  }

  /** Measures in a read task: a state change inside a lifecycle hook makes Stencil re-render twice. */
  measure() {
    readTask(() => {
      const size = this.metrics.measure(this.plotEl, this.host.parsedView, this.host.measured)
      if (size) this.host.measured = size
    })
  }

  /** A pointer down outside the chart hides the tooltip. */
  onDocumentPointerDown(event: PointerEvent) {
    if (this.host.hover && !event.composedPath().includes(this.host.el)) this.clearHover()
  }

  /** Escape hides the tooltip. It does not stop propagation, so a surrounding modal still sees it. */
  onDocumentKeyDown(event: KeyboardEvent) {
    const host = this.host
    if (event.key !== 'Escape' || !host.hover || host.tooltipDisabled || host.tooltipDismissed) return
    host.tooltipDismissed = true
    this.activeEntries.setPointer(undefined)
  }

  /** Keeps the tooltip on its focused cell while the page scrolls. */
  onScroll() {
    const hover = this.host.hover
    if (!hover) return
    this.tooltip.followAnchor(
      hover.cell,
      () => this.tooltipEl,
      () => this.host.hover === hover,
      (clientX, clientY) => {
        Object.assign(
          hover,
          this.options.cellAnchor && hover.cell ? this.options.cellAnchor(hover.cell) : { clientX, clientY },
        )
        this.placeTooltip(hover)
      },
    )
  }

  clearHover() {
    this.host.hover = undefined
    this.activeEntries.setPointer(undefined)
  }

  placeTooltip(anchor: ChartTooltipAnchor) {
    this.metrics.placeTooltip(this.tooltipEl, anchor.clientX, anchor.clientY, anchor.radius)
  }

  /** Moves the roving tab stop to the focused cell and highlights its entry. Returns the cell. */
  focusCell(event: FocusEvent, entry: ChartActiveEntry): SVGElement {
    const target = moveTabStop(this.host.el.shadowRoot, event)
    this.host.tooltipDismissed = false
    this.host.ringVisible = isFocusVisible(target)
    this.activeEntries.setKeyboard(entry)
    return target
  }

  /** Hides the focus ring and the tooltip. `release` ends the keyboard highlight. */
  blurCell(release = true) {
    this.host.ringVisible = false
    if (release) this.activeEntries.releaseKeyboard()
    this.clearHover()
  }

  /** Arrow, Home, End and Page keys move the focus to the cell `next` returns, Enter and Space call `select`. */
  handleGridKey(event: KeyboardEvent, select: () => void, next: (key: string) => string | undefined) {
    handleGridKey(event, this.host.el.shadowRoot, {
      select,
      next,
      onMove: () => (this.host.tooltipDismissed = false),
    })
  }

  /** The model input every cartesian chart passes, without the axis props: size, text metrics, colors and formatting. */
  getBaseModelInput() {
    const [width, height] = resolveChartSize(this.host.parsedView, this.host.measured, DEFAULT_VIEW)
    return {
      width,
      height,
      locale: this.locale,
      ...pickTextMetrics(this.metrics.metrics),
      palette: this.palette,
      scheme: this.host.parsedScheme,
      customColors: this.host.parsedCustomColors,
      tryFormat: this.tryFormat,
      metricsVersion: this.host.metricsVersion,
    }
  }

  /** Returns the last model while every input is unchanged, so hover and focus renders skip the layout work. */
  memoModel<TInput extends object>(input: TInput, build: (input: TInput) => TModel): TModel {
    if (this.model && sameInput(this.modelInput as TInput | undefined, input)) return this.model
    this.modelInput = input
    this.model = build(input)
    this.warmColors(this.model)
    return this.model
  }

  /** Reads the chart's own probes and the swatch size. Returns true when one of them changed. */
  protected readProbes(): boolean {
    const own = this.options.readProbes?.() ?? false
    const swatch = this.updateSwatch(this.swatch.marker)
    return own || swatch
  }

  /** Sets the swatch size from the metrics and the marker size. Returns true when it changed. */
  protected updateSwatch(marker: number): boolean {
    const { swatchWidth, swatchHeight } = this.metrics.metrics
    const next = this.getSwatch(swatchWidth, swatchHeight, marker)
    const current = this.swatch
    if (next.width === current.width && next.height === current.height && next.marker === current.marker) return false
    this.swatch = next
    return true
  }

  private getSwatch(width: number, height: number, marker: number): ChartSwatchSize {
    return { width: this.options.swatchKind === 'dot' ? height : width, height, marker }
  }

  /** Resolves the entry colors up front, so formatter contexts on hover read them from the cache. */
  private warmColors(model: TModel) {
    model.entries.forEach(entry => this.colors.resolve(entry.color))
  }
}
