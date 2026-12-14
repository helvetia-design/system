---
'@helvetia-design/core': patch
---

**root**: `setFocus()` marks the given elements as focused, and changing `animated` or `logger` after load takes effect.
**spinner**: The logo spinner redraws when `inverted` changes and restarts when animations come back on.
**logo**: An animated logo shows the full static logo when animations are off.
**progress-bar**: The bar stops animating as soon as animations are turned off.
**icon**: The icon shows nothing when its name is removed or unknown, instead of keeping the previous icon.
