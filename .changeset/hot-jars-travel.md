---
'@helvetia-design/core': patch
---

**datepicker**: Keyboard month navigation lands on the intended date, PageUp/PageDown from the 31st stop at the last day of the next month, typed dates follow `minYear`/`maxYear` over `min`/`max` like the calendar does, and changes to `allowedDates`, `defaultDate` or the language after render now update the calendar.
