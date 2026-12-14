---
'@helvetia-design/core': patch
---

**datepicker**: `min` and `max` accept every ISO value Luxon parses again, such as `2026-12-07T10:00:00.000Z` or `2024-06`. The calendar and the typed input apply the same normalized limit, and only unparsable values are ignored.
