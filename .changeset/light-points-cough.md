---
'@helvetia-design/core': minor
---

**core**: Deprecated container values still work and warn once: navbar, footer and drawer `container` and sheet `containerSize` `default`/`fluid`/`compact` (use `page`/`narrow`/`full`), plus `.is-compact` and `.is-fluid`.
**core**: New container variants `page` (content up to 1400, side gutter 16 to 96), `narrow` (up to 800, gutter 16 to 48) and `full` (no max width, gutter 16 to 32), as `.is-page`, `.is-narrow` and `.is-full`. `.ds-container` defaults to `page`.
**app-navbar/app-footer/drawer/sheet**: `container` (`containerSize` on sheet) now accepts `page`, `narrow` and `full`.
**app-navbar/app-footer/drawer/sheet**: Side spacing now follows the chosen container. Drawer and sheet inline padding matches it unless `--drawer-p` or `--sheet-padding` is set.
**app-navbar/app-footer/drawer/sheet**: The page gutter grows to 96 at 1440 and wider, and `narrow` is now capped between 768 and 1023.
**sheet**: The tablet margin now scales smoothly (about 34 instead of 40).
**root**: New debug grid overlay showing columns, gutters and the current breakpoint: toggle with Cmd/Ctrl+Alt+G or open the page with `?ds-grid`.
**core**: The `Container.Width.Default`, `Compact` and `Fluid` tokens, `Device.Container.Space` and the component-family width and padding tokens are deprecated. Use the new `Container.Width` and `Container.Gutter` tokens.
**core**: The build check for fluid values now covers text tokens only.
