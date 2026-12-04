---
'@helvetia-design/core': patch
---

**toast/snackbar**: The `color` option of `dsToastController` and `dsSnackbarController` no longer accepts `outline-*` values, which never rendered. Use `info`, `success`, `warning` or `danger` instead.
**toast**: Screen readers now read info and success toasts without interrupting. Only warning and danger toasts still interrupt.
**snackbar**: On mobile, the collapsed button is called "Show notification" plus the heading, and keyboard focus stays in the snackbar after it expands.
**modal/drawer/popup**: When opening fails, the component and its trigger no longer stay marked as open with nothing visible.
**popup**: A popup removed while it opens no longer stops Escape from closing other popups, and it opens when it is added back.
**tooltip**: Scrolling the page with an open tooltip does less work.
**notification**: Renders once on page load instead of twice.
