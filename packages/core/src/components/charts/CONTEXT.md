# Charts

Chart components (`ds-line-chart`, `ds-area-chart` and `ds-bar-chart` today, Pie and Donut later). The decision to build on D3
modules and Stencil SVG is [ADR 0057](../../../../../docs/adr/0057-charts-use-d3-modules-with-stencil-svg.md).

## Structure

- `common/` holds the parts every chart reuses. It has no component, only helpers and functional
  components. Pure helpers (`chart.scales`, `chart.curves`, `chart.colors`, `chart.format`,
  `chart.ticks`, `chart.layout`, `chart.props`) have Vitest specs in `common/test/`. Functional
  components (`chart-axis`, `chart-legend`, `chart-tooltip`, `chart-timeline`) are tested through
  the chart that uses them. `chart.mixin.scss` holds the shared styles, parameterized by the
  component name. `chart-vars` and `chart-styles` serve every chart. `chart-series-vars` and
  `chart-series-styles` serve the series charts (line and area): markers, crosshair, reference
  lines, hit area, timeline, reset and the reveal animation. `chart-line-vars` and
  `chart-line-styles` hold what only the line chart draws: line, range band, highlight area, line
  swatch and timeline lines. `chart-styles` takes the focus halo color as its second argument.
- Logic every chart needs also lives in `common/`: `chart.name` (accessible name), `chart.active`
  (active entries), `chart.tooltip-controller` (hide delay, pointer move per frame, anchor
  following), `chart.metrics` (CSS variables and plot size), `chart.metrics-controller` (probe
  refresh on load, resize and font load, label fitting, tooltip placement), `chart.model`
  (`buildValueAxis`, `sameInput`, `pickAxisInput`, `pickTextMetrics`, and the axis layout helpers
  `getAxisTextSizes`, `getRoughPlotHeight`, `getXTickHeight`, `getAxisLabelOffsets`), `chart.bars` (bar rectangle and path),
  `chart-header` and `chart-data-table`. Shared functional components take the BEM block as a prop
  (`block="ds-bar-chart"`).
- The frame and the wiring around the plot are shared too, so a new chart is mostly its plot:
  `chart-frame` (`ChartFrame`: header, figure, summary, hint, legend, data table, tooltip;
  `ChartPlot`: plot wrapper and SVG), `chart-axes` (both axes), `chart-cell-grid` (the
  `role="grid"` wrapper), `chart.inputs` (parsers for `view`, `scheme`, `customColors`,
  `activeEntries`, and the duplicate-name warning), `chart.grid-nav` (`getNextCell`, the next cell
  for a key over one or several rows), `chart.focus` (tab stop, focus ring, focus restore,
  `handleGridKey`), `chart.active-controller` (who holds a highlight: pointer, keyboard or
  `activeEntries`), `chart.table-controller` (data table open and scroll state), `chart.fonts`
  (font load subscription), `chart.css` (`createColorResolver`) and `chart.name`
  (`resolveChartName`, `getAxisName`, `createNameWarning`).
- `chart.controller` (`ChartController`) ties these together for every chart: ids, metrics, colors,
  highlight, data table, tooltip timers, accessible name, the memoized model, the swatch size, the
  shared prop parsers, and the bodies of the lifecycle hooks and `@Listen` methods. The component
  creates it with `this` as its host (`ChartHost`: the props, state and events it reads and writes)
  and calls it from its hooks, watchers and listeners. `chart-shell` (`ChartShell`) renders frame,
  legend, tooltip and plot from the controller; the chart passes the SVG content as children.
  Props, `@State`, `@Event`, lifecycle hooks, `@Watch` and `@Listen` methods stay on each
  component: Stencil reads them per component for the docs and the wrappers, so the declarations
  stay duplicated and their bodies delegate.
