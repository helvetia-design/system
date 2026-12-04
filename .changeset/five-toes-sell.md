---
'@helvetia-design/core': minor
---

**core**: Media queries now use `em`, so switch points follow the user's default font size. Larger browser text switches layouts earlier.
**core**: The tablet breakpoint now starts at 768 instead of 769.
**core**: Old breakpoint mixins, the `tablet:`/`desktop:` prefixes, old JS/Angular breakpoint flags and old breakpoint Alias tokens are deprecated but still work. Use the `md`/`lg`/`xl` ones.
**core**: New `md`, `lg` and `xl` breakpoints (768, 1024 and 1440 em-based) with matching mixins and `md:`/`lg:`/`xl:` utility prefixes.
**core/angular**: New `md`, `lg` and `xl` breakpoint flags in the JS utility and the Angular breakpoints service.
