---
'@helvetia-design/core': minor
---

**carousel**: The page no longer jumps down to a carousel below the fold when it loads or its value changes; only the carousel itself scrolls.
**playwright**: SSR tests can now also run in scoped mode through the new `ssrMode()` helper, and the hydration error for leftover `c-id` attributes now explains how to fix it.
