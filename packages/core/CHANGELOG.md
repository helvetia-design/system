# Changelog

All notable changes to this project will be documented in this file.

> 👋 **Welcome to the Helvetia Design System!** Coming from the Baloise Design System? Have a look at our
> [migration guide](https://helvetia-design.vercel.app/?path=/docs/development-migrations-from-baloise--from-baloise) to get started.

## 1.0.0

### 💥 Breaking Change

- **button**
  - New `disabledInteractive` prop keeps a disabled-looking button focusable so a hint can explain why. ([#557](https://github.com/helvetia-design/system/pull/557))
  - New `setFocus()` method focuses the inner native button or link. ([#557](https://github.com/helvetia-design/system/pull/557))
- **card/notification**: In grey and colored cards and in `outline-*` notifications, the separators of lists, accordion lists and plain dividers are now primary instead of grey. Older browsers (before Chrome 111, Safari 18, Firefox 151) keep the light look unless you set `inverted`. ([#557](https://github.com/helvetia-design/system/pull/557))
- **hint**
  - The hint panel is now dark like the toast, with the state icon beside the title and a × top right on desktop and touch. The drawer's full-width close button is gone. ([#557](https://github.com/helvetia-design/system/pull/557))
  - The info icon no longer shows a hover tooltip; it highlights on hover and keeps its accessible label. The `closeLabel` prop has no effect anymore, the × is translated automatically. ([#557](https://github.com/helvetia-design/system/pull/557))
- **hint/button**: A hint attached to a `disabledInteractive` button adds its state icon (info, success, warning or danger, in the state color) after the button label, and on touch viewports (mobile, tablet) or a touch tap a click on the element opens the hint as a drawer instead of the hover tooltip. ([#557](https://github.com/helvetia-design/system/pull/557))
- **hint/tooltip**: A hint attached to another element (`reference`) shows the same dark panel with a notch. ([#557](https://github.com/helvetia-design/system/pull/557))
- **notification**
  - Status icons now match hint, toast and snackbar, and screen readers announce the severity. ([#557](https://github.com/helvetia-design/system/pull/557))
  - `default`, `info`, `success`, `warning` and `danger` are now dark like `ds-toast`: dark surface, white text, the state color on the icon and a left accent bar. The `outline-*` colors are unchanged. ([#557](https://github.com/helvetia-design/system/pull/557))
- **snackbar**: Every snackbar now has a left border in its state color, and the title uses the regular text color. The collapsed mobile button is a square tile with a larger icon. ([#557](https://github.com/helvetia-design/system/pull/557))
- **text/icon**: `invalid` combined with `inverted`, or inside a dark surface, now uses a lighter red that stays readable on dark backgrounds. ([#557](https://github.com/helvetia-design/system/pull/557))
- **toast**
  - Every toast now has a bottom border in its state color; a timed toast shows its progress bar there instead. ([#557](https://github.com/helvetia-design/system/pull/557))
  - Toasts now follow the width of a layout container instead of the full page. New `container` option (`default`, `fluid`, `compact`) on `dsToastController.create` and `ds-alert-container`, default `default`. The `detail-page`, `blog-page` and `wide` values never worked and are removed. ([#557](https://github.com/helvetia-design/system/pull/557))
- **toast/hint/notification/card**: DS components placed inside these dark surfaces or a `primary` card (text, headings, links, lists, buttons, close, icons, dividers, accordions, spinners) now switch to their inverted look by themselves, so `inverted` is no longer needed there. A white card inside them, also inside a `primary` card, keeps its normal colors. ([#557](https://github.com/helvetia-design/system/pull/557))
- **toast/snackbar**: Danger toasts and toasts with an action stay until closed and always show the ×. Each state now has its own icon shape, danger being an octagon. ([#557](https://github.com/helvetia-design/system/pull/557))

### ✨ Features

- **accordion**
  - Add boolean `inverted` prop, with new `--ds-accordion-marker-color-*` and inverted summary tokens. ([#441](https://github.com/helvetia-design/system/pull/441))
  - With reduced motion on, an open accordion no longer stays clipped after you switch reduced motion off, and animations no longer get stuck after an interrupted transition. ([#506](https://github.com/helvetia-design/system/pull/506))
  - Nested accordions no longer show each other's open state, and the heading has no extra margin before it loads. ([#496](https://github.com/helvetia-design/system/pull/496))
- **app-footer**: Links, social links or a logo added to the footer after the page has loaded now show up. ([#500](https://github.com/helvetia-design/system/pull/500))
- **app-navbar**: The German label of the close button uses Swiss spelling ("schliessen"). ([#510](https://github.com/helvetia-design/system/pull/510))
- **app-navbar/segment**: In scoped server rendering, a page element with the id `nav` or `pill` on these components no longer picks up their styles. ([#496](https://github.com/helvetia-design/system/pull/496))
- **badge**: The pulse stops after two cycles and doesn't run at all with reduced motion. ([#506](https://github.com/helvetia-design/system/pull/506))
- **brand-button**
  - Server-rendered and scoped brand buttons now get the same base reset as the other components, so their box sizing and margins match. ([#496](https://github.com/helvetia-design/system/pull/496))
  - New `ds-brand-button`, a brand-colored tile with an icon above its label. It supports links, loading, disabled and `ds-button-group`. ([#494](https://github.com/helvetia-design/system/pull/494))
- **button**
  - `brandIcon` and `brandSize` are removed. Use `ds-brand-button` instead, with `color` (no `brand-` prefix), `icon` and `size="lg"`. ([#494](https://github.com/helvetia-design/system/pull/494))
  - The CSS variable `--ds-button-brand-icon-padding` is renamed to `--ds-brand-button-padding`, and `.ds-button.has-brand-icon` to `.ds-button.ds-brand-button`. ([#494](https://github.com/helvetia-design/system/pull/494))
- **button/card/text/heading/checkbox/radio**: A page element with the id `button`, `card`, `text`, `heading` or `hint` on a server-rendered component no longer picks up the component's own styles. ([#496](https://github.com/helvetia-design/system/pull/496))
- **card**
  - Server-rendered scoped cards no longer show extra space below headings and paragraphs inside the card content. ([#496](https://github.com/helvetia-design/system/pull/496))
  - An unsupported `color` value no longer adds a style class to the card. ([#500](https://github.com/helvetia-design/system/pull/500))
- **carousel**
  - With reduced motion on, the carousel no longer glides after you drag it. ([#506](https://github.com/helvetia-design/system/pull/506))
  - The page no longer jumps down to a carousel below the fold when it loads or its value changes; only the carousel itself scrolls. ([#496](https://github.com/helvetia-design/system/pull/496))
  - Switching `variant` at runtime now keeps the arrows and the selected item in sync. ([#500](https://github.com/helvetia-design/system/pull/500))
- **carousel-item**: New `count` prop sets the total number of slides, and new `i18nSlide` prop sets the translated "Slide" and "of" texts. Slides are labelled "2 of 3" when `count` is set. ([#448](https://github.com/helvetia-design/system/pull/448))
- **checkbox**: Changing `value` on a checked checkbox now updates the value the form submits, and a numeric `value` no longer logs a type error. ([#497](https://github.com/helvetia-design/system/pull/497))
- **close**: New `closeLabel` prop sets the name screen readers announce and the tooltip text. ([#516](https://github.com/helvetia-design/system/pull/516))
- **content/stack**: The `layout` prop of `ds-content` and the `alignment` prop of `ds-content` and `ds-stack` are deprecated and log a console warning. They will be removed in 1.0.0. Use `direction` and `align` instead. ([#500](https://github.com/helvetia-design/system/pull/500))
- **core**
  - All components animate with the same calm speeds and curves, and checkbox, radio, toggle, button, link, close, navbar hamburger and menu items react faster. ([#506](https://github.com/helvetia-design/system/pull/506))
  - With reduced motion on, overlays and the app navbar sidebar fade instead of slide, dropdowns open instantly, and carousel and tabs jump instead of smooth-scrolling. ([#506](https://github.com/helvetia-design/system/pull/506))
  - New `@helvetia-design/core/ssr` export for CMS and plain-HTML server rendering: `ssrRenderOptions` (ready `renderToString` options; no 300-component limit) and `ssrSerializeShadowRoot`. Most components render scoped, while complex ones (navbar, carousel, tabs, overlays, selects, …) stay declarative shadow DOM. ([#496](https://github.com/helvetia-design/system/pull/496))
- **counter**: Overriding `--counter-value-animation-duration` now changes the speed of the value slide. ([#506](https://github.com/helvetia-design/system/pull/506))
- **data-item**: Screen readers now announce the value together with its label. ([#500](https://github.com/helvetia-design/system/pull/500))
- **datepicker**
  - The `DATEPICKER_COLORS` export is removed. The `DatepickerColor` type stays. ([#497](https://github.com/helvetia-design/system/pull/497))
  - `allowedDates` now logs a console error when it gets anything other than a function, such as a string set through an HTML attribute. ([#497](https://github.com/helvetia-design/system/pull/497))
  - Resetting another form on the page no longer clears a date the user is typing. ([#497](https://github.com/helvetia-design/system/pull/497))
- **file-upload**
  - `disabled` is now reflected as an attribute, so a disabled file upload counts as a disabled form field and no longer submits its files with the form. ([#497](https://github.com/helvetia-design/system/pull/497))
  - File sizes follow the configured locale's number format. ([#497](https://github.com/helvetia-design/system/pull/497))
  - Removing a file no longer changes the file list of an earlier `dsChange` event. ([#497](https://github.com/helvetia-design/system/pull/497))
- **heading**: A wrapping heading with `auto-level` no longer loses its font size. ([#500](https://github.com/helvetia-design/system/pull/500))
- **hint**: `toggle()` now resolves after the panel has opened or closed. ([#516](https://github.com/helvetia-design/system/pull/516))
- **icon/brand-icon**: Keep their size while the icon is loading, so the page no longer shifts when it appears. ([#496](https://github.com/helvetia-design/system/pull/496))
- **icon/hint**: Every icon in a server-rendered scoped page, in hints and everywhere else, now sits in the same place before and after the page loads. ([#496](https://github.com/helvetia-design/system/pull/496))
- **label**: `I18nDsLabel` is renamed to `i18nDsLabel`. The old name still works but is deprecated. ([#497](https://github.com/helvetia-design/system/pull/497))
- **list/item**: Remove the accordion use case from `ds-item` and `ds-list`, with no deprecation period (this is a removal, not an additive change): `variant="accordion"`, `accordionGroup`, `accordionMarker`, `accordionMarkerPosition`, `accordionOpen`, the `dsAccordionToggle`/`dsAccordionOpened`/`dsAccordionClosed` events, the `accordion-content` slot and part, the `accordion` part, the `accordion` and `nested-accordion` list variants, the CSS-only `li details` accordion in `ul.ds-list` and the `--ds-list-item-accordion-padding-y` token. Migrate to stacked `ds-accordion-list` rows with `slot="summary"`, `slot="content"`, `group` and `dsToggle` ([#441](https://github.com/helvetia-design/system/pull/441))
- **modal/drawer/popup**: Focus and page interaction are released as soon as the closing animation ends. ([#506](https://github.com/helvetia-design/system/pull/506))
- **notification**
  - The spacing around the status icon and brand icon is slightly adjusted. ([#440](https://github.com/helvetia-design/system/pull/440))
  - A brand icon in a server-rendered notification now sits in the same place before and after the page loads. ([#496](https://github.com/helvetia-design/system/pull/496))
- **notification/toast/snackbar**
  - Screen readers no longer read out the close and action buttons with every message. If your tests look for `role="alert"` or `role="status"` on the component itself, look inside it instead, e.g. `locator('ds-toast').getByRole('alert')`. ([#440](https://github.com/helvetia-design/system/pull/440))
  - New `headingLevel` prop sets the heading level so it fits your page structure. The default stays `h2` and the size does not change. ([#440](https://github.com/helvetia-design/system/pull/440))
- **pagination**: Screen readers now announce page buttons as "Page 3" and mark the current one as the current page. The dots counter reads as "3 of 10" in the user's language. ([#510](https://github.com/helvetia-design/system/pull/510))
- **playwright**
  - New motion helpers `mountAnimated`, `recordMotion`, `waitForMotionEnd`, `timeEvent`, `resolvedToken` and `MOVEMENT_PROPERTIES` for testing animations, plus new modal and drawer page-object methods. ([#506](https://github.com/helvetia-design/system/pull/506))
  - SSR tests can now also run in scoped or mixed mode through the new `ssrMode()` helper, the hydration error for leftover `c-id` attributes now explains how to fix it, scoped SSR tests now pass against the local dev server, and `waitForServerMarkup()` no longer hangs in Firefox and WebKit. ([#496](https://github.com/helvetia-design/system/pull/496))
- **progress-bar**: The track now has rounded corners by default, so it fits inside content. New `fullWidth` prop (attribute `full-width`) restores the square track for a bar that spans the full screen width. ([#450](https://github.com/helvetia-design/system/pull/450))
- **react**: Server-rendered pages with more than 300 components inside one wrapper, such as `DsRoot`, are now fully styled instead of leaving the rest as bare tags. ([#496](https://github.com/helvetia-design/system/pull/496))
- **root/carousel/app-footer**: An unknown language in `allowed-languages`, `fallback-language` or `language` no longer breaks the carousel and footer. It is ignored with a console warning, and the components fall back to English. ([#500](https://github.com/helvetia-design/system/pull/500))
- **skills**: Baloise list migration rewrites `bal-list-item accordion` to stacked `ds-accordion-list` rows (`<li><ds-accordion-list>` only inside a mixed `ds-list`) and reports mixed lists and the `summary-level` heading-order check ([#441](https://github.com/helvetia-design/system/pull/441))
- **slider/datepicker/brand-icon/shape**: Server-rendered markup that is not yet loaded now shows the track and thumb, calendar, brand icons with their server-fetched SVG, and the shape colour. ([#496](https://github.com/helvetia-design/system/pull/496))
- **spinner**
  - The logo spinner pauses while it is scrolled out of view, so pages with many loading buttons use less CPU. ([#516](https://github.com/helvetia-design/system/pull/516))
  - A failed download of the logo animation no longer throws an uncaught error. The spinner logs it and stays empty. ([#516](https://github.com/helvetia-design/system/pull/516))
  - Brands can now turn off the Helvetia logo. When a brand disables it, the spinner shows the circle variation even with variation="logo". ([#450](https://github.com/helvetia-design/system/pull/450))
- **steps**
  - New `circle`, `label` and `connector` parts on `ds-step` let you style each piece of a step. ([#530](https://github.com/helvetia-design/system/pull/530))
  - Screen readers now announce a step's status ("completed" or "error") and read the tabs and navigation by name, in all supported languages. ([#530](https://github.com/helvetia-design/system/pull/530))
  - A step without a `label` falls back to "Step n" as its name and logs a warning. Tab labels stay readable to screen readers on mobile, and the tablist uses `label` as its name. ([#530](https://github.com/helvetia-design/system/pull/530))
  - In navigation mode, a `disabled` step's link can no longer be focused or followed. Set `aria-current="step"` on the link of the current page. ([#530](https://github.com/helvetia-design/system/pull/530))
  - Navigation links show the done and invalid label colors, the check mark uses the done color, and the connector no longer shows after the last visible step. ([#530](https://github.com/helvetia-design/system/pull/530))
  - Layout now mirrors correctly in right-to-left languages. ([#530](https://github.com/helvetia-design/system/pull/530))
- **tabs/steps**: The `label` prop now also names the tab list in the panels variant, so screen readers can tell several tab groups on a page apart. ([#510](https://github.com/helvetia-design/system/pull/510))
- **tabs/steps/segment/data**: Server-rendered markup that is not yet loaded now shows the correct layout (tab and step lists, segment items, horizontal data). ([#496](https://github.com/helvetia-design/system/pull/496))
- **tag**: The close button of each closable tag is now named after the tag text, for example "Remove Apple" or "Apple entfernen", and its tooltip shows the same text. Tests that match the old name "Schliessen" or "Close" must update. ([#516](https://github.com/helvetia-design/system/pull/516))
- **toast/snackbar**: If you override `--toast-animation-transition` or `--snackbar-animation-transition`, your easing is now kept. Switch fixed durations to the new motion tokens so users who ask for reduced motion still get short fades. ([#506](https://github.com/helvetia-design/system/pull/506))
- **tokens**: New motion tokens for durations and easings, plus mixins that remove sliding for users who ask for reduced motion, so your own components can match the system. ([#506](https://github.com/helvetia-design/system/pull/506))
- **tooltip**: ds-tooltip now waits 500ms before opening on hover; keyboard focus still opens instantly ([#450](https://github.com/helvetia-design/system/pull/450))

### 🩹 Fixes

- **accordion**
  - `button-size="xl"` is deprecated and now renders as `lg`; use `lg` instead. Removed in 1.0.0. ([#540](https://github.com/helvetia-design/system/pull/540))
  - Button-mode accordions now honor `marker="none"` and rotate the default caret when opened again. ([#540](https://github.com/helvetia-design/system/pull/540))
  - Corrected the API docs for `dsToggle`, `buttonIconOpen`, `buttonIconClose`, `marker` and the parts. ([#540](https://github.com/helvetia-design/system/pull/540))
  - In button mode, a disabled accordion now looks disabled. ([#528](https://github.com/helvetia-design/system/pull/528))
- **accordion-list**
  - The panel of each row no longer has `role="region"`, so screen readers list fewer landmarks. Tests that query `getByRole('region')` for a row's content must change. ([#528](https://github.com/helvetia-design/system/pull/528))
  - The documented marker values, parts and default slot now match what the row renders. ([#528](https://github.com/helvetia-design/system/pull/528))
- **accordion/accordion-list**
  - Disabled summary text and chevron are now grey, like disabled list items, so they stand apart from the primary color. ([#553](https://github.com/helvetia-design/system/pull/553))
  - A disabled accordion or row now shows greyed-out text and marker and no longer reacts to hover or press styling. ([#528](https://github.com/helvetia-design/system/pull/528))
- **app-navbar**: The `open` prop now follows the menu when it is closed by Escape, backdrop or link click, so setting it to `true` reopens the menu. An initial `open` now attaches the focus trap and click handling (#380) ([#434](https://github.com/helvetia-design/system/pull/434))
- **button**
  - The hidden loading announcement is no longer read as an empty status. ([#448](https://github.com/helvetia-design/system/pull/448))
  - Buttons with `color="link"` show their underline again. ([#545](https://github.com/helvetia-design/system/pull/545))
  - A submit button with `name` now adds its `name` and `value` to the form data of the submission it triggers (`SubmitEvent.submitter` stays `null`) ([#426](https://github.com/helvetia-design/system/pull/426))
  - Square buttons without an accessible name now log a console warning, and `iconRight` is no longer shown on a square button. ([#545](https://github.com/helvetia-design/system/pull/545))
  - The icon in a square button is now sized and padded consistently across sizes. ([#545](https://github.com/helvetia-design/system/pull/545))
- **button-group**
  - A column button group without `align` now starts at the left instead of centering its buttons. This also applies to button groups inside cards. ([#494](https://github.com/helvetia-design/system/pull/494))
  - A wide row group now shares the row between its buttons instead of stacking them on separate lines. ([#494](https://github.com/helvetia-design/system/pull/494))
- **card**
  - Card no longer adds a page banner or contentinfo landmark per header and actions, `inverted` alone now gives the blue card, and the card subtitle `bold` and `inverted` props take effect. Title and subtitle expose their documented parts, and JSDoc is corrected. ([#475](https://github.com/helvetia-design/system/pull/475))
  - Card header and actions no longer add extra banner and contentinfo landmarks. ([#448](https://github.com/helvetia-design/system/pull/448))
- **carousel**: Slides and the carousel are labelled with a translated "Slide x of y" instead of "Previous item". ([#448](https://github.com/helvetia-design/system/pull/448))
- **checkbox**: Tile checkboxes no longer show their tile color when invalid or disabled, including on hover and press, so they look the same for every tileColor ([#529](https://github.com/helvetia-design/system/pull/529))
- **checkbox/radio**: Clicking a link, button or other interactive element placed in the label now does its own thing instead of toggling the checkbox or selecting the radio. This includes nested content inside a link. ([#425](https://github.com/helvetia-design/system/pull/425))
- **core**
  - The browser console no longer shows stray "Subject: …" messages. ([#577](https://github.com/helvetia-design/system/pull/577))
  - Server-rendered pages with declarative shadow DOM are about 12% smaller (one `<style>` per component instead of two), and the reset still applies before hydration under a nonce-based `style-src`. Add `<meta name="csp-nonce">` to the rendered `<head>`. ([#496](https://github.com/helvetia-design/system/pull/496))
- **core/carousel**: Add the missing spacing between the track and the dot pagination in the tile variant ([#529](https://github.com/helvetia-design/system/pull/529))
- **counter**
  - Screen readers announce the label and description with the counter, and read out the new value after each change. ([#448](https://github.com/helvetia-design/system/pull/448))
  - Increase and decrease clamp to `max` and `min` when the next step would overshoot, so the buttons no longer do nothing (#379) ([#432](https://github.com/helvetia-design/system/pull/432))
- **css/list**: Fix `is-inside` on unordered lists so bullets render inside the list item ([#529](https://github.com/helvetia-design/system/pull/529))
- **datepicker**
  - Dates outside min, max or allowed dates are announced as unavailable. ([#448](https://github.com/helvetia-design/system/pull/448))
  - Keyboard month navigation lands on the intended date, PageUp/PageDown from the 31st stop at the last day of the next month, typed dates follow `minYear`/`maxYear` over `min`/`max` like the calendar does, and changes to `allowedDates`, `defaultDate` or the language after render now update the calendar. ([#435](https://github.com/helvetia-design/system/pull/435))
- **drawer**: A text selection that starts inside the panel and ends on the backdrop no longer closes the drawer. ([#555](https://github.com/helvetia-design/system/pull/555))
- **file-upload**: The `value` property now follows the selected files after adding, removing or `clear()`, so setting `value` to `null` clears the list again. With `multiple` off, a new file replaces the previous one and `dsFilesRemoved` fires for it ([#426](https://github.com/helvetia-design/system/pull/426))
- **heading**: Corrects the heading's documented part, class and autoLevel/subtitle descriptions, and a host space no longer overrides a --heading-mt/--heading-mb you set yourself ([#529](https://github.com/helvetia-design/system/pull/529))
- **icon**
  - The documented styling part is now `inner`, the name that actually works. Docs previously listed `icon`, which never matched anything. ([#529](https://github.com/helvetia-design/system/pull/529))
  - The icon shows nothing when its name is removed or does not exist, instead of keeping the previous icon. ([#436](https://github.com/helvetia-design/system/pull/436))
- **input**
  - A file input (`type="file"`) now submits the selected files with the form instead of the fake path string, also after reset ([#426](https://github.com/helvetia-design/system/pull/426))
  - Removing the `mask` stops the old mask from formatting input (#379) ([#432](https://github.com/helvetia-design/system/pull/432))
- **list**: The ordered list example now shows its badge icons at the correct size and color, and its first item uses `label` and `description`. ([#531](https://github.com/helvetia-design/system/pull/531))
- **list/item**: A list item with only `content` slot content is no longer taller than the row height, and now follows `size="lg"`. ([#531](https://github.com/helvetia-design/system/pull/531))
- **logo**: An animated logo shows the full static logo, symbol included, when animations are turned off. ([#436](https://github.com/helvetia-design/system/pull/436))
- **modal**: `dsModalController.dismiss()` without an id now closes the topmost open modal instead of the oldest. ([#555](https://github.com/helvetia-design/system/pull/555))
- **modal/drawer**: Opening no longer shows a focus ring and "Close" tooltip on the close button. Focus starts on the dialog, and the first Tab reaches the close button. ([#536](https://github.com/helvetia-design/system/pull/536))
- **number-input**
  - Rejects pasted negative values when `only-positive` is set, clamps the value to `min` and `max` on blur, and accepts typing over a selected part of the value (#379) ([#432](https://github.com/helvetia-design/system/pull/432))
  - Pasting text that is not a number no longer leaves that text in the field. ([#495](https://github.com/helvetia-design/system/pull/495))
- **pagination**: Enabling `sticky` after the first render now applies the `top` offset, and disabling it removes the offset (#380) ([#434](https://github.com/helvetia-design/system/pull/434))
- **phone-input**
  - Arrow-key navigation in the country list is announced. ([#448](https://github.com/helvetia-design/system/pull/448))
  - Form reset on a field that started empty now clears the value, the attribute and the submitted form value ([#426](https://github.com/helvetia-design/system/pull/426))
  - Resetting the form now restores the phone number even when another reset listener stops the event. ([#495](https://github.com/helvetia-design/system/pull/495))
- **playwright**: New `DsSegment.itemLabel(value)` returns an item's label, and `DsNumberInput.assertValue` now also accepts a `RegExp`. ([#495](https://github.com/helvetia-design/system/pull/495))
- **popup**: With several triggers, closing the popup through another trigger no longer leaves it marked as open, and focus returns to the button that opened it. `dsWillDismiss` and `dsDidDismiss` now report that opening trigger. ([#555](https://github.com/helvetia-design/system/pull/555))
- **progress-bar**
  - Fixes the bar showing empty on first paint and server-side render, animating from 0 on first update, and vanishing in Windows High Contrast mode ([`30d51b7`](https://github.com/helvetia-design/system/commit/30d51b73e98a407a84ea403fea5f3aa0a7df8896))
  - The bar stops animating as soon as animations are turned off. ([#436](https://github.com/helvetia-design/system/pull/436))
- **radio**
  - The radio no longer sets aria-checked, aria-disabled and aria-invalid on its host element; the native input already exposes that state. In tile layout the column gap now follows the tile gutter. ([#474](https://github.com/helvetia-design/system/pull/474))
  - Disabled and invalid tiles no longer take their `tile-color` or `hide-trigger` fill when checked; they look the same for every `tile-color`. ([#474](https://github.com/helvetia-design/system/pull/474))
  - A readonly radio or radio group stays focusable and keeps its tab stop, no longer looks disabled and no longer shows hover or active feedback; the arrow keys move focus between its radios without changing the value, and a readonly group is announced as a read-only radio group. Its value is still submitted with the form. A tile with a hint now reserves space at its inline end for the hint, so a long label no longer runs underneath it. ([#474](https://github.com/helvetia-design/system/pull/474))
- **radio-group**: Clicking or pressing arrow keys or Space on a radio's slotted hint no longer changes the selected value. Clicking interactive content in a radio's label no longer selects it. ([#425](https://github.com/helvetia-design/system/pull/425))
- **root**: setFocus() now marks the given elements as focused, and the root removes its document focus listeners when it is removed from the page. Changing the animated prop after load now turns animations off and back on. Changing or clearing the logger prop after load now updates which components log. ([#436](https://github.com/helvetia-design/system/pull/436))
- **segment**
  - Icon-only items with a description now read as "Label, Description" to screen readers and in the tooltip, instead of "Label- Description". ([#495](https://github.com/helvetia-design/system/pull/495))
  - The focus ring fades in with the same easing as other state changes. ([#536](https://github.com/helvetia-design/system/pull/536))
- **select**
  - Screen readers announce the description, invalid and required state. Options of a closed dropdown are no longer read out. ([#448](https://github.com/helvetia-design/system/pull/448))
  - A `tabindex` set on `ds-select` now applies to the dropdown, and the search texts follow a language change at runtime. ([#495](https://github.com/helvetia-design/system/pull/495))
  - Moving a select around the page no longer leaves duplicate keyboard and mouse handlers behind. ([#495](https://github.com/helvetia-design/system/pull/495))
- **slider**: A `value` that is out of range or off `step` is now corrected in the property, the attribute and the form value, not just on the handle. Slotted `invalid-text` now shows without the `invalid` prop ([#426](https://github.com/helvetia-design/system/pull/426))
- **snackbar**: A snackbar with a numeric `duration` no longer disappears while the pointer is over it or focus is inside it. ([#555](https://github.com/helvetia-design/system/pull/555))
- **spinner**
  - The circle spinner now shows a light ring with a shorter arc that has rounded ends and rotates around it. The ring is now a see-through primary-colour tint (20%), so it picks up the colour of purple, red, green or yellow backgrounds. The small circle is 3px thick instead of 2px. Inverted, the arc is white on a 40% white ring. ([#450](https://github.com/helvetia-design/system/pull/450))
  - The logo stays visible in high-contrast (forced colors) mode, and `--spinner-animation-duration` and `--spinner-animation-easing` now work on the spinner circle. ([#562](https://github.com/helvetia-design/system/pull/562))
  - Screen readers no longer announce the logo as an unnamed image, and the logo no longer spins on top of its own animation. ([#562](https://github.com/helvetia-design/system/pull/562))
  - The label is now left-aligned next to the spinner and centered below it. ([#450](https://github.com/helvetia-design/system/pull/450))
  - The logo spinner redraws in the right color when inverted changes, and starts again when animations are turned back on. ([#436](https://github.com/helvetia-design/system/pull/436))
- **steps**: Navigation steps now update the active step and filled connectors when a router moves aria-current to another link. Hiding or showing a step at runtime renumbers the steps and updates the connectors. If the selected step in the panels variant becomes hidden, the selection moves to the first visible, enabled step without emitting dsChange (#380) ([#434](https://github.com/helvetia-design/system/pull/434))
- **tabs**: Navigation tabs now update the selected tab when a router moves aria-current to another link or replaces the link element (#380) ([#434](https://github.com/helvetia-design/system/pull/434))
- **toggle**
  - Screen readers now announce the toggle as a switch and read out on/off instead of checked/not checked. Tests that find `ds-toggle` with `getByRole('checkbox')` must use `getByRole('switch')`. ([#473](https://github.com/helvetia-design/system/pull/473))
  - The API documentation of the toggle now lists the parts and slots it renders, and no longer mentions a helper slot or help text. ([#447](https://github.com/helvetia-design/system/pull/447))
  - A numeric `value` no longer logs a type error to the console. ([#495](https://github.com/helvetia-design/system/pull/495))
- **toggle/radio**: Changing `value` while the control is checked now updates the submitted form value. ([#495](https://github.com/helvetia-design/system/pull/495))
- **tokens**
  - Make the Figma sync dry run report the same deletions and type-changed recreations a real run would make ([#529](https://github.com/helvetia-design/system/pull/529))
  - New `--ds-button-square-padding-x` token for the horizontal padding of a square button. ([#545](https://github.com/helvetia-design/system/pull/545))
  - Deprecate `--ds-spinner-circle-border-style`: it has no effect since the spinner circle is an SVG stroke. It has no replacement and will be removed in the next major release; remove any override of it. ([#562](https://github.com/helvetia-design/system/pull/562))
- **tooltip**: Pressing Escape on a tooltip inside a modal or drawer now only hides the tooltip. A second Escape closes the dialog. ([#555](https://github.com/helvetia-design/system/pull/555))

### 🧱 Updated Dependencies

- **deps**: dependency updates ( [#442](https://github.com/helvetia-design/system/pull/442))
  - @stencil/core: 4.45.3 → 4.45.5
  - dompurify: 3.4.18 → 3.5.0
  - focus-trap: 8.2.5 → 8.2.6
  - libphonenumber-js: ^1.13.16 → ^1.13.17

### ❤️ Thank You

- [@alinalaura](https://github.com/alinalaura)
- [@davidheimgartner](https://github.com/davidheimgartner)
- [@dependabot](https://github.com/dependabot)
- [@Gerd-Emmanuel](https://github.com/Gerd-Emmanuel)
- [@hirsch88](https://github.com/hirsch88)
- [@VanHoangTran](https://github.com/VanHoangTran)

## 0.2.0

### ✨ Features

- **angular**: Form value accessors no longer react to change/blur events bubbling up from nested form controls. ( [`6c7bedd`](https://github.com/helvetia-design/system/commit/6c7bedd913e158d64d74500e28746e86207a05c1))
  **angular**: Form components no longer log spurious NG0912 ID-collision warnings in dev mode.
  **angular/checkbox**: `ds-checkbox-group` bound to a form now behaves as an array-valued control automatically.
  **angular/checkbox**: `ds-checkbox` now has a value accessor, so `formControlName` binds its checked state as a boolean.

- **context**: New `@helvetia-design/context` package ships this repo's agent docs/skills so other repos can read them instead of copying them in. ( [`6c7bedd`](https://github.com/helvetia-design/system/commit/6c7bedd913e158d64d74500e28746e86207a05c1))

- **a11y**: Correct accessible names added across hint, drawer, popup, snackbar, logo, radio, toggle, carousel items; fixes app-navbar's `aria-expanded`; visible button text used as accessible name; link styles restored in `.ds-content`. Adds `a11yLabel` to `ds-logo`, `alt` to `ds-carousel-item`. ( [`6c7bedd`](https://github.com/helvetia-design/system/commit/6c7bedd913e158d64d74500e28746e86207a05c1))
  **a11y**: Icon-only triggers on button/close/hint/tooltip now show a tooltip with the accessible name instead of the native title tooltip; `ds-button` gains `tooltipPlacement`.

- **button**: brand-icon variant's `brandSize` now only accepts `lg` (unset = base) — `sm` removed; `size` is ignored when `brandIcon` is set. Disabled now greys out the brand icon; loading shows a spinner in its place. ( [`6c7bedd`](https://github.com/helvetia-design/system/commit/6c7bedd913e158d64d74500e28746e86207a05c1))
  **button**: Disabled while loading or inside a disabled fieldset; stays focused while loading.
  **button**: While loading, keeps focus and announces "<name>, loading" via a live region instead of leaking the spinner's label into the accessible name.
  **button**: A link button with no `download` set now opens its `href` instead of saving it as a file.
  **close**: Removed the `sm` size — its 14×14 hit target was below WCAG's 24×24 minimum.

- **card**: Adds `href` for a keyboard-accessible stretched link on clickable cards. ( [`6c7bedd`](https://github.com/helvetia-design/system/commit/6c7bedd913e158d64d74500e28746e86207a05c1))
  **card**: Wide teaser layout now applies to `image-teaser="wide-left"`; removed an undocumented legacy color mapping (legacy colors now map via the Baloise migration skill's color table).
  **card**: Now the positioned ancestor for light-DOM popups anchored inside it, so they align with their trigger.
  **card**: Corner-positioned badges/tags nested in `ds-card-header` keep their position.

- **carousel**: Accepts a per-breakpoint `itemsPerView` string, e.g. `"1 tablet:2 desktop:3"`. ( [`6c7bedd`](https://github.com/helvetia-design/system/commit/6c7bedd913e158d64d74500e28746e86207a05c1))
  **carousel**: New large-below controls variant with round scroll buttons centered under the track.
  **carousel**: Now styled through its own design tokens; `--carousel-scroll-fade-bg` is renamed to `--carousel-scroll-fade-background` — update custom CSS using it. Inactive scroll button is slightly more visible (opacity 0.35 → 0.4).
  **carousel**: Tile edge-fade now aligns with the track edge when no arrow buttons are shown.
  **carousel**: Removed an unused color variant and background styling on tiles.
  **carousel**: Tile items can now be selected with Enter and Space.
  **carousel**: Can be scrolled to a preset/changed value and emits `dsChange` on swipe/arrow navigation; sets up before first render to avoid a redundant re-render.
  **tabs/carousel/segment**: No longer throw in environments without `ResizeObserver`/`IntersectionObserver`, such as jsdom.

- **core**: Stacked overlays now share a single scroll lock. ( [`6c7bedd`](https://github.com/helvetia-design/system/commit/6c7bedd913e158d64d74500e28746e86207a05c1))
  **core**: Form controls emit change/input/focus/blur only on real user interaction, not programmatically.
  **core**: SSR output now includes the global reset stylesheet in each shadow root (~+2.5 KB per shadow root), removing leftover UA margins.
  **core**: Re-initializing the design system no longer discards the existing global config.
  **core**: `waitForDesignSystem` now correctly matches `ds-*` elements.
  **core**: Invalid prop values are now logged as a warning during SSR instead of crashing it.
  **core**: Fixed `debounce` piling up extra delay after reconnects/prop changes.
  **core**: Exports `Logger`, `Loggable`, `LogInstance`, the property validator decorators and `DsComponentInterface`.

- **logo**: `color` prop replaced by boolean `inverted` — change `color="inverted"` to `inverted`; `color="primary"` removed. ( [`6c7bedd`](https://github.com/helvetia-design/system/commit/6c7bedd913e158d64d74500e28746e86207a05c1))
  **logo**: Defaults to the Helvetia brand; Baloise is now secondary.
  **divider**: `color="inverted"` replaced by boolean `inverted`, combinable with any color; `--ds-divider-color-inverted` renamed to `--ds-divider-color-inverted-default` (new `-inverted-primary`/`-inverted-secondary` added).
  **stack/grid**: `ds-stack` gains `align="stretch"`; `ds-grid` gains `row-gap-{none…4xl}` classes.
  **accordion**: Adds a `disabled` prop.
  **accordion**: Emits `dsToggle`/`dsClosed` when a sibling in the group closes.
  **list/item**: Link variant now emits `dsClick`.
  **picture**: Adds a radius token and a new `is-sm` size variant.

- **app-navbar**: Now styled through its own design tokens; `--ds-app-navbar-light-background` is renamed to `--ds-app-navbar-light-layout-background` — update custom CSS using it. Also fixes the desktop menu underline, which wasn't rendering. ( [`6c7bedd`](https://github.com/helvetia-design/system/commit/6c7bedd913e158d64d74500e28746e86207a05c1))
  **app-navbar**: Releases its scroll lock and focus trap when the sidebar closes, including on a breakpoint change.
  **app-navbar**: Fixed brand link color contrast in the default (dark) variant.
  **app-footer**: Now styled through its own design tokens (no visible change), and fixes the language picker's text color.
  **app-footer**: Legal text now switches together with the links when the language changes.

- **modal**: Now styled through its own design tokens; `modal-width` no longer defaults to 640px, so a custom width now actually applies. ( [`6c7bedd`](https://github.com/helvetia-design/system/commit/6c7bedd913e158d64d74500e28746e86207a05c1))
  **modal**: Closes only when both press and release happen on the backdrop, not when starting on the dialog padding.
  **popup**: `role` prop is renamed to `panelRole` (attribute `panel-role`) so the role only applies to the panel — update any `ds-popup` usage of `role`.
  **popup**: Moves focus in on open, Escape closes only the topmost popup, backdrop clicks work with a focus trap, `aria-modal` only set when focus is trapped, trigger keeps ARIA after DOM moves.
  **alert**: No longer throws when created without a close/action handler.
  **alert-container**: Alerts added while `removeAll` is in progress are no longer dropped.
  **alert/toast/snackbar**: IDs are now generated with a counter instead of `crypto.randomUUID` (unavailable outside secure contexts).
  **toast/snackbar**: Clicking the action button now navigates to `actionHref`.
  **toast**: Timer starts only once shown, pauses on keyboard focus, no longer closes early after repeated pausing.
  **tooltip/slider/tabs/modal/drawer/carousel**: Keep working correctly after being moved in the DOM.
  **tabs/steps/data/modal/hint**: Server-rendered content stays in its named slot, no hydration shift.

- **styles**: Removed the unbuilt UnoCSS preset export and its stale doc example, so the package installs cleanly outside the monorepo. ( [`6c7bedd`](https://github.com/helvetia-design/system/commit/6c7bedd913e158d64d74500e28746e86207a05c1))
  **styles**: Added `letter-spacing-*`, `text-decoration-*` and `text-transform-*` utility classes.
  **number-input**: A stray comma is now read as the decimal separator in German/French Swiss locales.

- **testing**: Adds `getFormEntries`/`resetForm` helpers for native form tests. ( [`6c7bedd`](https://github.com/helvetia-design/system/commit/6c7bedd913e158d64d74500e28746e86207a05c1))
  **testing**: Adds SSR screenshot helpers.
  **deps**: Routine dependency updates (Stencil, SWC helpers, DOMPurify, focus-trap, libphonenumber-js, slim-select).

- **tokens**: Figma variable sync is more reliable: keeps name-matched variables, pins the backfill to the synced commit, recovers from unknown variable IDs. ( [`6c7bedd`](https://github.com/helvetia-design/system/commit/6c7bedd913e158d64d74500e28746e86207a05c1))
  **tokens**: PRs that remove/rename a core token still referenced by extension tokens now get a warning.
  **tokens**: Token build now fails on base-build errors instead of silently copying partial CSS.
  **tokens**: Raw `Base.tokens.json`, the Style Dictionary setup and the Toky config are now exported as a second token source.
  **tokens**: Typography tokens gained required `letterSpacing`, `textDecoration`, `textTransform` values.
  **tokens**: Pagination's dots badge sizing now comes from tokens instead of hardcoded values.

- **tooltip**: Dismiss on Escape, stay open while the pointer is over it, keep the trigger's existing accessible description. ( [`6c7bedd`](https://github.com/helvetia-design/system/commit/6c7bedd913e158d64d74500e28746e86207a05c1))
  **tooltip**: Long content now wraps and stays inside the viewport instead of overflowing.
  **tooltip**: Fixed a leak where it (and the progress bar) kept window/trigger listeners after being removed.
  **hint**: Trigger's tooltip is disabled while its panel is open.
  **hint**: Styled through renamed tokens — `--hint-trigger-color-background-*` → `--hint-trigger-color-icon-*`, `--hint-trigger-p` → `--hint-trigger-padding` — update custom CSS using these. Adds a pressed-state color and a max-width token.

- **skills**: Migrated Baloise checkbox and radio groups keep their visual markers (check mark / round icon) and correctly hide/show the trigger for tile layouts. ( [`6c7bedd`](https://github.com/helvetia-design/system/commit/6c7bedd913e158d64d74500e28746e86207a05c1))
  **skills**: Migrated carousel items only get wrapped in a link or button when the legacy markup did.
  **skills**: `bal-popover` now migrates to `ds-popup`; `bal-nav` and `bal-stage` are reported as migratable.
  **skills**: Scans now correctly handle a nested template literal containing an apostrophe.
  **skills**: Cleanup keeps `css/core` when a core class sits in interpolations, quoted keys, `HostBinding` or `Renderer2` calls.
  **skills**: Cleanup no longer reports ready while an `HTMLBal*Element` type remains.
  **skills**: Button migration binds color to the same condition as the nav-highlight check, so the current nav entry stays highlighted.
  **skills**: Cleanup only skips build-output folders that sit directly beside the `package.json` producing them, so source folders like `src/app/coverage` are scanned.
  **skills**: Content migration now tells consumers to move `horizontal-reverse` to `row-reverse` and `vertical-reverse` to `column-reverse`.
  **skills**: Migration maps `close`, `text`, `button`, `tag` and `badge` to today's props and values.
  **skills**: Cleanup marks the legacy config call as legacy-config and points to Assets instead of asking for manual deletion.
  **skills**: Migration lists `bal-check`, `bal-switch` and `bal-radio-icon` under byHand, so Detect stops suggesting checkbox/radio for them.

### 🩹 Fixes

- **datepicker**: Renders a single calendar after SSR hydration in inline and popup mode. ( [`6c7bedd`](https://github.com/helvetia-design/system/commit/6c7bedd913e158d64d74500e28746e86207a05c1))
  **datepicker**: Calendar view-switch button's accessible name now includes the visible month and year.
  **select/datepicker**: Rebuild their dropdown/calendar/mask correctly after being moved in the DOM.
  **select**: Opens on a mouse click even when the browser requests reduced motion.
  **slider**: Fixed a duplicated thumb/track after SSR hydration.

- **file-upload**: `accept` now matches like the native input (extensions, type wildcards, exact MIME types); with `multiple` off, only one file from a multi-file drop is kept. ( [`6c7bedd`](https://github.com/helvetia-design/system/commit/6c7bedd913e158d64d74500e28746e86207a05c1))
  **file-upload**: Submits selected files with the surrounding form and restores the initial files on form reset.
  **table**: Widened the `ag-grid-community` peer range (33–36) and builds as CommonJS.
  **content**: `row-reverse`/`column-reverse` now actually render reversed; deprecated `horizontal-reverse`/`vertical-reverse` work again.
  **data**: Fixed disabled item text contrast.
  **data**: Fixed horizontal layout in Firefox/Safari.
  **brand-icon**: Recolors direct-child/uppercase-hex SVG fills correctly, including for button brand colors.
  **root**: `.lcp-wait` elements keep their own `display` value after load.
  **tag**: `position` prop now also reflects to an attribute, so card positioning works when set as a property (React/Angular).

- **forms**: Input, textarea, number-input, datepicker, checkbox, checkbox-group, radio-group, segment and toggle now submit their visible value correctly with native forms. `ds-checkbox-group` now submits one entry per checked option (was a joined string); radios inside `ds-radio-group` no longer submit their own entries. ( [`6c7bedd`](https://github.com/helvetia-design/system/commit/6c7bedd913e158d64d74500e28746e86207a05c1))
  **forms**: `required="false"` is now honoured (previously read as `true`).
  **forms**: Disabled controls reflect their state and honour a disabled fieldset, so they're excluded from submission.
  **radio-group/checkbox-group**: A radio/checkbox keeps its own disabled/readonly state even inside an enabled group; readonly radios are skipped in arrow-key navigation; a disabled group no longer submits its checked options.
  **pagination/radio-group/segment**: Keyboard interaction is blocked when disabled or read-only; also fixes pagination's ellipsis, empty state and focus order.

- **pagination**: Padded the dots pill so 4–5 dots no longer touch its edge. ( [`6c7bedd`](https://github.com/helvetia-design/system/commit/6c7bedd913e158d64d74500e28746e86207a05c1))
  **pagination**: Fixed the dots gap not applying to rows of 5 or fewer pages.

- **spinner**: Reserves its size before the animation loads — no shift on hydration or when disabled. ( [`6c7bedd`](https://github.com/helvetia-design/system/commit/6c7bedd913e158d64d74500e28746e86207a05c1))
  **spinner**: Slows down for `prefers-reduced-motion`.
  **spinner**: Cleans up its animation and pending frames properly when removed or re-triggered.
  **spinner**: Visible label now gets correct typography and color, including inverted.
  **input**: A masked input stays empty instead of showing "undefined" when cleared or valueless.
  **input**: Shows the inverted loading spinner style on disabled fields.
  **item**: Disabled link items no longer carry `href`, are announced as disabled links; accordion items can now be disabled.
  **item**: A link with a bare `download` attribute now saves the file instead of opening it.
  **item**: Accordion no longer nests the label heading inside its own heading; `label-level` now sets the accordion's heading level.

- **playwright**: Declares its dependencies, ships type definitions and builds as CommonJS, so it installs and imports correctly outside this monorepo. ( [`6c7bedd`](https://github.com/helvetia-design/system/commit/6c7bedd913e158d64d74500e28746e86207a05c1))

### ❤️ Thank You

- [@alinalaura](https://github.com/alinalaura)
- [@davidheimgartner](https://github.com/davidheimgartner)
- [@Envaya](https://github.com/Envaya)
- [@Gerd-Emmanuel](https://github.com/Gerd-Emmanuel)
- [@hirsch88](https://github.com/hirsch88)
- [@VanHoangTran](https://github.com/VanHoangTran)

## 0.1.0

### ✨ Features

- **core/button**: Add the a11yCurrent prop to ds-button and forward aria-current to the native element ( [#204](https://github.com/helvetia-design/system/pull/204))

### 🩹 Fixes

- **core/input**: Document the start and end slots of ds-input ( [#215](https://github.com/helvetia-design/system/pull/215))

- **core/form**: Let ds-input, ds-select, ds-datepicker and the other field-based form controls shrink below the native input width, so narrow .ds-form-col columns no longer overflow or wrap ( [#150](https://github.com/helvetia-design/system/pull/150))

- **ds-stack**: Replace the invalid size `xxl` with `2xl` in the `space`, `space-row`, `space-column`, `p`, `px` and `py` props. `xxl` never produced any spacing because no matching style existed, and it is no longer accepted; use `2xl`. The legacy size `xx-small` now resolves to `2xs` instead of `3xs`, which also affects `ds-divider`, where `3xs` is not a valid space. ( [#108](https://github.com/helvetia-design/system/pull/108))

- **core/counter**: Document the `invalid-text` slot of ds-counter, which it already rendered through the shared field ( [#217](https://github.com/helvetia-design/system/pull/217))

- **ds-heading, ds-card-subtitle**: Remove the `color` prop and the `HeadingColor` type (breaking). `color="primary"` was identical to the default and `color="inverted"` never painted a colour, so use the existing `inverted` prop instead. In CSS-only mode, the `is-primary` class is removed. **skills**: Update the ds-heading migration so legacy `color` values are dropped and `white` becomes `inverted`. ( [#110](https://github.com/helvetia-design/system/pull/110))

- **core/stack**: Add reverse direction classes to ds-stack ( [#107](https://github.com/helvetia-design/system/pull/107))

### 🧱 Updated Dependencies

- **deps**: dependency updates ( [#123](https://github.com/helvetia-design/system/pull/123))
  - dompurify: 3.4.16 → 3.4.17

### ❤️ Thank You

- [@alinalaura](https://github.com/alinalaura)
- [@dependabot](https://github.com/dependabot)
- [@Gerd-Emmanuel](https://github.com/Gerd-Emmanuel)

## 0.0.6

🎉 First official release of the Helvetia Design System, built on the foundation of the Baloise Design System.

### ✨ What's New

- **Multi-brand token architecture** — tokens defined once and synced across web, iOS, Android, and Figma
- **Shadow DOM style isolation** — components ship sealed-off styling that drops cleanly into any app
- **SSR support** — render components to HTML on the server, no framework required
- **More CSS-only components** — a growing set of components that work without JavaScript
- **Improved accessibility** — components updated to better meet WCAG 2.2 AA
- **React integration** — new `useModal`, `useToast`, `useSnackbar` hooks and `DsRootProvider`
- **Cyber Resilience Act readiness** — SBOM generation, automated dependency scanning, documented security policy

See the [What's New](https://helvetia-design.vercel.app/?path=/docs/what-s-new--what-s-new) page for the full rundown.

### ❤️ Thank You

- [@dependabot](https://github.com/dependabot)
- [@hirsch88](https://github.com/hirsch88)
- [@alinalaura](https://github.com/alinalaura)
- [@Envaya](https://github.com/Envaya)
- [@triggertoo](https://github.com/triggertoo)
- [@MarlonLeu](https://github.com/MarlonLeu)
