---
'@helvetia-design/core': minor
---

**notification/toast/snackbar**: Screen readers no longer read out the close and action buttons with every message. If your tests look for `role="alert"` or `role="status"` on the component itself, look inside it instead, e.g. `locator('ds-toast').getByRole('alert')`.
**notification/toast/snackbar**: New `headingLevel` prop sets the heading level so it fits your page structure. The default stays `h2` and the size does not change.
**notification**: The spacing around the status icon and brand icon is slightly adjusted.
