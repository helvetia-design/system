---
'@helvetia-design/core': major
---

**notification**: Default and state colors are now dark like the toast, with status icons that screen readers announce.
**core**: Components inside a toast, hint, notification or `primary` card switch to inverted by themselves, and `invalid` text there stays readable.
**card**: Separators in grey and colored cards are primary instead of grey; the same goes for `outline-*` notifications.
**hint**: The panel is dark like the toast, with the state icon beside the title and a × on every device.
**hint**: ⚠️ `closeLabel` has no effect anymore because the × is translated automatically; remove it.
**button**: New `disabledInteractive` prop keeps a disabled-looking button focusable so a hint can explain why, and new `setFocus()` method.
**button**: A hint on a `disabledInteractive` button shows its state icon after the label and opens as a drawer on touch.
**toast**: Each toast gets a state-colored bottom border, and danger and action toasts stay until closed.
**toast**: ⚠️ Toasts follow the layout container width with a new `container` option; the `detail-page`, `blog-page` and `wide` values are removed.
**snackbar**: Snackbars get a state-colored left border, an icon shape per state and a square collapsed button on mobile.
