---
'@helvetia-design/core': patch
---

**spinner**: The logo stays visible in high-contrast (forced colors) mode, and `--spinner-animation-duration` and `--spinner-animation-easing` now work on the spinner circle.
**tokens**: Deprecate `--ds-spinner-circle-border-style`: it has no effect since the spinner circle is an SVG stroke. It has no replacement and will be removed in the next major release; remove any override of it.
