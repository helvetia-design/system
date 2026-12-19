---
'@helvetia-design/core': minor
---

**area-chart**: ⭐ New `ds-area-chart` component for filled, overlapping series, with tooltip, legend, timeline and data table.
**bar-chart**: Series data draws grouped or stacked bars (`variant`), and the data labels sit inside the bars.
**core**: Bar, line and area chart follow the Helvetia chart guideline: navy grid lines and axis lines, a legend without a box, and `scheme` takes the color families `green`, `purple`, `yellow` and `red`.
**react**: `DsAreaChart` also works in Next.js Server Components, where you can pass `data` and the other list props as plain arrays.
**playwright**: New `DsAreaChart` page object.
**tokens**: New `--ds-chart-target-size-touch` token sets the touch target height of chart legends and buttons.
**core**: Line and bar charts get taller legend entries with full names on touch screens, and hover markers stay visible on their own color.
**core**: Line charts keep more plot width on narrow screens, show "No data" when empty, and Escape also removes the hover highlight.