- The series charts (line and area) share more: `chart.series-controller`
  (`SeriesChartController`, a `ChartController` with series data, reference lines and ticks, the
  model input, pointer hit test, point grid keyboard and focus, timeline and the texts),
  `chart-series-view` (`ChartSeriesView`: the whole chart below the `Host`; the chart passes the
  paths of one series and, for the line chart, its extra gradients and markers), `chart.series-model`
  (`buildSeriesModel`: layout, scales, ticks, columns, grid rows, lookup, legend entries, value color
  and timeline geometry, everything except the series paths; the chart passes the path builder of
  its small timeline series), `chart.timeline-controller` (`ChartTimelineController`: drag, keys,
  track tap, reset, delayed range announcement; the brush stays component state), `chart.pointer`
  (`hitTestSeries`, `isHeadingToTooltip`, `resolvePointerHover`), `chart.series-text` (cell names
  and their cache, summary, x value names, reference line texts, tooltip and data table content),
  `chart-series-grid` (`ChartSeriesGrid`, `ChartSeriesFocusRing`, roving tab stop and nearest cell)
  and `chart-series-overlay` (reference lines, crosshair with hover markers, hit area, reset button,
  live region). The Page Objects share `DsSeriesChart` (`series-chart.po.ts`).
- `line-chart/`, `area-chart/` and `bar-chart/` hold the component, its interfaces, its model, host styles and
  tests. The model (`line-chart.model.ts`, `area-chart.model.ts`, `bar-chart.model.ts`) is a pure function with a Vitest
  spec.

## Patterns

- **Data in.** `data` is `[{ name, series: [{ name, value, min?, max? }] }]`, as a property or a
  JSON string attribute. `parseJsonProp` accepts both. Invalid JSON logs through the `Loggable`
  logger and renders an empty chart. A wrong shape (for example `{}` or a point without `name`)
  gets the same treatment. The same holds for `scheme`, `customColors`, `activeEntries`,
  `referenceLines`, `xAxisTicks`, `yAxisTicks` and `view`.
- **X scale.** `xScaleType` is `auto`, `time`, `linear` or `ordinal`. `auto` infers it from the
  values. ISO strings become dates only with `time`.
- **Round domains.** `roundDomains` is `'y'` (default), `true` or `false`. `'y'` rounds only the y axis, so an x axis of years 2010 to 2021 ends at 2021 at every width. `true` rounds both axes, as ngx-charts does. `false` keeps the raw data extent. A rounded axis ends on a round tick at or above the data maximum, because `buildYScale` and `buildXScale` round with the same tick count the axis draws. Attributes: `round-domains="y"`, `round-domains` or `round-domains="true"`, `round-domains="false"`. `resolveRoundDomains` maps the prop to the axes.
- **Duplicate series names.** Rows, markers, tooltip and data table are keyed by series index, so
  two series with one name render their own values. `customColors`, `activeEntries` and the events
  address a name, so such series share color, highlight and events. A change of `data` with a
  duplicate name logs a warning.
- **Series style.** Every series has a color, a marker shape and a dash pattern
  (`getSeriesStyle`). The marker changes per series. The color cycles at eight, or at the length
  of an ordinal `scheme`, and the dash changes each time the colors repeat. Custom colors replace
  the color only. `markers` (`always` by default, `hover`, `none`) only decides where markers are
  drawn; the legend and tooltip swatches always show them.
- **Colors.** The palette is `--_line-chart-color-1` to `-8`, with built-in fallbacks in
  `CHART_DEFAULT_COLORS`. `scheme` also takes a preset name (`green`, `purple`, `yellow`, `red`,
  `CHART_SCHEME_PRESETS`): the color families of the Helvetia chart guideline as fixed hex values.
  Their light colors stay below 3:1 on white (WCAG 1.4.11), so the default palette stays the eight
  dark colors and the docs tell consumers to pair a preset with labels, legend and data table. `schemeType` `linear` and `quantile` map the y value domain to
  `scheme.domain` (or the resolved palette). The line is one userSpaceOnUse gradient
  (`getValueColorStops`), markers use the color of their own value, and the legend and tooltip use
  the color of the series maximum. A custom color keeps a solid line.
- **Highlight.** The active series draws its line 1.5 times as thick and fills the area down to the plot
  bottom with its color, fading to transparent (`--line-chart-highlight-opacity`, like the
  ngx-charts line highlight). The area is decorative and has no fill in forced colors. The inactive opacity token
  `--line-chart-inactive-opacity` is `Opacity.Full` on purpose, so the highlight is the thicker
  line and nothing dims. A consumer may lower it. Then the consumer owns the contrast of the dimmed
  lines (WCAG 1.4.11, 3:1 on the chart background).
