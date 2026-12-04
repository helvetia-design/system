---
'@helvetia-design/core': minor
---

**button**: `brandIcon` and `brandSize` are removed. Use `ds-brand-button` instead, with `color` (no `brand-` prefix), `icon` and `size="lg"`.
**button**: The CSS variable `--ds-button-brand-icon-padding` is renamed to `--ds-brand-button-padding`, and `.ds-button.has-brand-icon` to `.ds-button.ds-brand-button`.
**brand-button**: New `ds-brand-button`, a brand-colored tile with an icon above its label. It supports links, loading, disabled and `ds-button-group`.
