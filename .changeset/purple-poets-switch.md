---
'@helvetia-design/core': patch
---

**accordion-list**: The panel of each row no longer has `role="region"`, so screen readers list fewer landmarks. Tests that query `getByRole('region')` for a row's content must change.
**accordion-list**: The documented marker values, parts and default slot now match what the row renders.
**accordion/accordion-list**: A disabled accordion or row now shows greyed-out text and marker and no longer reacts to hover or press styling.
**accordion**: In button mode, a disabled accordion now looks disabled.
