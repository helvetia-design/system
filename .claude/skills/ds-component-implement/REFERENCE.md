# REFERENCE — ds-component-implement

The live model is two shipped components: `ds-tag` and `ds-button`. Copy their shape from the
files, not from memory. The approved plan decides the API, slots and tokens.

## File structure

```
packages/core/src/components/<category>/<name>/
├── <name>.tsx                  # Stencil component class
├── <name>.interfaces.ts        # `as const` value arrays and the types derived from them
├── <name>.host.scss            # Shadow DOM entry: `@use './<name>.style' with ($use-host: true)` + `@prop` docs
├── <name>.style.scss           # the styles, shared by host and CSS-only mode (hybrid and CSS-only components)
├── <name>.i18n.ts              # only for user-facing strings (`tag.i18n.ts`)
└── test/
    ├── <name>.visual.html          # yours: the reviewable fixture, one section per variant
    ├── <name>.style.html           # yours, hybrid and CSS-only components: the same sections with classes
    ├── <name>.spec.ts              # yours, test-first, only for pure logic
    ├── <name>.component.play.ts    # yours, test-first
    ├── <name>.variants.ts          # `ds-test-visual`, read from your fixture's data-testid values
    ├── <name>.visual.play.ts       # `ds-test-visual`
    ├── <name>.ssr.play.ts          # `ds-test-visual`
    └── <name>.a11y.play.ts         # `ds-a11y-test`
```

A web-component-only component has no `.style.scss`; its styles live in `.host.scss`
(`packages/core/CONTEXT.md` → "Component Types"). The Page Object is
`packages/playwright/src/lib/components/<name>.po.ts`.

Sub-components nest inside the family folder, and the family shares one `test/` folder:

```
packages/core/src/components/actions/button/
├── button.tsx
├── button-group/button-group.tsx
└── test/                       # button.* and button-group.* fixtures and tests

packages/core/src/components/navigation/tabs/
├── tabs.interfaces.ts          # shared by the family
├── tabs/tabs.tsx
├── tab/tab.tsx
├── tab-panel/tab-panel.tsx
└── test/
```

## Live model — which file shows what

All paths under `packages/core/src/components/`.

| File                                      | Shows                                                                                                                                                                                                         |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `actions/button/button.tsx`               | class header (`implements DsComponentInterface`, `@Logger('button')`, `@Element() el`), component JSDoc with `@slot` / `@part`, JSDoc section dividers in order, `@Prop()` + `@Type` / `@OneOf` / `@Required` |
| `actions/button/button.interfaces.ts`     | `export const BUTTON_SIZES = [...] as const` and the derived type                                                                                                                                             |
| `actions/button/button.host.scss`         | the host entry: `@use './button.style' with ($use-host: true)`, `@prop` docs of the public variables                                                                                                          |
| `actions/button/button.style.scss`        | the variable cascade with `vars`, `surface` and Component-layer tokens, `.is-<variant>` classes, both modes from one file                                                                                     |
| `indicators/tag/tag.tsx`                  | a smaller complete component: optional enum prop (`color?: TagColor`), an event, i18n through `ListenToConfig` + `tag.i18n.ts`                                                                                |
| `indicators/tag/test/tag.visual.html`     | the fixture `<head>`, `<main class="ds-container">`, one `<section data-testid>` per variant group                                                                                                            |
| `indicators/tag/test/tag.style.html`      | the CSS-only twin of the fixture                                                                                                                                                                              |
| `indicators/tag/test/*.component.play.ts` | behavior tests through the Page Object (`packages/playwright/src/lib/components/tag.po.ts`)                                                                                                                   |

`packages/core/src/index.ts` needs an entry only for a public interface type the plan names
(`docs/agents/ds-rules.md` → Which skill writes what). A new component needs none.
