---
'@helvetia-design/core': patch
---

**phone-input**: Resetting the form clears a field that started empty.
**input**: A file input submits the selected files with the form, also after a reset.
**button**: A submit button with `name` adds its `name` and `value` to the submitted form data.
**file-upload**: `value` follows the selected files, and without `multiple` a new file replaces the previous one.
**slider**: An out-of-range or off-step `value` is corrected everywhere, and slotted `invalid-text` shows without `invalid`.
