---
'@helvetia-design/core': minor
---

**playwright**: `toHaveReceivedEvent`, `toHaveReceivedEventDetail` and `toHaveReceivedEventTimes` now wait for the event and return a promise. Add `await` in front of `expect(spy)` in your tests.
