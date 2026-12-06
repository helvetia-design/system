---
'@helvetia-design/core': minor
---

**close**: New `closeLabel` prop sets the name screen readers announce and the tooltip text.
**tag**: Screen readers now announce each close button with the tag text, for example "Close Apple", instead of the same "Close" for every tag.
**spinner**: The logo spinner pauses while it is scrolled out of view, so pages with many loading buttons use less CPU.
**spinner**: A failed download of the logo animation no longer throws an uncaught error. The spinner logs it and stays empty.
**hint**: `toggle()` now resolves after the panel has opened or closed.
