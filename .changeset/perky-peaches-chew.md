---
'@helvetia-design/core': patch
---

**radio**: ⚠️ `ds-radio` no longer sets `aria-checked`, `aria-disabled` or `aria-invalid` on itself; tests must check its inner input.
**radio**: Checked disabled and invalid tiles look the same for every `tile-color`, and the tile column gap follows the tile gutter.