- **Line colors.** The charts follow the Helvetia chart guideline: grid lines (1px), axis lines (2px,
  `Chart.AxisLine.*`) and tick marks use `Border.Color.Primary`. Every tick label has a 4 unit tick
  mark. `ChartAxisLines` draws the two axis lines after the data, so a bar or an area does not cover
  them. A hidden axis loses its line and its tick marks. The series line is 3px (`Chart.Line.Width`),
  the marker outline is half of it. Reference
  line and crosshair use `Border.Color.GreyDarker` (Global Grey.5, 4.67:1 on white). The reference label has the tick text
  color. The timeline selection border and the chart button border use `Border.Color.PrimaryActive`.
- **Grid and legend.** Grid lines are horizontal only (`showGridLines` switches them). Legend
  entries are 24 px targets, separated by `--line-chart-legend-row-gap` (the list items are
  `display: flex`, so the inline button adds no line-box space). The legend has no background and
  its entries are stacked in a column, as in the guideline. It sits below by default.
  `legendPosition="right"` gives it a column of 2/12 of the host width, and the plot
  shrinks by that width, also with `view`. The title is a translated "Legend" unless `legendTitle`
  is set; `legend-title=""` hides it. Long names end with an ellipsis; the button keeps the full
  name as its accessible name and `title`, and keyboard focus shows it in full. On touch viewports
  (the `touch` breakpoint mixin) names wrap and entries and chart buttons are
  `--ds-chart-target-size-touch` (48 px) high, because touch has no hover title.
- **Size.** Without `view` the plot fills the container width and measures itself with a
  `ResizeObserver` (`@ListenToResize`). Height is `--line-chart-height`, and it is the height of the
  plot only. Legend, reset button and data table sit outside it. `view` fixes the host width and the plot
  height. The plot width is measured too, so a right legend narrows the plot instead of scaling it.
  The server cannot measure, so server-rendered output without `view` draws the 600x400 default
  until hydration. The SSR visual test compares the server markup only for variants with `view`.
- **Value format.** One value format serves the grid cell names (including range parts), the data
  table and the tooltip: `formatTooltipValue`. `yAxisTickFormatting` shapes the axis ticks only, so
  a tick formatter may abbreviate while the exact value stays available to assistive technology.
- **Narrow charts.** Below `CHART_NARROW_WIDTH` (360 user units) the series charts drop most of
  the left margin and, without explicit `xAxisTicks`, thin the x ticks to fit the widest label
  before they rotate them.
- **Empty plot.** Without columns the series charts draw the translated "No data" in the middle of
  the plot (`ChartEmpty`, `aria-hidden`; the summary already says it).
- **Hover markers** sit on a ring in `--*-marker-bg`, so a marker stays visible on an area or line
  of its own color.
- **Measuring.** `measure()` runs in a Stencil `readTask`. Setting `measured`
  inside `componentDidLoad` or `componentDidRender` made Stencil re-render and warn.
- **Memoized model.** `render()` rebuilds the model only when an input changes (shallow compare of
  the model input). A consumer formatter that reads outside state no longer re-formats on a bare
  re-render. It re-formats when the formatter function or another input changes.
- **Time zone.** Time ticks, tick labels, timeline labels and the dates in tooltip and table use the
  runtime time zone. Server-rendered output can change after hydration when the zones differ.
  Date-only strings (`YYYY-MM-DD`) stay on the same day. Timestamps can shift. A `timeZone` prop does
  not exist.
- **Structured props.** `data`, `view`, `scheme`, `customColors`, `activeEntries`, `referenceLines`,
  `xAxisTicks` and `yAxisTicks` accept the value or its JSON string. The rule is in
  `docs/STYLE_GUIDE.md`.
- **Language.** Strings come from `chart.i18n.ts` (all ten languages). Numbers and dates use `Intl`
  with `language-region` of the DS config. Formatter props override it.
- **Stencil keys.** Sibling `<g>` elements inside the SVG carry `key` props. Without them Stencil
  patches one `<g>` onto another, destroys the focused grid cell and drops keyboard focus.

## Bar chart

- **Data in.** `data` is `[{ name, value }]`, one bar per item, or `[{ name, series: [{ name, value }] }]`,
  as a property or a JSON string. `isBarItemList` and `isBarSeriesList` check the shape. In series
  data the outer name is the series and the inner name is the category. An item list becomes one
  series internally and keeps one category per item, so two items with one name keep their own bar.
- **Variant.** With series data `variant` is `grouped` (default, the bars of a category side by
  side) or `stacked` (positive values stack up from zero, negative values down). Only the outer
  bar of a stack gets the rounded value end.
