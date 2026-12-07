---
'@helvetia-design/core': minor
---

**tag**: The close button of each closable tag is now named after the tag text, for example "Remove Apple" or "Apple entfernen", and its tooltip shows the same text. Tests that match the old name "Schliessen" or "Close" must update.
**close**: New `closeLabel` prop sets the name screen readers announce and the tooltip text.
**spinner**: The logo spinner pauses while it is scrolled out of view, so pages with many loading buttons use less CPU.
**spinner**: A failed download of the logo animation no longer throws an uncaught error. The spinner logs it and stays empty.
**hint**: `toggle()` now resolves after the panel has opened or closed.
