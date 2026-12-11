---
'@helvetia-design/core': patch
---

**segment**: Icon-only items with a description now read as "Label, Description" to screen readers and in the tooltip, instead of "Label- Description".
**select**: A `tabindex` set on `ds-select` now applies to the dropdown, and the search texts follow a language change at runtime.
**select**: Moving a select around the page no longer leaves duplicate keyboard and mouse handlers behind.
**phone-input**: Resetting the form now restores the phone number even when another reset listener stops the event.
**number-input**: Pasting text that is not a number no longer leaves that text in the field.
**toggle/radio**: Changing `value` while the control is checked now updates the submitted form value.
**toggle**: A numeric `value` no longer logs a type error to the console.
**playwright**: New `DsSegment.itemLabel(value)` returns an item's label, and `DsNumberInput.assertValue` now also accepts a `RegExp`.
