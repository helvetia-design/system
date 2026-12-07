---
'@helvetia-design/core': minor
---

**label**: `I18nDsLabel` is renamed to `i18nDsLabel`. The old name still works but is deprecated.
**checkbox**: Changing `value` on a checked checkbox now updates the value the form submits, and a numeric `value` no longer logs a type error.
**datepicker**: Resetting another form on the page no longer clears a date the user is typing.
**file-upload**: File sizes follow the configured locale's number format, and `disabled` is now reflected as an attribute. A disabled file upload no longer submits its files with the form.
**file-upload**: Removing a file no longer changes the file list of an earlier `dsChange` event.
