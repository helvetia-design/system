---
'@helvetia-design/core': minor
---

**alert-container**: `animated` and `container` are deprecated and do nothing. They are removed in 1.0.0, along with `ALERT_CONTAINER_SIZES` and `AlertContainerSize`.
**notification/toast/snackbar**: The `dsCloseClick` event detail is typed `void` instead of `MouseEvent`, as the event never carried a click event. Remove any reads of `event.detail`.
**app-navbar**: The documented `nav`, `hamburger` and `sidebar` parts now exist, so `::part()` styling works.
