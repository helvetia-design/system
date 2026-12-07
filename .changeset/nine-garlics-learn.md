---
'@helvetia-design/core': minor
---

**grid/form/carousel**: Old viewport-based column prefixes are deprecated: grid `mobile:`, `tablet:`, `touch:`, `desktop:`, `widescreen:`, `fullhd:`, form `tablet:`, `desktop:`, carousel `items-per-view` `tablet:`, `desktop:` (the carousel warns once). Use `@md:`, `@lg:`, `@xl:` instead.
**carousel**: A bare `md:` in `items-per-view` is now ignored with a warning. Use `@md:` instead.
**checkbox-group/radio-group**: `colsTablet` is deprecated and warns once. Use the new `colsMd` and `colsLg` props instead.
**grid/form/carousel**: New `@md:`, `@lg:`, `@xl:` prefixes for `.ds-col`, `.ds-form-col` and `items-per-view` follow the container's width, not the viewport. The grid, form or carousel needs a definite width. Viewport utilities keep `md:`, `lg:`, `xl:`.
**card**: The wide image teaser now switches layout by the card's own width.
**core**: New migration guide page for the new breakpoints.
**heading/text**: Body text now wraps with `text-wrap: pretty`. Headings already balance their lines.
