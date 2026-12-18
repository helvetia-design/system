---
'@helvetia-design/core': minor
---

**core**: The `-mobile`, `-tablet` and `-desktop` device variables are deprecated but still work. Use the fluid text and spacing tokens instead.
**core**: Text sizes from 16px up and the medium to 4xl spacing now scale smoothly between 360 and 1440 px viewport width, with the same mobile and desktop sizes as before. The medium text size grows from 16px to 18px.
**card/stack/divider/modal/sheet/drawer/notification/app-footer/grid/label/text**: Padding, gaps and text now scale smoothly with the viewport instead of jumping at breakpoints.
**core**: Display headings get a tighter line height (1.1 instead of 1.3).
**core**: New fluid min/max size tokens, a display line-height token and a build check for fluid values.
**popup**: Padding still steps between sizes and does not scale smoothly.
