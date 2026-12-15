---
'@helvetia-design/core': minor
---

**line-chart**: New `ds-line-chart` component for time series and category data, with tooltip, legend, timeline and data table; `markers` shows the point markers always, on hover or never. It looks like the line chart in the Helvetia pattern library, including the legend box with its title and the shaded area under a hovered series.
**react**: `DsLineChart` also works in Next.js Server Components, where you can pass `data` and the other list props as plain arrays.
**tokens**: New chart tokens for the line chart, with values for the Orange Vacations brand.
**deps**: `@helvetia-design/core` now depends on `d3-array`, `d3-scale`, `d3-shape` and `d3-time`.
