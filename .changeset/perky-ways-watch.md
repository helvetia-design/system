---
'@helvetia-design/core': minor
---

**alert-container**: The `animated` prop is deprecated and does nothing. It is removed in 1.0.0.
**app-navbar**: The documented `nav`, `hamburger` and `sidebar` parts now exist, so `::part()` styling works.
**core**: ⚠️ The `dsCloseClick` detail of notification, toast and snackbar is typed `void` instead of `MouseEvent`; it was always `null`.
**core**: ⚠️ Remove any reads of `event.detail` in `dsCloseClick` handlers of those components.
