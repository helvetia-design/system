import type { DsLanguage } from '@global'
import { ChartController, type ChartControllerOptions, type ChartHost } from './chart.controller'
import { resolvePx } from './chart.css'
import { readGridCell } from './chart.focus'
import { fillTemplate } from './chart.i18n'
import type { ChartReferenceLine, ChartSelectDetail, ChartSeries, ChartXValue } from './chart.interfaces'
import { getMarkerExtent } from './chart.markers'
import { pickAxisInput, type ChartAxisInputKey } from './chart.model'
import { hitTestSeries, resolvePointerHover, type SeriesHover } from './chart.pointer'
import { isNumberList, isReferenceLineList, isSeriesList, isXTickList, parseJsonProp } from './chart.props'
import {
  ChartCellNameCache,
  dateDetail,
  formatTimelineValue,
  getSeriesSummary,
  getSeriesTableContent,
  getSeriesTooltipContent,
  type SeriesTextContext,
} from './chart.series-text'
import {
  hasValue,
  rawNameOf,
  type GridCell,
  type GridRow,
  type SeriesModel,
  type SeriesModelInput,
} from './chart.series-model'
import { ChartTimelineController } from './chart.timeline-controller'
import { getNextSeriesCell, staysInRow, type SeriesFocusCell } from './chart-series-grid'
import type { ChartDataTableContent } from './chart-data-table'
import type { TimelineSelection } from './chart-timeline'
import type { ChartTooltipContent } from './chart-tooltip'

/** Radius of the 24 px hit circle around a point. */
export const SERIES_POINT_RADIUS = 12
export const SERIES_TIMELINE_HIT_SIZE = 24
const RING_MIN_RADIUS = 10.5
const RING_CLEARANCE = 4
// ds-token-check: intentional — fallbacks for the server, where a custom property does not resolve
const MARKER_SIZE_FALLBACK = 8
const TIMELINE_HEIGHT_FALLBACK = 48
const POINT_BUDGET = 5000

type SeriesModelProps =
  | ChartAxisInputKey
  | 'xScaleType'
  | 'timeline'
  | 'autoScale'
  | 'yScaleMin'
  | 'yScaleMax'
  | 'xScaleMin'
  | 'xScaleMax'
  | 'schemeType'
  | 'curve'

/** The props, state and events of a series chart (line, area) that its controller reads and writes. */
export interface SeriesChartHost
  extends
    ChartHost<SeriesHover>,
    Readonly<Pick<SeriesModelInput, SeriesModelProps>>,
    Readonly<Pick<SeriesTextContext, 'tooltipFormatting' | 'seriesTooltipFormatting'>> {
  readonly data: ChartSeries[] | string
  readonly referenceLines?: ChartReferenceLine[] | string
  readonly xAxisTicks?: ChartXValue[] | string
  readonly yAxisTicks?: number[] | string
  readonly showRefLabels: boolean
  readonly showGridLines: boolean
  readonly markers: string
  dsSelectEventEmitter: { emit: (detail: ChartSelectDetail) => unknown }
  parsedResults: ChartSeries[]
  parsedReferenceLines: ChartReferenceLine[]
  parsedXTicks?: ChartXValue[]
  parsedYTicks?: number[]
  brush?: TimelineSelection
  liveMessage: string
  focusCell?: SeriesFocusCell
}

export interface SeriesChartOptions<TModel extends SeriesModel> extends Omit<
  ChartControllerOptions,
  'readProbes' | 'cellAnchor'
> {
  /** Builds the chart model, the series model plus the paths only this chart draws. */
  build: (input: SeriesModelInput) => TModel
  summaryTemplate: (language: DsLanguage, count: number) => string
}

const sameXBound = (a?: ChartXValue, b?: ChartXValue): boolean =>
  a === b || (a instanceof Date && b instanceof Date && a.getTime() === b.getTime())

/**
 * Everything the line and the area chart share beyond `ChartController`: series data and its props, the timeline,
 * the pointer hit test, the point grid with its keyboard, and the texts of summary, tooltip and data table.
 */
export class SeriesChartController<TModel extends SeriesModel> extends ChartController<TModel, SeriesHover> {
  declare readonly host: SeriesChartHost
  svgEl?: SVGElement
  markerSize = MARKER_SIZE_FALLBACK
  readonly timeline: ChartTimelineController
  private timelineHeight = TIMELINE_HEIGHT_FALLBACK
  private readonly cellNames = new ChartCellNameCache()

