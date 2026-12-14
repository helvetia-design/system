---
'@helvetia-design/core': patch
---

**app-navbar**: The `open` prop now follows the menu when it is closed by Escape, backdrop or link click, so setting it to `true` reopens the menu. If you keep `open` in React or Angular state, update it from `dsMenuCloseEnd`, or the menu reopens on the next re-render. An initial `open` now attaches the focus trap and click handling (#380)

**pagination**: Enabling `sticky` after the first render now applies the `top` offset, and disabling it removes the offset (#380)
