---
'@helvetia-design/core': patch
---

**toast/snackbar**: The `color` option of `dsToastController.create()` and `dsSnackbarController`, and the exported `Alert.color` type, no longer accept `outline-*` values, which never rendered. Use `info`, `success`, `warning` or `danger` instead.
**toast**: Info and success toasts now use `role="status"` (polite) instead of `role="alert"`, so screen readers read them without interrupting. Warning and danger toasts keep `role="alert"`.
**snackbar**: On mobile, the collapsed button is called "Show notification" plus the heading, and keyboard focus stays in the snackbar after it expands.
**modal/drawer/popup**: When opening fails, the component and its trigger no longer stay marked as open with nothing visible.
**popup**: A popup removed while it opens no longer stops Escape from closing other popups, and it opens when it is added back.
**tooltip**: Scrolling the page with an open tooltip does less work.
**notification**: Renders once on page load instead of twice.
