# Charts

Chart components (`ds-line-chart` today, Area, Pie and Donut later). The decision to build on D3
modules and Stencil SVG is [ADR 0046](../../../../../docs/adr/0046-charts-use-d3-modules-with-stencil-svg.md).

## Structure

- `common/` holds the parts every chart reuses. It has no component, only helpers and functional
  components. Pure helpers (`chart.scales`, `chart.curves`, `chart.colors`, `chart.format`,
  `chart.ticks`, `chart.layout`, `chart.props`) have Vitest specs in `common/test/`. Functional
  components (`chart-axis`, `chart-legend`, `chart-tooltip`, `chart-timeline`) are tested through
  the chart that uses them. `chart.mixin.scss` holds the shared styles, parameterized by the
  component name (`@include chart.chart-vars(line-chart)`).
- `line-chart/` holds the component, its interfaces, host styles and tests.

## Patterns

- **Data in.** `data` is `[{ name, series: [{ name, value, min?, max? }] }]`, as a property or a
  JSON string attribute. `parseJsonProp` accepts both. Invalid JSON logs through the `Loggable`
  logger and renders an empty chart. A wrong shape (for example `{}` or a point without `name`)
  gets the same treatment. The same holds for `scheme`, `customColors`, `activeEntries`,
  `referenceLines`, `xAxisTicks`, `yAxisTicks` and `view`.
- **X scale.** `xScaleType` is `auto`, `time`, `linear` or `ordinal`. `auto` infers it from the
  values. ISO strings become dates only with `time`.
- **Round domains.** `roundDomains` is `'y'` (default), `true` or `false`. `'y'` rounds only the y axis, so an x axis of years 2010 to 2021 ends at 2021 at every width. `true` rounds both axes, as ngx-charts does. `false` keeps the raw data extent. A rounded axis ends on a round tick at or above the data maximum, because `buildYScale` and `buildXScale` round with the same tick count the axis draws. Attributes: `round-domains="y"`, `round-domains` or `round-domains="true"`, `round-domains="false"`. `resolveRoundDomains` maps the prop to the axes.
- **Series style.** Every series has a color, a marker shape and a dash pattern
  (`getSeriesStyle`). The marker changes per series, the color cycles at eight, the dash changes
  per cycle of eight. Custom colors replace the color only.
- **Colors.** The palette is `--_line-chart-color-1` to `-8`, with built-in fallbacks in
  `CHART_DEFAULT_COLORS`. `schemeType` `linear` and `quantile` map the y value domain to
  `scheme.domain` (or the resolved palette). The line is one userSpaceOnUse gradient
  (`getValueColorStops`), markers use the color of their own value, and the legend and tooltip use
  the color of the series maximum. A custom color keeps a solid line.
- **Named schemes.** `scheme` also takes `red`, `green`, `purple` or `tangerine`
  (`getNamedSchemePalette`). Series 1 to 5 use `--_line-chart-scheme-<family>-color-<n>`, series 6
  uses `--_line-chart-color-1`, and series 7 restarts the family with the next dash pattern (cycle
  of six, `getSeriesStyle(index, 6)`). Markers, legend, tooltip, data table and `schemeType` work as
  with the default palette. The family tokens contain colors below 3:1 on white, so these schemes
  are not WCAG 1.4.11 conformant for lines. Use them for brand material only. An unknown name logs a
  JSON parse message and falls back to the default palette.
- **Grid and legend.** Grid lines are horizontal only (`showGridLines` switches them). The legend
  rows are packed with no gap at the 24 px target height (the list items are `display: flex`, so the
  inline button adds no line-box space). The legend sits below by default, left-aligned, one entry per line, with no visible title unless
  `legendTitle` is set. The list keeps a translated accessible name. `legendPosition="right"` still
  works.
- **Size.** Without `view` the plot fills the container width and measures itself with a
  `ResizeObserver` (`@ListenToResize`). Height is `--line-chart-height`, and it is the height of the
  plot only. Legend, reset button and data table sit outside it. `view` fixes the plot size.
- **Language.** Strings come from `chart.i18n.ts` (all ten languages). Numbers and dates use `Intl`
  with `language-region` of the DS config. Formatter props override it.
- **Stencil keys.** Sibling `<g>` elements inside the SVG carry `key` props. Without them Stencil
  patches one `<g>` onto another, destroys the focused grid cell and drops keyboard focus.

## Accessibility

- The figure is named by `aria-label` or `aria-labelledby` on the host. Both are read once in
  `componentWillLoad` and removed from the host. Without either, `heading` names the figure and no
  warning fires. Without a name the figure says "Line chart" and a development build warns once.
- `heading` (element set by `headingLevel`, default `h2`) and `subheading` render in a header above
  the figure, outside it. Their typography and color come from `--ds-chart-heading-*` and
  `--ds-chart-subheading-*`.
- A visually hidden summary describes the chart through `aria-describedby`.
- Points are an ARIA `grid` inside the SVG: one row per series, one `gridcell` per point, one roving
  Tab stop. SVG is `role="none"`, every drawing layer is `aria-hidden`.
- Keyboard: arrows move along and across series, Home and End jump in a series, Ctrl+Home and
  Ctrl+End jump across series, PageUp and PageDown move ten points, Enter and Space emit
  `dsSelect`, Escape hides the tooltip. The Escape listener is a capturing document listener that
  does not stop propagation, so a surrounding modal still sees Escape.
- **X value in events and formatters.** `dsSelect.detail.name`, the tooltip context `name` and the
  series tooltip context `name` carry the x value as the consumer passed it, for example the ISO
  string. With `xScaleType` `time`, `date` carries the parsed `Date` next to it.
- Formatters (`tooltipFormatting`, `seriesTooltipFormatting`, `xAxisTickFormatting`,
  `yAxisTickFormatting`) run inside try/catch. A throw logs once and falls back to the default
  text. The result is coerced with `String(result ?? '')`.
- Focus ring is an SVG circle stroked with the focus token, drawn after the series. `box-shadow`
  focus does not render on SVG. It shows only for `:focus-visible`.
- The data table sits behind a "Show data table" toggle and is closed by default, so it is not in
  server-rendered output. `showDataTable` opens it from the start, also in server-rendered output.
- Legend entries, reset and the table toggle are at least 24 px. Data point hit areas are 24 px
  circles. The timeline thumbs have 24 px hit areas.

## Known gaps

- `gradient` is accepted and does nothing, as in ngx-charts.
- `ssr.mjs` does not list `ds-line-chart` yet. It comes with the SSR branch.
- The `--ds-chart-*` tokens belong to the token-engineer. Variables without a token resolve to the
  built-in fallbacks (colors) or to nothing.
