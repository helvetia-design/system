---
'@helvetia-design/core': minor
---

**steps**: New `circle`, `label` and `connector` parts on `ds-step` let you style each piece of a step.
**steps**: Screen readers now announce a step's status ("completed" or "error") and read the tabs and navigation by name, in all supported languages.
**steps**: A step without a `label` falls back to "Step n" as its name and logs a warning. Tab labels stay readable to screen readers on mobile, and the tablist uses `label` as its name.
**steps**: In navigation mode, a `disabled` step's link can no longer be focused or followed. Set `aria-current="step"` on the link of the current page.
**steps**: Navigation links show the done and invalid label colors, the check mark uses the done color, and the connector no longer shows after the last visible step.
**steps**: Layout now mirrors correctly in right-to-left languages.
