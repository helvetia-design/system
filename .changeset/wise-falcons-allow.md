---
'@helvetia-design/core': patch
---

**root**: setFocus() now marks the given elements as focused, and the root removes its document focus listeners when it is removed from the page. Changing the animated prop after load now turns animations off and back on. Changing or clearing the logger prop after load now updates which components log.
**spinner**: The logo spinner redraws in the right color when inverted changes, and starts again when animations are turned back on.
**logo**: An animated logo shows the full static logo, symbol included, when animations are turned off.
**progress-bar**: The bar stops animating as soon as animations are turned off.
**badge**: The pulse animation stops when animations are turned off or the user prefers reduced motion.
**icon**: The icon shows nothing when its name is removed or does not exist, instead of keeping the previous icon.
