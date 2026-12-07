---
'@helvetia-design/core': patch
---

**number-input**: Rejects pasted negative values when `only-positive` is set, clamps the value to `min` and `max` on blur, and accepts typing over a selected part of the value (#379)

**counter**: Increase and decrease clamp to `max` and `min` when the next step would overshoot, so the buttons no longer do nothing (#379)

**input**: Removing the `mask` stops the old mask from formatting input (#379)
