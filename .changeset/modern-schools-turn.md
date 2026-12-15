---
'@helvetia-design/core': minor
---

**label**: `I18nDsLabel` is renamed to `i18nDsLabel`; the old name still works but is deprecated.
**datepicker**: ⚠️ The `DATEPICKER_COLORS` export is removed; the `DatepickerColor` type stays.
**datepicker**: `allowedDates` logs an error for anything but a function, and resetting another form no longer clears a typed date.
**file-upload**: A disabled file upload no longer submits its files with the form.
**file-upload**: File sizes follow the locale, and removing a file no longer changes the list of an earlier `dsChange` event.
**checkbox**: Changing `value` on a checked checkbox updates the submitted value, and a numeric `value` no longer logs an error.
