# checkbox-group → Figma mapping

> **Status: deferred (01.12.2026, user decision B)** — wrapping sub-component of `ds-checkbox`
> (`../checkbox.figma.md`). Not built in this run. It is a `Field` wrapper (label, description,
> invalid text, `required` marker, loading spinner, columns) and `Field` is shared with `ds-input`,
> `ds-select`, `ds-radio`: it should be mapped once, in its own run, then the group follows.

```yaml
owner: ../checkbox.figma.md
sets: []
figmaPage: Core / Forms
figmaDocFrameNodeId: null
relation: wrapping

props:
  - name: '[excluded]'
    figmaPropertyType: excluded
    props:
      [
        autoInvalidOff,
        color,
        cols,
        colsMobile,
        colsMd,
        colsLg,
        control,
        description,
        disabled,
        invalid,
        invalidText,
        label,
        labelPosition,
        loading,
        name,
        readonly,
        required,
        tile,
        hideTrigger,
        tileColor,
        value,
        vertical,
      ]
    note: 'deferred: the group needs the Field wrapper in Figma first (user decision 01.12.2026)'
  - name: '[events]'
    figmaPropertyType: excluded
    props: [dsChange, dsFocus, dsBlur]
    note: 'events, no visual effect'
slots: []
tokens: []
```
