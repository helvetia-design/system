---
'@helvetia-design/core': patch
---

**drawer**: A text selection that starts inside the panel and ends on the backdrop no longer closes the drawer.
**tooltip**: Pressing Escape on a tooltip inside a modal or drawer now only hides the tooltip. A second Escape closes the dialog.
**modal**: `dsModalController.dismiss()` without an id now closes the topmost open modal instead of the oldest.
**popup**: With several `data-popup` triggers, closing via another trigger resets `aria-expanded` on the trigger that opened the popup and returns focus to it. `dsWillDismiss` and `dsDidDismiss` now report that opening trigger.
**snackbar**: A snackbar with a numeric `duration` no longer disappears while the pointer is over it or focus is inside it.