  constructor(
    host: SeriesChartHost,
    private readonly series: SeriesChartOptions<TModel>,
  ) {
    super(host, series)
    this.swatch = { ...this.swatch, marker: MARKER_SIZE_FALLBACK }
    this.timeline = new ChartTimelineController({
      model: () => this.model,
      svg: () => this.svgEl,
      brush: () => this.host.brush,
      setBrush: brush => (this.host.brush = brush),
      rangeMessage: (from, to, model) =>
        fillTemplate(this.strings.showingRange, {
          from: formatTimelineValue(from, model, this.locale),
          to: formatTimelineValue(to, model, this.locale),
        }),
      announce: message => (this.host.liveMessage = message),
    })
  }

  parseResults() {
    this.host.brush = undefined
    const results = this.parseData<ChartSeries>(this.host.data, 'series', isSeriesList)
    this.host.parsedResults = results
    const points = results.reduce((sum, result) => sum + result.series.length, 0)
    if (points > POINT_BUDGET) {
      console.warn(
        `[${this.block}] "data" has ${points} points. Above ${POINT_BUDGET} points, hover and timeline drag get slow.`,
      )
    }
  }

  parseReferenceLines() {
    this.host.parsedReferenceLines = parseJsonProp<ChartReferenceLine[]>(
      this.host.referenceLines,
      'referenceLines',
      [],
      this.log,
      isReferenceLineList,
    )
  }

  parseXTicks() {
    this.host.parsedXTicks = parseJsonProp<ChartXValue[] | undefined>(
      this.host.xAxisTicks,
      'xAxisTicks',
      undefined,
      this.log,
      isXTickList,
    )
  }

  parseYTicks() {
    this.host.parsedYTicks = parseJsonProp<number[] | undefined>(
      this.host.yAxisTicks,
      'yAxisTicks',
      undefined,
      this.log,
      isNumberList,
    )
  }

  /** A change of the x domain drops the timeline selection and the hover. */
  resetRange() {
    this.host.brush = undefined
    this.clearHover()
  }

  /** `resetRange` for a new x bound, skipped when a `Date` bound keeps its time. */
  xBoundChanged(next?: ChartXValue, previous?: ChartXValue) {
    if (!sameXBound(next, previous)) this.resetRange()
  }

  override willLoad() {
    this.parseResults()
    this.parseReferenceLines()
    this.parseXTicks()
    this.parseYTicks()
    super.willLoad()
  }

  override didRender() {
    super.didRender()
    this.timeline.afterRender(this.host.el.shadowRoot, this.block)
  }

  override disconnect() {
    super.disconnect()
    this.timeline.destroy()
  }

  handlePointerMove = (event: PointerEvent) => {
    if (!this.model) return
    this.tooltip.queueMove(event.clientX, event.clientY, (clientX, clientY) => this.applyPointer(clientX, clientY))
  }

  handleClick = (event: PointerEvent) => {
    if (this.model) {
      this.tooltip.dropMove()
      this.applyPointer(event.clientX, event.clientY)
    }
    const model = this.model
    const hit = hitTestSeries(model, this.svgEl, event.clientX, event.clientY, SERIES_POINT_RADIUS)
    if (!model || hit?.point === undefined) return
    const column = model.columns[hit.column]
    const item = model.lookup[hit.point]?.get(column.key)
    if (!hasValue(item)) return
    this.host.dsSelectEventEmitter.emit({
      source: 'point',
      series: model.entries[hit.point].name,
      name: rawNameOf(item),
      ...dateDetail(model, item.name),
      value: item.value,
    })
  }

  handleCellFocus = (row: GridRow, cellIndex: number, event: FocusEvent) => {
    const cell = row.cells[cellIndex]
    if (!this.model || !cell) return
    this.host.focusCell = { rowIndex: row.rowIndex, key: cell.key, index: cellIndex }
    const target = this.focusCell(event, { name: row.series })
    if (this.host.tooltipDisabled) return
    const rect = target.getBoundingClientRect()
    this.host.hover = {
      column: cell.columnIndex,
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2,
      nearest: row.rowIndex,
      cell: target,
      radius: this.ringRadius(row.rowIndex) * (rect.width / (2 * SERIES_POINT_RADIUS)),
    }
  }

  handleCellBlur = (row: GridRow, event: FocusEvent) => this.blurCell(!staysInRow(row, event))

  handleGridKeyDown = (event: KeyboardEvent) => {
    const model = this.model
    const position = readGridCell(event)
    const row = position && model?.rows[position.row]
    const cell = position && row?.cells[position.cell]
    if (!model || !position || !row || !cell) return
    this.handleGridKey(
      event,
      () =>
        this.host.dsSelectEventEmitter.emit({
          source: 'point',
          series: row.series,
          name: rawNameOf(cell.item),
          ...dateDetail(model, cell.item.name),
          value: cell.item.value as number,
        }),
      key => getNextSeriesCell(model, row, position.cell, key, event.ctrlKey),
    )
  }

