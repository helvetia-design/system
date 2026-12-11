---
'@helvetia-design/core': patch
---

**drawer**: A text selection that starts inside the panel and ends on the backdrop no longer closes the drawer.
**tooltip**: Pressing Escape on a tooltip inside a modal or drawer now only hides the tooltip. A second Escape closes the dialog.
**modal**: `dsModalController.dismiss()` without an id now closes the topmost open modal instead of the oldest.
**popup**: With several triggers, closing the popup through another trigger no longer leaves it marked as open, and focus returns to the button that opened it. `dsWillDismiss` and `dsDidDismiss` now report that opening trigger.
**snackbar**: A snackbar with a numeric `duration` no longer disappears while the pointer is over it or focus is inside it.
