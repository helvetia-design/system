---
'@helvetia-design/core': minor
---

**checkbox**: `ds-checkbox` no longer sets `aria-checked`, `aria-disabled` and `aria-invalid` on itself; the inner checkbox keeps that state.
**checkbox-group**: ⚠️ `value` is typed `(string | number)[] | string` and `CheckboxGroupChangeDetail` is `(string | number)[]` instead of `any[]`; pass string or number values.
