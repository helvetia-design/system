---
'@helvetia-design/core': minor
---

**icon/brand-icon**: New `a11yLabel` prop names an icon that carries meaning, so screen readers announce it. Icons stay hidden from screen readers by default.
**icon/brand-icon**: Icons loaded with `src` now always show the latest file, even when an older request answers last, and they clear when `src` or `svg` is removed.
**logo**: The animated logo no longer restarts on unrelated updates, such as a size or breakpoint change, and removed logos no longer stay in memory.
