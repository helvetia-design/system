---
'@helvetia-design/core': patch
---

**popup/button/brand-button**: Closing a popup with the keyboard now puts focus back on its `ds-button` or `ds-brand-button` trigger, so Enter opens it again. Calling `focus()` on these buttons now focuses them.