  /** Radius of the focus ring of a series: clear of its marker, at least the hit circle. */
  ringRadius = (rowIndex: number): number => {
    const entry = this.model?.entries[rowIndex]
    const extent = entry ? getMarkerExtent(entry.marker, this.markerSize) : this.markerSize
    return Math.max(RING_MIN_RADIUS, extent + RING_CLEARANCE)
  }

  getModel(): TModel {
    const host = this.host
    return this.memoModel(
      {
        ...this.getBaseModelInput(),
        ...pickAxisInput(host),
        results: host.parsedResults,
        xScaleType: host.xScaleType,
        timeline: host.timeline,
        timelineHeight: this.timelineHeight,
        referenceLines: host.parsedReferenceLines,
        autoScale: host.autoScale,
        yScaleMin: host.yScaleMin,
        yScaleMax: host.yScaleMax,
        xScaleMin: host.xScaleMin,
        xScaleMax: host.xScaleMax,
        xTicks: host.parsedXTicks,
        yTicks: host.parsedYTicks,
        brush: host.brush,
        resolvedSchemeColors: this.metrics.metrics.palette,
        schemeType: host.schemeType,
        curve: host.curve,
        gradientId: `${this.tooltipId}-value-gradient`,
        log: this.log,
      },
      this.series.build,
    )
  }

  getTextContext(model: TModel): SeriesTextContext {
    const host = this.host
    return {
      model,
      language: host.language,
      locale: this.locale,
      tryFormat: this.tryFormat,
      resolveColor: color => this.colors.resolve(color),
      referenceLines: host.parsedReferenceLines,
      xAxisLabel: host.xAxisLabel,
      yAxisLabel: host.yAxisLabel,
      tooltipFormatting: host.tooltipFormatting,
      seriesTooltipFormatting: host.seriesTooltipFormatting,
    }
  }

  getSummary(text: SeriesTextContext): string {
    return getSeriesSummary(text, this.series.summaryTemplate(this.host.language, text.model.results.length))
  }

  getTooltipContent(text: SeriesTextContext): ChartTooltipContent | undefined {
    const { hover, tooltipDisabled, tooltipDismissed } = this.host
    return hover && !tooltipDisabled && !tooltipDismissed ? getSeriesTooltipContent(text, hover) : undefined
  }

  getTableContent(text: SeriesTextContext, chartName: string): ChartDataTableContent {
    return getSeriesTableContent(text, chartName)
  }

  /** Names the grid cells. The names stay cached until the data, the language or a formatter changes. */
  getCellNamer(text: SeriesTextContext): (row: GridRow, cell: GridCell) => string {
    const host = this.host
    this.cellNames.refresh([
      host.parsedResults,
      host.language,
      host.region,
      host.xScaleType,
      host.tooltipFormatting,
      text.model.timeClock,
    ])
    return (row, cell) => this.cellNames.get(text, row, cell)
  }

  /** Reads the timeline height, the marker size and the swatch size. Returns true when one of them changed. */
  protected override readProbes(): boolean {
    const el = this.host.el
    const timelineHeight = resolvePx(el, `--_${this.options.name}-timeline-height`, TIMELINE_HEIGHT_FALLBACK)
    const timelineChanged = timelineHeight !== this.timelineHeight
    this.timelineHeight = timelineHeight
    this.markerSize = resolvePx(el, `--_${this.options.name}-marker-size`, MARKER_SIZE_FALLBACK)
    const swatchChanged = this.updateSwatch(this.markerSize)
    return timelineChanged || swatchChanged
  }

  private applyPointer(clientX: number, clientY: number) {
    const hit = hitTestSeries(this.model, this.svgEl, clientX, clientY, SERIES_POINT_RADIUS)
    if (!hit) return
    const name = this.model?.entries[hit.point ?? -1]?.name
    this.activeEntries.setPointer(name === undefined ? undefined : { name })
    const host = this.host
    if (host.tooltipDisabled) return
    const previous = host.hover
    if (host.tooltipDismissed && previous?.column !== hit.column) host.tooltipDismissed = false
    const next = resolvePointerHover(previous, hit, clientX, clientY, this.tooltipEl)
    if (next === 'keep') return
    if (next === 'follow' && previous) {
      previous.clientY = clientY
      if (this.tooltipEl && !this.tooltipEl.hidden) {
        this.metrics.placeTooltip(this.tooltipEl, previous.clientX, clientY)
      }
      return
    }
    if (typeof next === 'object') host.hover = next
  }
}
