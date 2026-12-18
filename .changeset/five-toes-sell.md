---
'@helvetia-design/core': minor
---

**core**: Media queries now use `em`, so switch points follow the user's default font size. Larger browser text switches layouts earlier.
**core**: ⚠️ The mixins `mobile`, `tablet`, `touch`, `desktop`, `desktop-lg`, `desktop-xl`, `desktop-2xl`, `widescreen`, `fullhd` and `from()`/`until()`/`between()` are removed, as are the `mobile:`, `tablet:`, `touch:`, `desktop:` utility prefixes. Use `until-md`, `from-md`, `until-lg`, `from-lg`, `from-xl` and the `md:`, `lg:`, `xl:` or `until-md:`, `until-lg:`, `until-xl:` prefixes.
**breakpoints**: ⭐ New `md`, `lg` and `xl` breakpoints (768, 1024 and 1600, em-based) with matching mixins, `md:`/`lg:`/`xl:` and `until-md:`/`until-lg:`/`until-xl:` utility prefixes.
**breakpoints**: ⚠️ The JS flags `mobile`, `tablet`, `touch`, `desktop`, `desktopLg`, `desktopXl` and `desktop2Xl` are removed. Use `md`, `lg` and `xl`; `!md` replaces `mobile` and `!lg` replaces `touch`.
**angular**: ⚠️ `DsBreakpointsService` drops the `mobile`, `tablet`, `touch`, `desktop`, `desktopLg`, `desktopXl` and `desktop2Xl` signals. Use `md`, `lg` and `xl`.
**tokens**: ⚠️ The breakpoint tokens `--ds-alias-breakpoint-tablet`, `-desktop`, `-desktop-lg`, `-desktop-xl`, `-desktop-2xl` and `--ds-global-dimension-breakpoint-1`, `-3`, `-5` are removed. Use `--ds-alias-breakpoint-md`, `-lg` and `-xl`.
