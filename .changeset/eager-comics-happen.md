---
'@helvetia-design/core': minor
---

**core**: ⚠️ Notification, toast and snackbar no longer read out their buttons with every message; tests must find `role="alert"` or `role="status"` inside them, e.g. `locator('ds-toast').getByRole('alert')`.
**core**: Notification, toast and snackbar get a `headingLevel` prop; the default stays `h2`.
