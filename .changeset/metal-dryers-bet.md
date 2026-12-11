---
'@helvetia-design/core': patch
---

**phone-input**: Form reset on a field that started empty now clears the value, the attribute and the submitted form value
**input**: A file input (`type="file"`) now submits the selected files with the form instead of the fake path string, also after reset
**button**: A submit button with `name` now adds its `name` and `value` to the form data of the submission it triggers (`SubmitEvent.submitter` stays `null`)
**file-upload**: The `value` property now follows the selected files after adding, removing or `clear()`, so setting `value` to `null` clears the list again. A `value` you assign becomes the form reset state, and a reset after `value` was set to `null` leaves the list empty. With `multiple` off, a new file replaces the previous one and `dsFilesRemoved` fires for it
**slider**: A `value` that is out of range or off `step` is now corrected in the property, the attribute and the form value, not just on the handle. The slider can always reach `max`, even when it is not a multiple of `step`. Slotted `invalid-text` now shows without the `invalid` prop
