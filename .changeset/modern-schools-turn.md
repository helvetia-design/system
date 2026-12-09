---
'@helvetia-design/core': minor
---

**label**: `I18nDsLabel` is renamed to `i18nDsLabel`. The old name still works but is deprecated.
**datepicker**: The `DATEPICKER_COLORS` export is removed. The `DatepickerColor` type stays.
**datepicker**: `allowedDates` now logs a console error when it gets anything other than a function, such as a string set through an HTML attribute.
**file-upload**: `disabled` is now reflected as an attribute, so a disabled file upload counts as a disabled form field and no longer submits its files with the form.
**checkbox**: Changing `value` on a checked checkbox now updates the value the form submits, and a numeric `value` no longer logs a type error.
**datepicker**: Resetting another form on the page no longer clears a date the user is typing.
**file-upload**: File sizes follow the configured locale's number format.
**file-upload**: Removing a file no longer changes the file list of an earlier `dsChange` event.
