---
'@helvetia-design/core': minor
---

**grid**: ⚠️ The column prefixes `mobile:`, `tablet:`, `touch:`, `desktop:`, `widescreen:`, `fullhd:` and the `is-desktop` class are removed. Use `@md:`, `@lg:` and `@xl:`.
**form**: ⚠️ The `ds-form-col` prefixes `tablet:` and `desktop:` are removed. Use `@md:` and `@lg:`.
**carousel**: ⚠️ `items-per-view` ignores any prefix but `@md:`, `@lg:` and `@xl:`, and warns once. Replace `tablet:` with `@md:` and `desktop:` with `@lg:`.
**checkbox**: ⚠️ The checkbox group's `colsTablet` prop is removed. Use `colsMd`, and the new `colsLg` for wide screens.
**radio**: ⚠️ The radio group's `colsTablet` prop is removed. Use `colsMd`, and the new `colsLg` for wide screens.
**core**: New `@md:`, `@lg:`, `@xl:` prefixes for `.ds-col`, `.ds-form-col` and `items-per-view` follow the container's width, not the viewport. The grid, form or carousel needs a definite width.
**skills**: The Baloise migration maps `mobile`/`touch` utilities to `until-md`/`until-lg` and column prefixes to `@md:`, `@lg:` and `@xl:`.
**card**: The wide image teaser now switches layout by the card's own width.
**core**: New migration guide page for the new breakpoints.
**heading/text**: Body text now wraps with `text-wrap: pretty`. Headings already balance their lines.