- **Orientation.** `orientation` is `vertical` (default) or `horizontal`. It swaps the category
  axis and the value axis. `xAxis`, `yAxis`, `xAxisLabel` and the tick props keep their screen
  meaning, so with horizontal bars the x axis is the value axis.
- **Value axis.** It always includes zero and is clamped. `autoScale` does not exist. `scaleMax`
  sets the end, `roundDomains` rounds it to a tick. Negative values grow to the other side of the
  zero line. With data labels and a negative value, the value range starts one label in from the
  plot edge, so the label of the lowest bar does not cover its category label.
- **Band scale.** `buildBandScale` takes a count, not names, so two bars with one name keep their
  own band. The bars of a category take `--bar-chart-bar-ratio` of the band (two thirds, as in the
  guideline) and stay centered. The ratio is a CSS custom property without a token, because no
  token layer holds a unitless ratio. `--bar-chart-bar-max-size` is unset by default; a consumer
  sets it to cap the thickness.
- **Bar shape.** `getBarPath` rounds only the value end with `--bar-chart-bar-radius`.
- **Colors.** One palette color per series, in data order, so the bars of an item list share the
  first color. `scheme` replaces the palette. `customColors` matches the category name first, then
  the series name, so a consumer can make one bar stand out. With series data and no legend a
  development build warns, because the series then differ by color only.
- **Data labels.** The label sits inside the bar at its value end, bold, and rotated in vertical
  bars. `pickTextTone` (`chart.contrast`) picks white or navy, whichever reaches 4.5:1 on the
  resolved fill. A label that does not fit, or whose bar fill gives neither tone 4.5:1, sits past
  the bar end. The layout reserves room at the plot edge only for labels that end up outside.
- **Legend.** One entry per series with a round dot swatch. An item list has one series and no
  legend entries. It sits below by default.
- **Highlight.** The active bar gets a stroke in the tick color. With series data the highlight is
  per series: every bar of the active series is active. Bars outside `activeEntries` are
  inactive. The stroke exists only on the active bar, because a transparent stroke would enlarge
  the bounding box of every bar.
- **Pointer target.** The whole category band is the target, at least 24 units wide, so a short bar
  is as easy to hit as a long one. `getBarAt` picks the bar inside the band from the pointer
  position: the nearest bar of a group, or the segment of a stack under the pointer. Known gap:
  the bars of a group with many series on a narrow chart are thinner than 24 units (WCAG 2.5.8).
  The keyboard and the data table reach every bar.
- **Accessibility.** The bars are an ARIA `grid` with one row per series and one `gridcell` per bar.
  With series data each row has a `rowheader` with the series name. ArrowLeft and ArrowRight move to the next or previous bar of the series, ArrowUp and ArrowDown
  change the series (`getNearestBarCell` keeps the category when a series has no value there). Home and End jump,
  PageUp and PageDown move ten bars. The focus ring is two rects (ring and halo) around the bar.
- **Budget.** The chart warns above 50 bars. The number is an assumption, not a
  measurement.

## Area chart

- **Data in.** The data shape and nearly all props and events of `ds-line-chart`. The API delta:
  `markers` is `hover` (default) or `none`, `rangeFillOpacity`
  does not exist, and `min` and `max` of a point are ignored (the model drops them, so they reach
  neither the y domain nor the texts). `baseValue`, `gradient`, `showXAxisLabel`, `showYAxisLabel`
  and `showRefLines` of ngx-charts are not taken: a label shows when it is set, reference lines
  show when they are set.
- **Geometry.** A d3-shape area per series. The upper edge is the value, the baseline is zero
  clamped to the plot: the plot bottom for positive data, the zero line when the data crosses
  zero (also with `autoScale`), the plot top when every value is negative. A point without a value splits the
  area. The timeline draws small closed areas from its own zero line.
- **Draw order.** Data order, later series on top. The chart does not reorder by size. A small
  series drawn before a larger one is nearly hidden, so the docs say to put the largest series
  first. Stacked and normalized areas do not exist.
- **Opacity.** The areas are opaque, as in the guideline: `--area-chart-area-opacity`
  (`Chart.Area.Opacity`, 1) is applied as `fill-opacity`, so the focus ring is not dimmed. An area
  in front hides the ones behind it where they overlap. The active series gets an outline in the
  tick color (`--area-chart-active-line-width`). Inactive series multiply the area opacity by
  `--area-chart-inactive-opacity`, which is 1 by default, so nothing dims. A consumer who lowers it owns the
  contrast of the dimmed areas (WCAG 1.4.11).
