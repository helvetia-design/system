---
'@helvetia-design/core': patch
---

**toggle**: Screen readers now announce the toggle as a switch and read out on/off instead of checked/not checked. Tests that find `ds-toggle` with `getByRole('checkbox')` must use `getByRole('switch')`.
