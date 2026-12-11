---
'@helvetia-design/core': patch
---

**number-input**: Typing a number that starts with the decimal separator, such as `,5`, or a negative fraction such as `-.5` is no longer undone while typing.
**number-input**: Setting or changing `pattern` after the page has loaded now updates the field.
**counter**: Setting `min` above `max`, even briefly while a framework updates both, no longer throws errors and leaves the value at a random limit.
**radio**: A radio removed from a radio group, for example from a dynamic list, no longer stays in memory.
