# Changelog

All notable changes to this project will be documented in this file.

> 👋 **Welcome to the Helvetia Design System!** Coming from the Baloise Design System? Have a look at our
> [migration guide](https://helvetia-design.vercel.app/?path=/docs/development-migrations-from-baloise--from-baloise) to get started.

## 1.0.0

### 🌟 Highlights

- **analytics**: New package `@helvetia-design/analytics` turns `ds*` events into tracking records for Adobe, Google Analytics 4 or your own adapter.
- **bar-chart**: New `ds-bar-chart` component for vertical and horizontal bars, with tooltip, legend, data labels and data table.
- **container**: New `is-narrow` and `is-full` variants for forms and dashboards; `is-compact` and `is-fluid` are deprecated aliases.
- **core**: Select and datepicker open in a bottom drawer on screens narrower than 1024px.
- **styles**: New `@sm:` `@md:` `@lg:` `@xl:` utility prefixes and `md` `lg` `xl` SCSS mixins start at 0, 768, 1024 and 1600 px.

### ⚠️ Migration

- **accordion-list**: Row panels no longer have `role="region"`; update tests that find a row's content with `getByRole('region')`. ([#528](https://github.com/helvetia-design/system/pull/528))
- **ag-grid**: The package now ships as ES modules only and works with Vite; replace `require('@helvetia-design/ag-grid')` with `import`. ([#661](https://github.com/helvetia-design/system/pull/661))
- **button**: `brandIcon` and `brandSize` are removed; use `ds-brand-button` with `color` (no `brand-` prefix), `icon` and `size="lg"`. ([#494](https://github.com/helvetia-design/system/pull/494))
- **button**: `--ds-button-brand-icon-padding` is renamed to `--ds-brand-button-padding`, and `.ds-button.has-brand-icon` to `.ds-button.ds-brand-button`. ([#494](https://github.com/helvetia-design/system/pull/494))
- **button-group**: A column group without `align` now starts left instead of centered; add `align="center"` to keep it centered. ([#494](https://github.com/helvetia-design/system/pull/494))
- **core**: Notification, toast and snackbar no longer read out their buttons with every message; tests must find `role="alert"` or `role="status"` inside them, e.g. `locator('ds-toast').getByRole('alert')`. ([#440](https://github.com/helvetia-design/system/pull/440))
- **core**: Server-rendered pages are about 12% smaller; with a nonce-based `style-src`, add `<meta name="csp-nonce">` to the `<head>`. ([#496](https://github.com/helvetia-design/system/pull/496))
- **core**: The `dsCloseClick` detail of notification, toast and snackbar is typed `void` instead of `MouseEvent`; it was always `null`. ([#550](https://github.com/helvetia-design/system/pull/550))
- **core**: Remove any reads of `event.detail` in `dsCloseClick` handlers of those components. ([#550](https://github.com/helvetia-design/system/pull/550))
- **datepicker**: The `DATEPICKER_COLORS` export is removed; the `DatepickerColor` type stays. ([#497](https://github.com/helvetia-design/system/pull/497))
- **hint**: `closeLabel` has no effect anymore because the × is translated automatically; remove it. ([#557](https://github.com/helvetia-design/system/pull/557))
- **list**: The accordion use case of `ds-list` and `ds-item` is removed: `variant="accordion"`, the `accordion*` props, the `dsAccordion*` events and the `accordion-content` slot; use `ds-accordion-list` rows. ([#441](https://github.com/helvetia-design/system/pull/441))
- **list**: The `accordion` and `nested-accordion` list variants, the CSS-only `li details` accordion and `--ds-list-item-accordion-padding-y` are removed too. ([#441](https://github.com/helvetia-design/system/pull/441))
- **progress-bar**: The track now has rounded corners; set the new `fullWidth` prop to keep a square track that spans the screen. ([#450](https://github.com/helvetia-design/system/pull/450))
- **radio**: `ds-radio` no longer sets `aria-checked`, `aria-disabled` or `aria-invalid` on itself; tests must check its inner input. ([#474](https://github.com/helvetia-design/system/pull/474))
- **steps**: In navigation mode, disabled steps can't be focused or followed; set `aria-current="step"` on the current page's link. ([#530](https://github.com/helvetia-design/system/pull/530))
- **tag**: The close button is named after the tag, e.g. "Remove Apple"; update tests that match "Close" or "Schliessen". ([#516](https://github.com/helvetia-design/system/pull/516))
- **toast**: Toasts follow the layout container width with a new `container` option; the `detail-page`, `blog-page` and `wide` values are removed. ([#557](https://github.com/helvetia-design/system/pull/557))
- **toggle**: Screen readers announce a switch with on and off; tests using `getByRole('checkbox')` for `ds-toggle` must use `getByRole('switch')`. ([#473](https://github.com/helvetia-design/system/pull/473))

### 💥 Breaking Change

- **button**
  - New `disabledInteractive` prop keeps a disabled-looking button focusable so a hint can explain why, and new `setFocus()` method. ([#557](https://github.com/helvetia-design/system/pull/557))
  - A hint on a `disabledInteractive` button shows its state icon after the label and opens as a drawer on touch. ([#557](https://github.com/helvetia-design/system/pull/557))
- **card**: Separators in grey and colored cards are primary instead of grey; the same goes for `outline-*` notifications. ([#557](https://github.com/helvetia-design/system/pull/557))
- **core**
  - New `ds-status-label` for states; `ds-tag` and `ds-badge` are reworked, one pill and one job each. - Tag: the `success`, `info`, `warning` and `danger` colors moved to `ds-status-label`. New `white` color, `icon`, `count` and `selectable`. `md` is now `base`, `closable` works on `base` only, and `lg` is display-only. The `position` prop is removed. - Badge: the number goes in `value` (no more default slot), with new `label` and `max`, new colors and an `xs` size. The `position` prop is removed. A dot (no value or icon) is meant for `danger`, `primary`, `info` and `success`; other colors log a warning. - Card: new `badge` and `label` slots, placed with `labelPosition`. - Button, tabs and segment: a badge sits inline after the label. Segment items get `badge` and `badgeLabel`. - Close: new `action` (`close` or `remove`) and `subject`; corners now match the button (no circle). - Removed tag tokens: `--ds-tag-radius`, `--ds-tag-default-*`, `--ds-tag-close-gap`, and the `md` and old color tokens. - See the migration guide "Tag, Status label and Badge". ([#508](https://github.com/helvetia-design/system/pull/508))
  - Components inside a toast, hint, notification or `primary` card switch to inverted by themselves, and `invalid` text there stays readable. ([#557](https://github.com/helvetia-design/system/pull/557))
- **hint**
  - The panel is dark like the toast, with the state icon beside the title and a × on every device. ([#557](https://github.com/helvetia-design/system/pull/557))
  - `closeLabel` has no effect anymore because the × is translated automatically; remove it. ([#557](https://github.com/helvetia-design/system/pull/557))
- **list**
  - The accordion use case of `ds-list` and `ds-item` is removed: `variant="accordion"`, the `accordion*` props, the `dsAccordion*` events and the `accordion-content` slot; use `ds-accordion-list` rows. ([#441](https://github.com/helvetia-design/system/pull/441))
  - The `accordion` and `nested-accordion` list variants, the CSS-only `li details` accordion and `--ds-list-item-accordion-padding-y` are removed too. ([#441](https://github.com/helvetia-design/system/pull/441))
- **notification**: Default and state colors are now dark like the toast, with status icons that screen readers announce. ([#557](https://github.com/helvetia-design/system/pull/557))
- **snackbar**: Snackbars get a state-colored left border, an icon shape per state and a square collapsed button on mobile. ([#557](https://github.com/helvetia-design/system/pull/557))
- **toast**
  - Each toast gets a state-colored bottom border, and danger and action toasts stay until closed. ([#557](https://github.com/helvetia-design/system/pull/557))
  - Toasts follow the layout container width with a new `container` option; the `detail-page`, `blog-page` and `wide` values are removed. ([#557](https://github.com/helvetia-design/system/pull/557))

### ✨ Features

- **accordion**
  - New `inverted` prop for accordions on dark backgrounds. ([#441](https://github.com/helvetia-design/system/pull/441))
  - `button-size="xl"` is deprecated and renders as `lg`; use `lg` instead. ([#540](https://github.com/helvetia-design/system/pull/540))
  - Button-mode accordions honor `marker="none"` and rotate the caret again when reopened. ([#540](https://github.com/helvetia-design/system/pull/540))
  - Animations no longer get stuck after an interrupted transition or a reduced-motion switch. ([#506](https://github.com/helvetia-design/system/pull/506))
  - Disabled accordions and accordion-list rows look disabled, also in button mode, and ignore hover and press. ([#528](https://github.com/helvetia-design/system/pull/528))
  - Nested accordions no longer show each other's open state. ([#496](https://github.com/helvetia-design/system/pull/496))
- **accordion-list**: Row panels no longer have `role="region"`; update tests that find a row's content with `getByRole('region')`. ([#528](https://github.com/helvetia-design/system/pull/528))
- **ag-grid**: The package now ships as ES modules only and works with Vite; replace `require('@helvetia-design/ag-grid')` with `import`. ([#661](https://github.com/helvetia-design/system/pull/661))
- **alert-container**: The `animated` prop is deprecated and does nothing. It is removed in 1.0.0. ([#550](https://github.com/helvetia-design/system/pull/550))
- **analytics**: New package `@helvetia-design/analytics` turns `ds*` events into tracking records for Adobe, Google Analytics 4 or your own adapter. ([#630](https://github.com/helvetia-design/system/pull/630))
- **app-footer**: Links, social links or a logo added after the page has loaded now show up. ([#500](https://github.com/helvetia-design/system/pull/500))
- **app-navbar**
  - The documented `nav`, `hamburger` and `sidebar` parts now exist, so `::part()` styling works. ([#550](https://github.com/helvetia-design/system/pull/550))
  - The German label of the close button uses Swiss spelling ("schliessen"). ([#510](https://github.com/helvetia-design/system/pull/510))
- **badge**: The pulse stops after two cycles and does not run at all with reduced motion. ([#506](https://github.com/helvetia-design/system/pull/506))
- **bar-chart**: New `ds-bar-chart` component for vertical and horizontal bars, with tooltip, legend, data labels and data table. ([#613](https://github.com/helvetia-design/system/pull/613))
- **brand-button**: New `ds-brand-button`, a brand-colored tile with an icon above its label. ([#494](https://github.com/helvetia-design/system/pull/494))
- **brand-icon**: The brand-icon types are renamed to `BrandIconColor` and `BrandIconSize`. The package root now exports `IconColor` and `IconSize` as the `ds-icon` types, and the `IconColor1` and `IconSize1` aliases are gone. Import `BrandIconColor` and `BrandIconSize` for `ds-brand-icon`. ([#517](https://github.com/helvetia-design/system/pull/517))
- **button**
  - Square buttons without an accessible name log a warning, no longer show `iconRight`, and size their icon consistently. ([#545](https://github.com/helvetia-design/system/pull/545))
  - Screen readers now hear the expanded or collapsed state when you set `aria-expanded` on the button. ([#659](https://github.com/helvetia-design/system/pull/659))
  - The icon on an inverted button stays visible in forced colors (high contrast) mode. ([#659](https://github.com/helvetia-design/system/pull/659))
  - `brandIcon` and `brandSize` are removed; use `ds-brand-button` with `color` (no `brand-` prefix), `icon` and `size="lg"`. ([#494](https://github.com/helvetia-design/system/pull/494))
  - `--ds-button-brand-icon-padding` is renamed to `--ds-brand-button-padding`, and `.ds-button.has-brand-icon` to `.ds-button.ds-brand-button`. ([#494](https://github.com/helvetia-design/system/pull/494))
- **button-group**
  - A column group without `align` now starts left instead of centered; add `align="center"` to keep it centered. ([#494](https://github.com/helvetia-design/system/pull/494))
  - Buttons in a wide row share the row instead of stacking. ([#494](https://github.com/helvetia-design/system/pull/494))
- **carousel**
  - With reduced motion on, the carousel no longer glides after a drag. ([#506](https://github.com/helvetia-design/system/pull/506))
  - New `count` and `i18nSlide` props on `ds-carousel-item` label slides as "2 of 3". ([#448](https://github.com/helvetia-design/system/pull/448))
  - `items-per-view` takes `@md:`, `@lg:` and `@xl:` prefixes, such as `"1 @md:2 @lg:3"`; `tablet:` and `desktop:` are deprecated. ([#662](https://github.com/helvetia-design/system/pull/662))
  - The page no longer jumps to a carousel below the fold when it loads or its value changes. ([#496](https://github.com/helvetia-design/system/pull/496))
  - Switching `variant` at runtime keeps the arrows and the selected item in sync. ([#500](https://github.com/helvetia-design/system/pull/500))
- **checkbox**: Changing `value` on a checked checkbox updates the submitted value, and a numeric `value` no longer logs an error. ([#497](https://github.com/helvetia-design/system/pull/497))
- **close**: New `closeLabel` prop sets the name screen readers announce and the tooltip text. ([#516](https://github.com/helvetia-design/system/pull/516))
- **container**
  - New `is-narrow` and `is-full` variants for forms and dashboards; `is-compact` and `is-fluid` are deprecated aliases. ([#660](https://github.com/helvetia-design/system/pull/660))
  - The gutter now grows with the viewport and the max width applies at every width; the default container is 96 px wider. ([#660](https://github.com/helvetia-design/system/pull/660))
- **content**: `layout` and `alignment` on `ds-content` and `alignment` on `ds-stack` are deprecated; use `direction` and `align`. ([#500](https://github.com/helvetia-design/system/pull/500))
- **core**
  - Notification, toast and snackbar no longer read out their buttons with every message; tests must find `role="alert"` or `role="status"` inside them, e.g. `locator('ds-toast').getByRole('alert')`. ([#440](https://github.com/helvetia-design/system/pull/440))
  - Notification, toast and snackbar get a `headingLevel` prop; the default stays `h2`. ([#440](https://github.com/helvetia-design/system/pull/440))
  - App navbar and app footer use the gutter of their `container` value, so they line up with the page. ([#660](https://github.com/helvetia-design/system/pull/660))
  - All components share calm animation speeds, and checkbox, radio, toggle, button, link and menu items react faster. ([#506](https://github.com/helvetia-design/system/pull/506))
  - With reduced motion on, overlays fade instead of slide, dropdowns open instantly, and carousel and tabs jump instead of scroll. ([#506](https://github.com/helvetia-design/system/pull/506))
  - Select and datepicker open in a bottom drawer on screens narrower than 1024px. ([#583](https://github.com/helvetia-design/system/pull/583))
  - Server-rendered pages are about 12% smaller; with a nonce-based `style-src`, add `<meta name="csp-nonce">` to the `<head>`. ([#496](https://github.com/helvetia-design/system/pull/496))
  - The `dsCloseClick` detail of notification, toast and snackbar is typed `void` instead of `MouseEvent`; it was always `null`. ([#550](https://github.com/helvetia-design/system/pull/550))
  - Remove any reads of `event.detail` in `dsCloseClick` handlers of those components. ([#550](https://github.com/helvetia-design/system/pull/550))
  - The breakpoints util and Angular `DsBreakpointsService` get `sm`, `md`, `lg` and `xl` keys. ([#656](https://github.com/helvetia-design/system/pull/656))
  - `a11y-*` HTML attributes (`a11y-label`, `a11y-title`, `a11y-controls`, `a11y-current`, `a11y-haspopup`, `a11y-description`) now work on button, brand-button, card and logo. ([#659](https://github.com/helvetia-design/system/pull/659))
  - Grid and form columns take `@sm:`, `@md:`, `@lg:` and `@xl:` sizes such as `@md:is-6`; the device prefixes like `tablet:` are deprecated. ([#662](https://github.com/helvetia-design/system/pull/662))
  - Required form controls that are empty now block form submit. `required` is on by default for many controls, so set `required="false"` where an empty value is valid. ([#548](https://github.com/helvetia-design/system/pull/548))
  - New `@helvetia-design/core/ssr` export with `ssrRenderOptions` and `ssrSerializeShadowRoot` for server rendering in CMS and plain HTML pages. ([#496](https://github.com/helvetia-design/system/pull/496))
  - Server-rendered components look the same before and after the page loads, and no longer pick up styles from page element ids. ([#496](https://github.com/helvetia-design/system/pull/496))
  - An unknown language in `language`, `allowed-languages` or `fallback-language` is ignored with a warning instead of breaking carousel and footer. ([#500](https://github.com/helvetia-design/system/pull/500))
- **counter**: `--counter-value-animation-duration` now changes the speed of the value slide. ([#506](https://github.com/helvetia-design/system/pull/506))
- **data-item**: Screen readers announce the value together with its label. ([#500](https://github.com/helvetia-design/system/pull/500))
- **datepicker**
  - The `DATEPICKER_COLORS` export is removed; the `DatepickerColor` type stays. ([#497](https://github.com/helvetia-design/system/pull/497))
  - `allowedDates` logs an error for anything but a function, and resetting another form no longer clears a typed date. ([#497](https://github.com/helvetia-design/system/pull/497))
- **deps**: `@helvetia-design/core` now depends on `d3-array`, `d3-scale`, `d3-shape` and `d3-time`. ([#539](https://github.com/helvetia-design/system/pull/539))
- **docs**: New Breakpoints migration guide lists the old and new prefixes, the lost variants and the px/em drift. ([#657](https://github.com/helvetia-design/system/pull/657))
- **file-upload**
  - A disabled file upload no longer submits its files with the form. ([#497](https://github.com/helvetia-design/system/pull/497))
  - File sizes follow the locale, and removing a file no longer changes the list of an earlier `dsChange` event. ([#497](https://github.com/helvetia-design/system/pull/497))
  - File upload now respects a disabled fieldset. ([#548](https://github.com/helvetia-design/system/pull/548))
- **grid**: `mobile:is-offset-four-fifths` now offsets a column by 80% on mobile. The misspelled `mobile-offset-four-fifths` still works but is deprecated and will be removed in 1.0.0. ([#559](https://github.com/helvetia-design/system/pull/559))
- **heading**
  - A wrapping heading with `auto-level` no longer loses its font size. ([#500](https://github.com/helvetia-design/system/pull/500))
  - A one-line heading with `auto-level` no longer shrinks to a smaller size. ([#559](https://github.com/helvetia-design/system/pull/559))
- **hint**: `toggle()` now resolves after the panel has opened or closed. ([#516](https://github.com/helvetia-design/system/pull/516))
- **icon**: An unknown or cleared `name` without `src` or `svg` now clears the icon instead of keeping the previous one. ([#517](https://github.com/helvetia-design/system/pull/517))
- **icon/brand-icon**
  - New `a11yLabel` prop names an icon that carries meaning, so screen readers announce it. Icons stay hidden from screen readers by default. ([#517](https://github.com/helvetia-design/system/pull/517))
  - Icons loaded with `src` now always show the latest file, even when an older request answers last, and they clear when `src` or `svg` is removed. ([#517](https://github.com/helvetia-design/system/pull/517))
- **label**: `I18nDsLabel` is renamed to `i18nDsLabel`; the old name still works but is deprecated. ([#497](https://github.com/helvetia-design/system/pull/497))
- **line-chart**: New `ds-line-chart` component for time series and category data, with tooltip, legend, timeline and data table; `markers` shows the point markers always, on hover or never. It looks like the line chart in the Helvetia pattern library, including the legend box with its title and the shaded area under a hovered series. ([#539](https://github.com/helvetia-design/system/pull/539))
- **logo**: The animated logo no longer restarts on unrelated updates, such as a size or breakpoint change, and removed logos no longer stay in memory. ([#517](https://github.com/helvetia-design/system/pull/517))
- **modal**: Focus and page interaction come back as soon as the closing animation ends; same for drawer and popup. ([#506](https://github.com/helvetia-design/system/pull/506))
- **number-input**: Pasting text that is not a number no longer leaves it in the field. ([#495](https://github.com/helvetia-design/system/pull/495))
- **pagination**: Page buttons are announced as "Page 3" with the current page marked, and the dots read as "3 of 10". ([#510](https://github.com/helvetia-design/system/pull/510))
- **phone-input**: Resetting the form restores the phone number even when another reset listener stops the event. ([#495](https://github.com/helvetia-design/system/pull/495))
- **playwright**
  - `toHaveReceivedEvent`, `toHaveReceivedEventDetail` and `toHaveReceivedEventTimes` now wait for the event and return a promise. Add `await` in front of `expect(spy)` in your tests. ([#624](https://github.com/helvetia-design/system/pull/624))
  - New `DsBarChart` page object. ([#613](https://github.com/helvetia-design/system/pull/613))
  - New motion helpers `mountAnimated`, `recordMotion`, `waitForMotionEnd`, `timeEvent`, `resolvedToken` and `MOVEMENT_PROPERTIES`, plus new modal and drawer page-object methods. ([#506](https://github.com/helvetia-design/system/pull/506))
  - New `FRAME_SLACK` constant; check `timeEvent` durations against `token - FRAME_SLACK` to avoid one-frame flakes. ([#583](https://github.com/helvetia-design/system/pull/583))
  - New `ssrMode()` helper runs SSR tests scoped or mixed, and `waitForServerMarkup()` no longer hangs in Firefox and WebKit. ([#496](https://github.com/helvetia-design/system/pull/496))
  - New `DsSegment.itemLabel(value)`, and `DsNumberInput.assertValue` also accepts a `RegExp`. ([#495](https://github.com/helvetia-design/system/pull/495))
- **popup**
  - The distance to the trigger is now themeable with `--popup-offset`; the default look stays the same. ([#612](https://github.com/helvetia-design/system/pull/612))
  - The backdrop no longer fades when animations are turned off. ([#612](https://github.com/helvetia-design/system/pull/612))
- **progress-bar**: The track now has rounded corners; set the new `fullWidth` prop to keep a square track that spans the screen. ([#450](https://github.com/helvetia-design/system/pull/450))
- **radio**: Changing `value` while checked updates the submitted value. ([#495](https://github.com/helvetia-design/system/pull/495))
- **react**
  - `DsBarChart` also works in Next.js Server Components, where you can pass `data` and the other list props as plain arrays. ([#613](https://github.com/helvetia-design/system/pull/613))
  - `DsLineChart` also works in Next.js Server Components, where you can pass `data` and the other list props as plain arrays. ([#539](https://github.com/helvetia-design/system/pull/539))
  - Server-rendered pages with more than 300 components in one wrapper, such as `DsRoot`, are fully styled. ([#496](https://github.com/helvetia-design/system/pull/496))
- **segment**
  - The selected item is now a white pill with a soft shadow and a thin grey edge, unselected items use a lighter blue, the dividers between items are gone, and vertical items now show their label left-aligned above the description. ([#643](https://github.com/helvetia-design/system/pull/643))
  - `--ds-segment-divider-*` tokens are deprecated and `--mod-segment-divider-*` no longer has an effect. ([#643](https://github.com/helvetia-design/system/pull/643))
  - The selected item stays visible in forced colors (high contrast) mode. ([#659](https://github.com/helvetia-design/system/pull/659))
  - Icon-only items with a description read as "Label, Description" instead of "Label- Description". ([#495](https://github.com/helvetia-design/system/pull/495))
- **select**
  - In the drawer, a searchable select leaves its search field unfocused on open, so the on-screen keyboard stays down until you tap it. ([#583](https://github.com/helvetia-design/system/pull/583))
  - A `tabindex` on `ds-select` applies to the dropdown, and the search texts follow a language change. ([#495](https://github.com/helvetia-design/system/pull/495))
- **skills**
  - The Baloise migration turns `bal-list-item accordion` into `ds-accordion-list` rows and reports the lists to check by hand. ([#441](https://github.com/helvetia-design/system/pull/441))
  - The Baloise migration moves responsive grid columns such as `tablet:is-half` to `@md:is-half`. ([#662](https://github.com/helvetia-design/system/pull/662))
  - The Baloise migration skill now writes `@md:`, `@lg:` and `@xl:` instead of the old breakpoint prefixes and reports the variants that have no replacement. ([#657](https://github.com/helvetia-design/system/pull/657))
- **spinner**
  - The logo spinner pauses while off screen, and a failed animation download no longer throws an error. ([#516](https://github.com/helvetia-design/system/pull/516))
  - The logo stays visible in high-contrast mode and is no longer announced as an unnamed image. ([#562](https://github.com/helvetia-design/system/pull/562))
  - `--spinner-animation-duration` and `--spinner-animation-easing` now work on the spinner circle. ([#562](https://github.com/helvetia-design/system/pull/562))
  - Brands can now turn off the Helvetia logo. When a brand disables it, the spinner shows the circle variation even with variation="logo". ([#450](https://github.com/helvetia-design/system/pull/450))
- **steps**
  - New `circle`, `label` and `connector` parts, and screen readers announce each step's name and status in all languages. ([#530](https://github.com/helvetia-design/system/pull/530))
  - In navigation mode, disabled steps can't be focused or followed; set `aria-current="step"` on the current page's link. ([#530](https://github.com/helvetia-design/system/pull/530))
- **styles**
  - New `@sm:` `@md:` `@lg:` `@xl:` utility prefixes and `md` `lg` `xl` SCSS mixins start at 0, 768, 1024 and 1600 px. ([#656](https://github.com/helvetia-design/system/pull/656))
  - Device breakpoint prefixes, mixins and `mobile`, `tablet`, `desktop` keys are deprecated; use `sm`, `md`, `lg`, `xl`. ([#656](https://github.com/helvetia-design/system/pull/656))
- **tabs**
  - New `indicator` and `scroll-button` parts let you style the selected-tab line and the carousel scroll buttons. ([#599](https://github.com/helvetia-design/system/pull/599))
  - `label` also names the tab list in the panels variant, so several tab groups can be told apart; the same for steps. ([#510](https://github.com/helvetia-design/system/pull/510))
- **tag**: The close button is named after the tag, e.g. "Remove Apple"; update tests that match "Close" or "Schliessen". ([#516](https://github.com/helvetia-design/system/pull/516))
- **toast**: Your own `--toast-animation-transition` or `--snackbar-animation-transition` easing is now kept. ([#506](https://github.com/helvetia-design/system/pull/506))
- **toggle**
  - Screen readers announce a switch with on and off; tests using `getByRole('checkbox')` for `ds-toggle` must use `getByRole('switch')`. ([#473](https://github.com/helvetia-design/system/pull/473))
  - Changing `value` while checked updates the submitted value, and a numeric `value` no longer logs an error. ([#495](https://github.com/helvetia-design/system/pull/495))
- **tokens**
  - New chart tokens for the bars and the focus halo. ([#613](https://github.com/helvetia-design/system/pull/613))
  - Medium to 5XL text sizes now grow smoothly between 360 and 1440 px instead of jumping at the tablet breakpoint. ([#655](https://github.com/helvetia-design/system/pull/655))
  - The `-tablet` text size variables are deprecated and go away in the next major. ([#655](https://github.com/helvetia-design/system/pull/655))
  - Medium to 4XL spacing now grows smoothly between 360 and 1440 px instead of jumping at the tablet breakpoint. ([#658](https://github.com/helvetia-design/system/pull/658))
  - The `-tablet` spacing variables are deprecated and go away in the next major. ([#658](https://github.com/helvetia-design/system/pull/658))
  - Brand token builds keep a fluid token fluid when the brand overrides its min or max. ([#658](https://github.com/helvetia-design/system/pull/658))
  - New motion tokens and reduced-motion mixins let your own components animate like the system. ([#506](https://github.com/helvetia-design/system/pull/506))
  - Select container and file-upload tokens follow the naming order; `--ds-select-container-color-base-border` is now `--ds-select-container-color-border-base`, `--ds-file-upload-drop-zone-border-color-danger` is now `--ds-file-upload-drop-zone-danger-color-border`, and the old names are deprecated. ([#628](https://github.com/helvetia-design/system/pull/628))
  - New `--ds-button-square-padding-x` token for the side padding of square buttons. ([#545](https://github.com/helvetia-design/system/pull/545))
  - New `--ds-link-underline-offset` token for the link underline distance. ([#659](https://github.com/helvetia-design/system/pull/659))
  - New `--ds-radio-tile-hint-reserve` token sets the space a radio tile keeps free for its hint. ([#474](https://github.com/helvetia-design/system/pull/474))
  - New chart tokens for the line chart, with values for the Orange Vacations brand. ([#539](https://github.com/helvetia-design/system/pull/539))
  - `--ds-spinner-circle-border-style` is deprecated; it has no effect, so remove any override. ([#562](https://github.com/helvetia-design/system/pull/562))
- **tooltip**: Waits 500ms before opening on hover; keyboard focus still opens it instantly. ([#450](https://github.com/helvetia-design/system/pull/450))

### 🩹 Fixes

- **accordion**: Disabled accordions and accordion-list rows show grey text and chevron, like disabled list items. ([#553](https://github.com/helvetia-design/system/pull/553))
- **app-footer**: The social, social navigation and footer link labels now follow the configured language. Language names show their correct accents, for example "Français" and "Sprache wählen". ([#558](https://github.com/helvetia-design/system/pull/558))
- **app-navbar**: The `open` prop now follows the menu when it is closed by Escape, backdrop or link click, so setting it to `true` reopens the menu. If you keep `open` in React or Angular state, update it from `dsMenuCloseEnd`, or the menu reopens on the next re-render. An initial `open` now attaches the focus trap and click handling (#380) ([#434](https://github.com/helvetia-design/system/pull/434))
- **button**
  - Screen readers no longer announce an empty status on buttons. ([#448](https://github.com/helvetia-design/system/pull/448))
  - Buttons with `color="link"` show their underline again. ([#545](https://github.com/helvetia-design/system/pull/545))
  - A submit button with `name` adds its `name` and `value` to the submitted form data. ([#426](https://github.com/helvetia-design/system/pull/426))
- **button-group**: Button groups with the default `direction="auto"` now stack vertically at full width on mobile, as documented. ([#637](https://github.com/helvetia-design/system/pull/637))
- **card**
  - Header and actions no longer add extra banner and contentinfo landmarks. ([#475](https://github.com/helvetia-design/system/pull/475))
  - `inverted` alone now gives the blue card, and the subtitle's `bold` and `inverted` props take effect. ([#475](https://github.com/helvetia-design/system/pull/475))
  - A card with `href` now keeps its link name in step with the card title, and warns in the console when the link has no name. ([#560](https://github.com/helvetia-design/system/pull/560))
- **carousel**
  - The tile variant has space between the track and the dot pagination again. ([#529](https://github.com/helvetia-design/system/pull/529))
  - Slides are announced as a translated "Slide x of y" instead of "Previous item". ([#448](https://github.com/helvetia-design/system/pull/448))
- **checkbox**
  - Invalid or disabled tile checkboxes no longer show their tile color, also on hover and press. ([#529](https://github.com/helvetia-design/system/pull/529))
  - Clicking a link or button inside the label no longer toggles the checkbox. ([#425](https://github.com/helvetia-design/system/pull/425))
- **checkbox-group/counter/datepicker/file-upload/input/number-input/phone-input/radio-group/segment/select/slider/textarea/toggle**: An error message given through the `invalid-text` slot now shows the alert icon and is read out by screen readers, like the `invalid-text` prop. ([#560](https://github.com/helvetia-design/system/pull/560))
- **close**: The English label of the close button now reads "Close" instead of "close". ([#626](https://github.com/helvetia-design/system/pull/626))
- **core**
  - Internal changes only: corrected the input API description of the loading and invalid props. ([#591](https://github.com/helvetia-design/system/pull/591))
  - The browser console no longer shows stray "Subject: …" messages. ([#577](https://github.com/helvetia-design/system/pull/577))
  - Internal improvements. ([#529](https://github.com/helvetia-design/system/pull/529))
  - Opening a modal or drawer no longer shows a focus ring and tooltip on its close button. ([#536](https://github.com/helvetia-design/system/pull/536))
  - Bundlers no longer fail on `components/all.js` with a missing `DsDsDatepicker` export; exports are now `DsDatepicker` and `defineDsDatepicker`, and likewise for every component. ([#659](https://github.com/helvetia-design/system/pull/659))
  - Internal only: stronger tests for checkbox, counter, datepicker, file-upload and input. No change to how these components behave. ([#574](https://github.com/helvetia-design/system/pull/574))
  - A 768px wide viewport now gets the tablet layout instead of mobile; mobile ends at 767px. ([#646](https://github.com/helvetia-design/system/pull/646))
- **counter**
  - Screen readers announce the label and description, and read out the new value after each change. ([#448](https://github.com/helvetia-design/system/pull/448))
  - Setting `min` above `max`, even briefly while a framework updates both, no longer throws errors and leaves the value at a random limit. ([#575](https://github.com/helvetia-design/system/pull/575))
  - The buttons stop at `max` or `min` instead of doing nothing when the next step would overshoot. ([#432](https://github.com/helvetia-design/system/pull/432))
- **datepicker**
  - `min` and `max` accept every ISO value Luxon parses again, such as `2026-12-07T10:00:00.000Z` or `2024-06`. The calendar and the typed input apply the same normalized limit, and only unparsable values are ignored. ([#526](https://github.com/helvetia-design/system/pull/526))
  - Dates outside min, max or allowed dates are announced as unavailable. ([#448](https://github.com/helvetia-design/system/pull/448))
  - Keyboard month navigation lands on the right date, and typed dates follow `minYear` and `maxYear` like the calendar. ([#435](https://github.com/helvetia-design/system/pull/435))
  - Changing `allowedDates`, `defaultDate` or the language after render now updates the calendar. ([#435](https://github.com/helvetia-design/system/pull/435))
- **drawer**: A text selection that ends on the backdrop no longer closes the drawer. ([#555](https://github.com/helvetia-design/system/pull/555))
- **file-upload**
  - `value` follows the selected files, a `value` you assign becomes the reset state, and without `multiple` a new file replaces the previous one. ([#426](https://github.com/helvetia-design/system/pull/426))
  - The default label and the "drop files here" announcement now follow the configured language. The `label` prop still overrides the default. ([#558](https://github.com/helvetia-design/system/pull/558))
- **heading**: A `--heading-mt` or `--heading-mb` you set yourself is no longer overridden. ([#529](https://github.com/helvetia-design/system/pull/529))
- **hint**: The hint now also closes with Escape on phones and tablets, as it already did on desktop. ([#576](https://github.com/helvetia-design/system/pull/576))
- **icon**
  - The docs now name the styling part that works, `inner`; the documented `icon` part never matched anything. ([#529](https://github.com/helvetia-design/system/pull/529))
  - The icon shows nothing when its name is removed or unknown, instead of keeping the previous icon. ([#436](https://github.com/helvetia-design/system/pull/436))
- **input**
  - A file input submits the selected files with the form, also after a reset. ([#426](https://github.com/helvetia-design/system/pull/426))
  - Removing `mask` stops the old mask from formatting the input. ([#432](https://github.com/helvetia-design/system/pull/432))
- **item**
  - Setting `--list-item-border-color` on `ds-item` now changes the bottom border color, as documented. Replace `--list-item-border-color-base` with it; the old name still works until the next major. ([#551](https://github.com/helvetia-design/system/pull/551))
  - The hover and active border color variables are now documented. ([#551](https://github.com/helvetia-design/system/pull/551))
  - List item separators turn primary again on a colored card. ([#598](https://github.com/helvetia-design/system/pull/598))
- **label**: `htmlFor` cannot label a control placed next to `ds-label`. Use `<label class="ds-label" for="…">` for native controls, or the `label` prop of `ds-*` form controls. ([#560](https://github.com/helvetia-design/system/pull/560))
- **list**
  - An item with only `content` slot content is no longer taller than its row, and follows `size="lg"`. ([#531](https://github.com/helvetia-design/system/pull/531))
  - `is-inside` on unordered lists puts the bullets inside the list item again. ([#529](https://github.com/helvetia-design/system/pull/529))
- **logo**: An animated logo shows the full static logo when animations are off. ([#436](https://github.com/helvetia-design/system/pull/436))
- **modal**: `dsModalController.dismiss()` without an id closes the topmost modal instead of the oldest. ([#555](https://github.com/helvetia-design/system/pull/555))
- **modal/drawer/popup**: When opening fails, the component and its trigger no longer stay marked as open with nothing visible. ([#507](https://github.com/helvetia-design/system/pull/507))
- **notification**: Renders once on page load instead of twice. ([#507](https://github.com/helvetia-design/system/pull/507))
- **number-input**
  - Typing a number that starts with the decimal separator, such as `,5`, or a negative fraction such as `-.5` is no longer undone while typing. ([#575](https://github.com/helvetia-design/system/pull/575))
  - Setting or changing `pattern` after the page has loaded now updates the field. ([#575](https://github.com/helvetia-design/system/pull/575))
  - Rejects pasted negatives with `only-positive`, clamps to `min` and `max` on blur, and lets you type over a selection. ([#432](https://github.com/helvetia-design/system/pull/432))
- **pagination**
  - Dots are easier to tap and show a focus ring; previous and next keep focus on the first and last page. ([#583](https://github.com/helvetia-design/system/pull/583))
  - Screen readers announce the new page in the page counter. ([#583](https://github.com/helvetia-design/system/pull/583))
  - When the page count drops below the current page, the last page becomes current and `dsChange` reports it. Previous no longer emits page numbers below 1. ([#567](https://github.com/helvetia-design/system/pull/567))
  - Enabling `sticky` after the first render now applies the `top` offset, and disabling it removes the offset (#380) ([#434](https://github.com/helvetia-design/system/pull/434))
- **phone-input**
  - Arrow-key navigation in the country list is announced. ([#448](https://github.com/helvetia-design/system/pull/448))
  - Resetting the form clears a field that started empty. ([#426](https://github.com/helvetia-design/system/pull/426))
- **playwright**: The accessibility check also runs the WCAG 2.2 AA rules, so it may report new issues. ([#583](https://github.com/helvetia-design/system/pull/583))
- **popup**
  - A popup removed while it opens no longer stops Escape from closing other popups, and it opens when it is added back. ([#507](https://github.com/helvetia-design/system/pull/507))
  - With several triggers, the popup tracks its open state and returns focus to the trigger that opened it. ([#555](https://github.com/helvetia-design/system/pull/555))
- **popup/button/brand-button**: Closing a popup with the keyboard now puts focus back on its `ds-button` or `ds-brand-button` trigger, so Enter opens it again. Calling `focus()` on these buttons now focuses them. ([#602](https://github.com/helvetia-design/system/pull/602))
- **progress-bar**
  - The bar no longer shows empty on first paint or animates from 0, and stays visible in Windows High Contrast. ([`30d51b7`](https://github.com/helvetia-design/system/commit/30d51b73e98a407a84ea403fea5f3aa0a7df8896))
  - The bar stops animating as soon as animations are turned off. ([#436](https://github.com/helvetia-design/system/pull/436))
- **radio**
  - `ds-radio` no longer sets `aria-checked`, `aria-disabled` or `aria-invalid` on itself; tests must check its inner input. ([#474](https://github.com/helvetia-design/system/pull/474))
  - Checked disabled and invalid tiles look the same for every `tile-color`, and the tile column gap follows the tile gutter. ([#474](https://github.com/helvetia-design/system/pull/474))
  - Clicking a link or button in the label, or using a slotted hint, no longer selects the radio. ([#425](https://github.com/helvetia-design/system/pull/425))
  - A readonly radio stays focusable and no longer looks disabled; arrow keys move focus without changing the value. ([#474](https://github.com/helvetia-design/system/pull/474))
  - A tile with a hint keeps space for it, so a long label no longer runs underneath. ([#474](https://github.com/helvetia-design/system/pull/474))
  - A radio removed from a radio group, for example from a dynamic list, no longer stays in memory. ([#575](https://github.com/helvetia-design/system/pull/575))
- **root**: `setFocus()` marks the given elements as focused, and changing `animated` or `logger` after load takes effect. ([#436](https://github.com/helvetia-design/system/pull/436))
- **select**
  - Screen readers announce the description, invalid and required state, and skip options of a closed dropdown. ([#448](https://github.com/helvetia-design/system/pull/448))
  - The clear button, the chip remove buttons and the result announcements now follow the configured language, and the options list is named after the field label. ([#558](https://github.com/helvetia-design/system/pull/558))
- **skills**
  - The `ds-migrate-from-baloise` label migration no longer copies `htmlFor` onto `ds-label`; it writes a native `<label class="ds-label" for>` or uses the control's `label` prop instead. ([#560](https://github.com/helvetia-design/system/pull/560))
  - The Baloise migration turns a `bal-badge` that shows a word into a `ds-status-label` instead of only reporting it. ([#604](https://github.com/helvetia-design/system/pull/604))
- **slider**: An out-of-range or off-step `value` is corrected everywhere, the slider can always reach `max` even when it is not a multiple of `step`, and slotted `invalid-text` shows without `invalid`. ([#426](https://github.com/helvetia-design/system/pull/426))
- **snackbar**
  - On mobile, the collapsed button is called "Show notification" plus the heading, and keyboard focus stays in the snackbar after it expands. ([#507](https://github.com/helvetia-design/system/pull/507))
  - A snackbar with a numeric `duration` stays while the pointer is over it or focus is inside it. ([#555](https://github.com/helvetia-design/system/pull/555))
  - On mobile, screen readers now announce that the collapsed button expands the snackbar. ([#627](https://github.com/helvetia-design/system/pull/627))
- **spinner**
  - The circle spinner has a new look: a rounded arc on a see-through ring that picks up the background color. ([#450](https://github.com/helvetia-design/system/pull/450))
  - The label is left-aligned next to the spinner and centered below it. ([#450](https://github.com/helvetia-design/system/pull/450))
  - The logo spinner redraws when `inverted` changes and restarts when animations come back on. ([#436](https://github.com/helvetia-design/system/pull/436))
- **steps**: Navigation steps follow the router's `aria-current`, and hiding or showing a step renumbers the steps. ([#434](https://github.com/helvetia-design/system/pull/434))
- **tabs**: Navigation tabs follow the router when it moves `aria-current` to another link. ([#434](https://github.com/helvetia-design/system/pull/434))
- **tabs/carousel**: When the selected tab or item is removed or `value` names none, the first one is selected and `dsChange` reports it, so keyboard users keep a tab stop. ([#567](https://github.com/helvetia-design/system/pull/567))
- **tag**: The remove button is now square and its icon matches the close button. ([#636](https://github.com/helvetia-design/system/pull/636))
- **toast**: Info and success toasts now use `role="status"` (polite) instead of `role="alert"`, so screen readers read them without interrupting. Warning and danger toasts keep `role="alert"`. ([#507](https://github.com/helvetia-design/system/pull/507))
- **toast/snackbar**: The `color` option of `dsToastController.create()` and `dsSnackbarController`, and the exported `Alert.color` type, no longer accept `outline-*` values, which never rendered. Use `info`, `success`, `warning` or `danger` instead. ([#507](https://github.com/helvetia-design/system/pull/507))
- **toggle**: A readonly `ds-toggle` stays focusable, exposes `aria-readonly` and no longer looks disabled. ([#549](https://github.com/helvetia-design/system/pull/549))
- **tokens**: Importing `@helvetia-design/tokens` and `@helvetia-design/styles` CSS no longer fails with TS2882 on TypeScript 6 and 7. ([#661](https://github.com/helvetia-design/system/pull/661))
- **tooltip**
  - Scrolling the page with an open tooltip does less work. ([#507](https://github.com/helvetia-design/system/pull/507))
  - Tooltips no longer open on tap on touch devices. ([#636](https://github.com/helvetia-design/system/pull/636))
  - Removing the `content-width` attribute now restores the default maximum width again. ([#576](https://github.com/helvetia-design/system/pull/576))
  - Escape on a tooltip inside a modal or drawer only hides the tooltip; a second Escape closes the dialog. ([#555](https://github.com/helvetia-design/system/pull/555))

### 🧱 Updated Dependencies

- **deps**: dependency updates ( [#442](https://github.com/helvetia-design/system/pull/442))
  - @stencil/core: 4.45.5 → 4.45.6
  - @stencil/react-output-target: 1.8.1 → 1.8.2
  - dompurify: 3.5.0 → 3.5.1
  - focus-trap: 8.2.5 → 8.2.6
  - libphonenumber-js: ^1.13.17 → ^1.13.18

### ❤️ Thank You

- [@alinalaura](https://github.com/alinalaura)
- [@davidheimgartner](https://github.com/davidheimgartner)
- [@dependabot](https://github.com/dependabot)
- [@Envaya](https://github.com/Envaya)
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
