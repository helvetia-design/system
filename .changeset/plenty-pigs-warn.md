---
'@helvetia-design/core': patch
---

**checkbox/radio**: Clicking a link, button or other interactive element placed in the label now does its own thing instead of toggling the checkbox or selecting the radio. This includes nested content inside a link.
**radio-group**: Clicking or pressing arrow keys or Space on a radio's slotted hint no longer changes the selected value. Clicking interactive content in a radio's label no longer selects it.
