---
'@helvetia-design/core': minor
---

**toast/snackbar**: If you override `--toast-animation-transition` or `--snackbar-animation-transition` with fixed durations, switch to the new motion tokens so users who ask for reduced motion still get short fades.
**tokens**: New motion tokens for durations and easings, plus mixins that remove sliding for users who ask for reduced motion, so your own components can match the system.
**core**: All components animate with the same calm speeds and curves, and checkbox, radio, toggle, button, link and close react faster.
**core**: With reduced motion on, overlays and the app navbar sidebar fade instead of slide, dropdowns open instantly, and carousel and tabs jump instead of smooth-scrolling.
**badge**: The pulse stops after two cycles and doesn't run at all with reduced motion.
**modal/drawer/popup**: Focus and page interaction are released as soon as the closing animation ends.
**accordion**: With reduced motion on, an open accordion no longer stays clipped after you switch reduced motion off, and animations no longer get stuck after an interrupted transition.
