---
'@helvetia-design/core': patch
---

**pagination**: When the page count drops below the current page, the last page becomes current and `dsChange` reports it. Previous no longer emits page numbers below 1.
**tabs/carousel**: When the selected tab or item is removed or `value` names none, the first one is selected and `dsChange` reports it, so keyboard users keep a tab stop.
