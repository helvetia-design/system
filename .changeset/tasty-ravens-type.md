---
'@helvetia-design/core': patch
---

**drawer**: A text selection that ends on the backdrop no longer closes the drawer.
**tooltip**: Escape on a tooltip inside a modal or drawer only hides the tooltip; a second Escape closes the dialog.
**modal**: `dsModalController.dismiss()` without an id closes the topmost modal instead of the oldest.
**popup**: With several triggers, the popup tracks its open state and returns focus to the trigger that opened it.
**snackbar**: A snackbar with a numeric `duration` stays while the pointer is over it or focus is inside it.
