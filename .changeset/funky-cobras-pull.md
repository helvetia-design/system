---
'@helvetia-design/core': minor
---

**tokens**: New motion tokens and reduced-motion mixins let your own components animate like the system.
**core**: All components share calm animation speeds, and checkbox, radio, toggle, button, link and menu items react faster.
**core**: With reduced motion on, overlays fade instead of slide, dropdowns open instantly, and carousel and tabs jump instead of scroll.
**toast**: Your own `--toast-animation-transition` or `--snackbar-animation-transition` easing is now kept.
**modal**: Focus and page interaction come back as soon as the closing animation ends; same for drawer and popup.
**carousel**: With reduced motion on, the carousel no longer glides after a drag.
**counter**: `--counter-value-animation-duration` now changes the speed of the value slide.
**badge**: The pulse stops after two cycles and does not run at all with reduced motion.
**accordion**: Animations no longer get stuck after an interrupted transition or a reduced-motion switch.
**playwright**: New motion helpers `mountAnimated`, `recordMotion`, `waitForMotionEnd`, `timeEvent`, `resolvedToken` and `MOVEMENT_PROPERTIES`, plus new modal and drawer page-object methods.
