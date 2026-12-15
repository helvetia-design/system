# 46. Charts use D3 modules and Stencil SVG

Package: `packages/core`

Date: 2026-12-08

## Status

Accepted

## Context

Consumer applications use `@swimlane/ngx-charts`. The design system needs charts that replace it,
starting with `ds-line-chart`. A chart needs scales, tick generation, path generators and a time
axis. Core's `CONTEXT.md` says "No external dependencies", and ADR 0001 calls that constraint soft.
SSR, the wrapper generators, Storybook and the Playwright mount are wired to core, and all packages
release in lockstep, so a separate package is not an option.

## Decision

- **D3 modules as pure functions, SVG from Stencil JSX.** `d3-shape` (line and area paths, curves),
  `d3-scale` (linear, time, point, ordinal, quantile scales), `d3-array` (`bisector`) and `d3-time`
  (time ticks and floors). No full chart library, no DOM from D3.
- **Pinned exactly:** `d3-shape@3.2.1`, `d3-scale@4.0.3`, `d3-array@3.2.5`, `d3-time@3.1.1`, with
  their `@types` packages as dev dependencies.
- **No `d3-brush`.** The timeline is an own brush with two slider thumbs, because `d3-brush` has no
  keyboard or ARIA support.
- **Tooltip positioned with `@floating-ui/dom`**, which core already ships. The chart renders its own
  tooltip and does not reuse `ds-tooltip`, because the tooltip text must also be the accessible name
  of the data point.
- **Shared parts in `components/charts/common/`.** Axes, legend, tooltip, timeline, color, format,
  tick and scale helpers live there, so Area, Pie and Donut can reuse them. The folder holds no
  component, so it has no `.tsx` with a `@Component` decorator.
- **Second chart: `ds-bar-chart` (2026-12-15).** It adds no dependency. The band scale is
  `scaleBand` from `d3-scale`, the bar path is hand-written. Logic both charts need (accessible
  name, active entries, tooltip controller, metrics, value axis, header, data table) moved from the
  line chart into `common/`, and the shared functional components take the BEM block as a prop.
- **Palette fallbacks.** Series colors read `--ds-chart-color-1` to `--ds-chart-color-8`. Without
  those tokens the chart falls back to eight built-in colors.

## Consequences

- Core gains four runtime dependencies. Measured on the production build of 2026-12-10: the
  minified custom element `components/ds-line-chart.js` is 158 kB raw and 43 kB gzip, the lazy
  entry `dist/esm/ds-line-chart.entry.js` is 271 kB raw and 62 kB gzip. Both include the 31 kB of
  minified host CSS. Shared core chunks (Stencil runtime, floating-ui) come on top.
- The chunk also ships `d3-format` (through `scaleLinear` tick formatting) and `d3-time-format`
  (through the construction of `scaleTime`), plus `d3-interpolate` and `d3-color` (through
  `scaleLinear` and the value color scales). Dropping them needs a replacement for the linear and
  the time scale, which is a separate change.
- Dates, numbers and ordinal values drive three scale types, so `data` handling differs per type.
- D3 reads no CSS, so colors that come from tokens are resolved in the component with
  `getComputedStyle` when D3 must interpolate them (`schemeType` `linear` and `quantile`).
- Server rendering draws the chart at `view` or 600 by 400, and text widths are estimates until the
  component hydrates.