- **Colors.** The palette, `scheme`, `customColors` and `schemeType` work as in the line chart.
  With `linear` or `quantile` the area is filled with the vertical value gradient.
- **Legend and tooltip** use the round dot swatch of the bar chart. Hover markers use the series
  marker shape.
- **Pointer.** The hit test looks at every series in the hovered column, also one under a larger
  area, so the point of a small series stays reachable.
- **Forced colors.** The area keeps its fill and gets a `CanvasText` outline, because the fill is
  the data. The active area gets a `Highlight` outline.

## Accessibility

- The figure is named by `aria-label` or `aria-labelledby` on the host. Both are read once in
  `componentWillLoad` and removed from the host. Without either, `heading` names the figure and no
  warning fires. Without a name the figure says "Line chart", "Area chart" or "Bar chart" and the chart warns
  once.
- `heading` (element set by `headingLevel`, default `h2`) and `subheading` render in a header above
  the figure, outside it. Their typography and color come from `--ds-chart-heading-*` and
  `--ds-chart-subheading-*`.
- A visually hidden summary describes the chart through `aria-describedby`.
- Points are an ARIA `grid` inside the SVG with one roving Tab stop. SVG is `role="none"`, every
  drawing layer is `aria-hidden`. The line chart has one row per series and one `gridcell` per
  point. The bar chart has one row (see Bar chart).
- Line chart keyboard: arrows move along and across series, Home and End jump in a series, Ctrl+Home and
  Ctrl+End jump across series, PageUp and PageDown move ten points, Enter and Space emit
  `dsSelect`, Escape hides the tooltip. The Escape listener is a capturing document listener that
  does not stop propagation, so a surrounding modal still sees Escape.
- **Activation.** `dsActivate` and `dsDeactivate` fire for keyboard focus on a point, pointer hover
  within the point radius in the line chart or over the band in the bar chart (also with
  `tooltipDisabled`), and legend hover or focus. A pointer leave
  never drops a series that keyboard focus or `activeEntries` keeps active.
- **X value in events and formatters.** `dsSelect.detail.name`, the tooltip context `name` and the
  series tooltip context `name` carry the x value as the consumer passed it, for example the ISO
  string. With `xScaleType` `time`, `date` carries the parsed `Date` next to it.
- Formatters (`tooltipFormatting`, `seriesTooltipFormatting`, `xAxisTickFormatting`,
  `yAxisTickFormatting`) run inside try/catch. A throw logs once and falls back to the default
  text. The result is coerced with `String(result ?? '')`.
- Focus ring is an SVG circle stroked with the focus token, drawn after the series. `box-shadow`
  focus does not render on SVG. It shows only for `:focus-visible`. A timeline thumb gets a ring
  and a halo rect (`__focus-ring`, `__focus-ring-halo`) around the handle, because the focus color
  does not contrast with the handle itself. Forced colors use `Highlight` for the ring and `Canvas`
  for the halo.
- The data table sits behind a "Data table" toggle and is closed by default, so it is not in
  server-rendered output. `showDataTable` opens it from the start, also in server-rendered output.
- Legend entries, reset and the table toggle are at least 24 px, and 48 px high on touch viewports. Data point hit areas are 24 px
  circles. The timeline thumbs have 24 px hit areas.

## Known gaps

- A brand or theme switch (`data-theme`) and a custom property changed at runtime take effect after
  the next resize. No core component observes theme changes. `spinner.tsx` documents the same limit.
- Tested budget: 5000 points in total (5 series of 1000). Measured 2026-12-10 in Chrome: first render
  about 100 ms, hover and timeline drag within two frames. At 5 series of 5000 points a drag frame
  takes about 170 ms, because every grid cell re-renders. The chart warns above the budget.
  Thinning grid cells would change which points a keyboard user reaches, so it is not done.
- `ssr.mjs` does not list `ds-line-chart`, `ds-area-chart` or `ds-bar-chart` yet. It comes with the SSR branch.
- Bar chart: `Chart.Bar.Radius` is 4 px, the pattern library draws 5 px, and no radius token has that value.
- A brand file without `--ds-chart-color-*` gets the built-in colors (`CHART_DEFAULT_COLORS`).
