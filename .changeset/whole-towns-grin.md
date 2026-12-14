---
'@helvetia-design/core': minor
---

**segment**: Icon-only items with a description read as "Label, Description" instead of "Label- Description".
**select**: A `tabindex` on `ds-select` applies to the dropdown, and the search texts follow a language change.
**phone-input**: Resetting the form restores the phone number even when another reset listener stops the event.
**number-input**: Pasting text that is not a number no longer leaves it in the field.
**toggle**: Changing `value` while checked updates the submitted value, and a numeric `value` no longer logs an error.
**radio**: Changing `value` while checked updates the submitted value.
**playwright**: New `DsSegment.itemLabel(value)`, and `DsNumberInput.assertValue` also accepts a `RegExp`.
