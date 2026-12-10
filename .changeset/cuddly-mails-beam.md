---
'@helvetia-design/core': patch
---

**label**: `htmlFor` cannot label a control placed next to `ds-label`. Use `<label class="ds-label" for="…">` for native controls, or the `label` prop of `ds-*` form controls.
**card**: A card with `href` now keeps its link name in step with the card title, and warns in the console when the link has no name.
**checkbox-group/counter/datepicker/file-upload/input/number-input/phone-input/radio-group/segment/select/slider/textarea/toggle**: An error message given through the `invalid-text` slot now shows the alert icon and is read out by screen readers, like the `invalid-text` prop.
**skills**: The `ds-migrate-from-baloise` label migration no longer copies `htmlFor` onto `ds-label`; it writes a native `<label class="ds-label" for>` or uses the control's `label` prop instead.
