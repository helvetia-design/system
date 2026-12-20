# ✨ Style Guide — Helvetia Design System

This is a quick reference for component code standards. For comprehensive details, see the [Component Style Guide](../apps/storybook/src/contributing/10-style-guide.mdx) in the documentation.

## Table of Contents

- [Key Rules at a Glance](#key-rules-at-a-glance) (incl. [Copy](#copy))
- [Creating Values and Types](#creating-values-and-types)
- [Prop Validation](#prop-validation)
- [Quick Reference Table](#quick-reference-table)
- [Full Documentation](#full-documentation)
- [Security](#security)
- [Enforcement](#enforcement)

## Key Rules at a Glance

### Imports

Always use `@utils` and `@global` aliases — never relative paths:

```ts
import { Loggable, Logger, inheritAttributes } from '@utils'
import { DsConfigState } from '@global'
```

### Component Tag and Class

- Tag: `ds-button` (always `ds-` prefix)
- Class: `Button` (no prefix)

```ts
@Component({ tag: 'ds-button', shadow: true })
export class Button implements DsComponentInterface {}
```

The select classes keep the `Ds` prefix (`DsSelect`, `DsSelectOption`, `DsSelectOptgroup`) because `SelectOption` is a public interface name in `select.interfaces.ts`, and a class with the same name would clash with it.

### Props

- Always use `readonly`
- Always add type annotation when there's a default value
- Use `reflect: true` only for state props (disabled, value, checked, open, etc.)
- Use `undefined` (optional `?:`) for optional enum props — never `''`. Enum arrays (e.g. `BUTTON_SIZES`) must only contain real domain values; "not set" is expressed by omitting the prop, not by a fake empty-string member.
  - Note: this is a TypeScript-level convention only. Since these props are backed by HTML attributes, plain HTML/JS has no type safety — a consumer can still pass `size=""` regardless of how the prop is typed. That's fine: `@OneOf` and `hasValue()` already treat `undefined`, `null`, and `''` as equivalent "not set" values, so `''` never needs to be listed in the enum array to be handled correctly.

```ts
@Prop() readonly label: string = ''                    // ✅ visual prop
@Prop({ reflect: true }) readonly disabled: boolean = false  // ✅ state prop
@Prop() readonly size?: ButtonSize                     // ✅ optional enum
```

### Event Listeners, Watchers, and Handlers

| Type         | Naming               | Example                   |
| ------------ | -------------------- | ------------------------- |
| `@Listen()`  | `listenTo*`          | `listenToClick() { }`     |
| `@Watch()`   | `*Changed`           | `valueChanged() { }`      |
| DOM handlers | `handle*` (arrow fn) | `handleClick = () => { }` |

### Events

All custom events must start with `ds`:

```ts
@Event() dsChange: EventEmitter<string>
@Event() dsCloseClick: EventEmitter<void>
```

### Methods

- Public methods must be `@Method()` and `async`
- All other methods must be `private`

```ts
@Method()
async open(): Promise<void> { }

private computeLabel() { }
```

### Styling

Use CSS classes, never attribute selectors:

```scss
// ❌ Don't
:host([color="primary"]) { ... }

// ✅ Do
:host(.is-primary) { ... }
```

#### Inverted look

An `inverted` look must also switch on by itself inside a dark surface (toast, hint panel, dark
notification), so it is never a bare `.is-inverted` selector. Write it once through
`src/surface.scss` ([ADR 0056](adr/0056-inverted-follows-the-surface.md)):

```scss
@use '../../../surface';

// ❌ Don't — only reacts to the prop
:host(.is-inverted) { --mod-x-color: var(--ds-x-color-inverted); }

// ✅ Do — prop and dark surface; $state carries what explicit inverted excludes
@include surface.host-inverted(':not(.is-disabled)') { --mod-x-color: var(--ds-x-color-inverted); }
.ds-x { @include surface.inverted(':not(.is-disabled)') { … } } // hybrid / CSS-only class
```

- Place the call where the explicit rule was, **after** the color and disabled rules it must beat.
- A component that **paints a dark background** for its content sets `@include surface.dark;`.
- A component that **paints an opaque light fill** inside a dark surface (a white button, a tag)
  sets `@include surface.light;` for its own content.
- A rule that only _mentions_ inverted but is no inverted look opts out with
  `// ds-surface: explicit-only — <reason>`. `ds-component-lint` flags every other bare selector.
- Test it: a parity test (`expectSameComputedStyle` from `@helvetia-design/playwright`) shows the
  component inside `<div style="--ds-surface-inverted: true">` equals `<ds-x inverted>`.

### Typography

Every text part reads all seven parts of one typography token (family, size, weight, line
height, letter spacing, text decoration, text transform) through the shared mixin family in
`packages/core/src/typography.scss`. Never write `font-*`/`line-height`/`letter-spacing`/
`text-decoration`/`text-transform` by hand outside it (a pure element reset like
`text-decoration: none` on `<a>`/`<button>` is the only exception).

```scss
@use '../../../typography' as typo;

@include vars.hybrid($name, $css-selector, $use-host) {
  @include typo.local(button-size-base-label, 'button-size-base-label-typo');
}

@include hybrid.component($host-selector, $css-selector, $use-host) {
  @include typo.apply(button-size-base-label);
}

// a prop/state that changes the whole typography, e.g. a size variant
@mixin size-sm() {
  @include typo.mod(button-size-base-label, 'button-size-sm-label-typo');
}
```

An **inline text part** (a link inside running text) inherits family, size and line height
from its surrounding text; pass `$inline: true` to wire only weight, letter spacing, text
decoration and text transform:

```scss
@include typo.apply(link, $inline: true);
```

Document all seven canonical custom properties per text part:

```
 * @prop --<component>[-<part>]-font-family - Font family of <part>.
 * @prop --<component>[-<part>]-font-size - Font size of <part>.
 * @prop --<component>[-<part>]-font-weight - Font weight of <part>.
 * @prop --<component>[-<part>]-line-height - Line height of <part>.
 * @prop --<component>[-<part>]-letter-spacing - Letter spacing of <part>.
 * @prop --<component>[-<part>]-text-decoration - Text decoration of <part>.
 * @prop --<component>[-<part>]-text-transform - Text transform of <part>.
```

### Motion

Never type a literal duration or easing in a `transition`/`animation`. Use the alias motion tokens and
pick the pattern from [Foundation/Motion](../apps/storybook/src/foundation/motion.mdx):

| Pattern      | Duration                                                      | Easing                          |
| ------------ | ------------------------------------------------------------- | ------------------------------- |
| State change | `--ds-alias-motion-duration-fast`                             | `--ds-alias-motion-easing-move` |
| Fade         | `--ds-alias-motion-duration-base`                             | `enter` open / `exit` closed    |
| Expand       | `--ds-alias-motion-duration-moderate`                         | `move`                          |
| Slide        | `moderate` (or `slow`)                                        | `enter` open / `exit` closed    |
| Progress     | `moderate` (bar fill) or literal loop period (spinner, badge) | `linear`                        |

- **Reduced motion:** the token CSS already caps `base` and up at 100ms. Remove movement yourself with
  `@include reduced-motion { … }` or `@include fade-fallback($duration, $easing) { <pin transform> }`
  from the styles package. Dropdowns and the accordion open instantly.
- **JS waits** read the token: `wait(motionDurationMs(this.el, 'moderate'))`, never `wait(300)`.
  Programmatic scrolling uses `behavior: scrollBehavior()`. Both come from `@utils`.
- **Loops and timing stay literal** (spinner period, badge pulse, tooltip delay, toast countdown) and
  carry `// ds-token-check: intentional — <reason>`. `visibility 0ms linear <token>` is allowed for
  discrete show/hide.

### Class Management — Use JSX, Not DOM Mutation

Always manage classes through JSX class binding. Never use `classList.add()`, `classList.remove()`, or `classList.toggle()` unless there's a critical performance reason.

```tsx
// ❌ Don't — imperative DOM mutation
this.drawerEl.classList.add('is-open')
this.drawerEl.classList.remove('is-open')

// ✅ Do — declarative JSX class binding
<aside class={{ 'is-open': isMenuOpen }}>
  {/* content */}
</aside>
```

JSX class binding automatically applies/removes classes during the render cycle based on state, avoiding manual DOM manipulation and keeping the component model predictable.

### Never Modify External Element Styles

**Never directly modify styles on elements outside the component** (like `body`, `html`, or other global elements). This can interfere with other components and application logic.

```ts
// ❌ Don't — directly modifying external element styles
document.body.style.overflow = 'hidden'
document.body.style.backgroundColor = 'red'

// ✅ Do — use utility helpers designed for this purpose
ScrollHandler.disable() // Properly manages document scroll
ScrollHandler.enable() // Restores scroll and cleans up state
```

Always use the provided utility helpers from `@utils` for managing global state (scroll behavior, focus traps, etc.). These utilities handle cleanup and side-effect management properly.

### Responsive Design & Mobile-First Styling

All components must follow a **mobile-first** approach: define styles for mobile/narrow viewports first, then progressively enhance for larger screens using `@media` queries.

```scss
// ✅ Mobile-first: base styles for small screens (320px+)
:host {
  display: block;
  padding: var(--ds-alias-space-sm);
  font-size: var(--ds-alias-text-size-sm);
}

// Then enhance for tablet (≥ tablet breakpoint)
@include media('>tablet') {
  padding: var(--ds-alias-space-md);
  font-size: var(--ds-alias-text-size-base);
}

// Further enhance for desktop (≥ desktop breakpoint)
@include media('>desktop') {
  padding: var(--ds-alias-space-lg);
}
```

**Benefits:**

- Smaller CSS payloads on mobile devices
- Better performance by default
- Easier to maintain — additions rather than overrides
- Aligns with browser capability progression (mobile → desktop)

Use the design system breakpoint tokens from `packages/tokens`:

- `--ds-alias-breakpoint-mobile` (default, no media query needed)
- `--ds-alias-breakpoint-tablet` (≥ 960px)
- `--ds-alias-breakpoint-desktop` (≥ 1440px)

Reference breakpoints via design tokens, **never hardcoded pixel values**.

### Accessibility & SEO for Web Components

Ensure components are accessible to assistive technologies and search engines by exposing semantic content and proper ARIA markup.

#### Light DOM Exposure

Place important content in the light DOM (slots), not shadow DOM, so search engines can crawl and index it:

```tsx
// ✅ Good: Content in light DOM (slot)
render() {
  return (
    <Host>
      <div part="container">
        <slot /> {/* User content is in light DOM */}
      </div>
    </Host>
  )
}

// ❌ Avoid: Critical content only in shadow DOM
render() {
  return (
    <Host>
      <div>{this.computedContent}</div> {/* Hidden from search engines */}
    </Host>
  )
}
```

#### Host Element Semantics

Set appropriate `role` and `aria-*` attributes on the host element:

```tsx
// ✅ Good: Role and ARIA on Host
render() {
  return (
    <Host
      role="tablist"
      aria-orientation={this.vertical ? 'vertical' : 'horizontal'}
      aria-labelledby="tabs-label"
    >
      {/* content */}
    </Host>
  )
}
```

#### ARIA Attributes

Always include ARIA attributes for interactive components:

```tsx
// ✅ Good: Complete ARIA attributes
<button
  role="tab"
  aria-selected={this.selected ? 'true' : 'false'}
  aria-controls={`panel-${this.id}`}
  aria-disabled={this.disabled ? 'true' : null}
  aria-label={this.label}
>
  {this.label}
</button>

// ✅ Good: Hidden decorative content
<span aria-hidden="true">→</span>
```

#### Semantic HTML

Use semantic HTML elements when possible — `<button>`, `<a>`, `<nav>`, etc. — especially for navigation and interactive components:

```tsx
// ✅ Good: Semantic elements when providing navigation
item.href ? (
  <a href={item.href} role="tab">
    Tab 1
  </a>
) : (
  <button role="tab">Tab 1</button>
)
```

### Copy

Every word a component, story or docs page shows — default labels, visually hidden text,
live-region messages, placeholders, story content, do/don't examples — follows these rules.

- **Name things for the user**, in plain words, not by how the system is built: "Notifications",
  not "Webhook config".
- **Active voice, sentence case**: "Save changes", not "Changes Will Be Saved".
- **An action says what happens** — "Save changes", never "Submit" or "OK" — and keeps its verb
  through the flow: the "Publish" button produces a "Published" message.
- **Errors say what happened and how to fix it**, in the interface's voice: no apology, never
  vague. "Enter a date after 01.01.2020", not "Sorry, invalid input".
- **An empty state invites the next action**, not a mood.
- **Real content in examples** — realistic Helvetia/insurance copy at realistic lengths;
  no lorem ipsum, no `Title`/`Label` where a real word fits.
- `…` not `...`; loading states end with it ("Loading…").

### Component JSDoc

Every component must have a one-sentence description and `@slot` / `@part` tags:

```ts
/**
 * Button provides a clickable element for triggering actions or navigating.
 *
 * @slot - Button label text and/or icon.
 * @part native - The native `<button>` or `<a>` element.
 */
@Component({ tag: 'ds-button', shadow: true })
export class Button {}
```

### Element Internals (Form-Associated Components)

This is the standard web component "element internals" pattern. Use it for any component that participates in an HTML `<form>` (inputs, checkboxes, radios, etc.).

Enable `formAssociated: true` in the decorator and declare an `internals` field with `@AttachInternals()`:

```ts
@Component({
  tag: 'ds-checkbox',
  styleUrl: 'checkbox.host.scss',
  shadow: true,
  formAssociated: true, // ← enables ElementInternals
})
export class Checkbox implements DsComponentInterface {
  @AttachInternals() internals!: ElementInternals // ← browser-managed internals

  connectedCallback() {
    this.internals.setFormValue(this.checked ? this.value : null)
  }

  private handleChange = (ev: Event) => {
    this.checked = (ev.target as HTMLInputElement).checked
    this.internals.setFormValue(this.checked ? this.value : null)
  }
}
```

- Call `this.internals.setFormValue(value)` whenever the value changes so the form sees the current value.
- Pass `null` to unset the field (e.g. unchecked checkbox).
- `formAssociated: true` also enables the native form-reset lifecycle (`formResetCallback`).
- Reflect `disabled` (`@Prop({ reflect: true })`), implement `formDisabledCallback(disabled)` into a private `fieldsetDisabled` state, and use an `isDisabled` getter everywhere instead of `disabled`. Only the reflected attribute or a disabled `<fieldset>` keeps the browser from submitting the value.
- Stencil reads any present boolean attribute on a form-associated component as `true`, so `required="false"` would stay required. Give such boolean props an `@AttrDeserialize('<prop>')` method named `deserialize<Prop>` that returns `deserializeBooleanAttribute(value)` from `@utils`.
- Report `required` through `setFormValidity(internals, { required, disabled, readonly, empty, anchor })` from `@utils`, called in `componentDidRender()`. Disabled and readonly controls are exempt. `anchor` is the native element the browser focuses on `reportValidity()`. A child in a group (`ds-radio` in `ds-radio-group`, `ds-checkbox` in `ds-checkbox-group`) does not report; the group does.

### Section Dividers

Organize component class with these sections in the order shown. **Only include sections that have content** — empty sections should be omitted:

1. PUBLIC PROPERTY API — `@Prop()` and `@Event()` declarations
2. LIFECYCLE — `connectedCallback()`, `componentWillLoad()`, `componentWillUpdate()`, `componentDidRender()`
3. PUBLIC LISTENERS — `@Listen()` methods
4. PUBLIC METHODS — `@Method()` declarations
5. EVENT HANDLERS — Private event handlers and DOM event handlers
6. PRIVATE METHODS — Private helper methods
7. RENDER — `render()` method

Each section should be separated by a comment divider using Unicode dashes:

```tsx
/**
 * PUBLIC PROPERTY API
 * ─────────────────────────────────────────────────────
 */
```

## Creating Values and Types

Define allowed values as a `const` array, then derive the TypeScript type:

```ts
// ✅ button.interfaces.ts
export const BUTTON_SIZES = ['sm', 'md', 'lg'] as const
export type ButtonSize = (typeof BUTTON_SIZES)[number]
```

```ts
// ✅ button.tsx
import { BUTTON_SIZES, ButtonSize } from '../button.interfaces'

@Prop()
@OneOf(BUTTON_SIZES)
readonly size?: ButtonSize
```

Do **not** wrap these in a `namespace DS { }` block — export them directly.

## Prop Validation

Every `@Prop()` should have a validation decorator that matches its type. Validation runs automatically on load and whenever the prop changes — there is **no** `setupValidation` call and no lifecycle wiring:

```ts
// ✅ Define a validator decorator on each prop
@Prop()
@Type('string')
readonly label: string = ''

@Prop()
@OneOf(BUTTON_SIZES)
readonly size?: ButtonSize

// ✅ Required props: combine @Required() with the type/enum check
@Prop({ reflect: true })
@Required()
@OneOf(BUTTON_ELEMENT_TYPES)
readonly elementType: ButtonElementType = 'button'
```

Available validators from `@utils`:

- `@Type('string' | 'number' | 'boolean')` — primitive type; `@Type(['string', 'number'])` for a union such as `string | number`
- `@OneOf(CONST_ARRAY)` — enum / allowed values
- `@Required()` — value must not be empty; combine with `@Type`/`@OneOf` for required props
- `@Pattern(regex)`, `@Url()`, `@DateValue()`, `@IsoDate()`, `@ArrayOf('type')`, `@GreaterThan(n)`, `@LessThan(n)` — additional checks

Empty values (`undefined`, `null`, `''`, `NaN`) are skipped by every validator except `@Required()`.

## Structured Props

Structured props (objects, or arrays of objects) that must work in plain HTML and in server-rendered markup accept the value or its JSON string. The component parses the value with `parseJsonProp` in a `@Watch` and in `componentWillLoad`, and checks the shape with a validator. Invalid input logs through the logger and falls back to an empty value.

Flat string lists keep the comma-separated convention (`phone-input`, `checkbox-group`). `select` `options` stays a named exception and is a JavaScript property only. `parseJsonProp` lives in `packages/core/src/components/charts/common/chart.props.ts`. `ds-line-chart` and `ds-bar-chart` use it. Move it to `packages/core/src/utils` when a component outside the charts needs it.

## Quick Reference Table

| What           | Example                                               |
| -------------- | ----------------------------------------------------- |
| Imports        | `import { ... } from '@utils'`                        |
| Tag            | `ds-button`                                           |
| Class          | `Button`                                              |
| Readonly prop  | `@Prop() readonly label: string = ''`                 |
| State prop     | `@Prop({ reflect: true }) readonly disabled: boolean` |
| Enum prop      | `@Prop() readonly size: ButtonSize = ''`              |
| Listen         | `@Listen('click') listenToClick() { }`                |
| Watch          | `@Watch('value') valueChanged() { }`                  |
| Handler        | `handleClick = () => { }`                             |
| Event          | `@Event() dsChange: EventEmitter<string>`             |
| Public method  | `@Method() async open(): Promise<void>`               |
| Private method | `private computeLabel()`                              |
| CSS class      | `:host(.is-primary)`                                  |

## Full Documentation

For detailed explanations, examples, and comprehensive guidelines, see:

- **[Component Style Guide](../apps/storybook/src/contributing/10-style-guide.mdx)** — Full reference with code examples
- **[CONTRIBUTING.md](../CONTRIBUTING.md)** — Contribution workflow and testing requirements
- **[ARCHITECTURE.md](ARCHITECTURE.md)** — System design, component patterns, and testing strategy

## Security

These rules enforce the component library's secure-by-default posture and are verified during code review and CodeQL analysis.

**Never use `innerHTML` with unsanitized input.** Any HTML that originates from outside the component (consumer props, fetched content) must be passed through DOMPurify before rendering. The existing `sanitizeSvg` utility in `src/utils/svg.ts` is the pattern to follow.

```ts
// ✅ Correct — sanitize before setting innerHTML
import DOMPurify from 'dompurify'
element.innerHTML = DOMPurify.sanitize(externalHtml)

// ❌ Wrong — direct assignment from untrusted source
element.innerHTML = props.htmlContent
```

**Never use `eval`, `new Function`, or `setTimeout`/`setInterval` with a string argument.** These bypass CSP and open script injection paths. Use typed callbacks instead.

**Never make default network requests.** Components must not initiate `fetch` or `XMLHttpRequest` calls on their own. The only exception is `ds-icon`, which fetches a consumer-provided SVG URL and immediately sanitizes the response with DOMPurify. New network calls require explicit justification and the same sanitization treatment.

**Never write sensitive data to `localStorage` or `sessionStorage`.** The only permitted `localStorage` use is the animation preference flag (`DS_ANIMATION_KEY`), which stores a non-sensitive boolean. Authentication tokens, user identifiers, and PII must never be stored in web storage by design system components.

**Never use inline event handler attributes.** Use `addEventListener` in `connectedCallback` / `disconnectedCallback` pairs. Inline handlers (`onclick="..."`) break CSP `script-src` policies.

**Prefer semantic HTML over ARIA overrides.** A correct element (`<button>`, `<a>`, `<input>`) provides accessibility for free and reduces attack surface compared to a `<div>` with ARIA roles.

## Enforcement

Style violations are caught by:

- **ESLint** — `pnpm lint` — custom rules defined in `libs/eslint-plugin/` enforce naming conventions, imports, prop patterns, and code organization
- **TypeScript** — type checking during build ensures type safety and prop annotations
- **Code review** — manual review before merge

Always run linting and formatting before opening a PR:

```bash
pnpm lint      # Check for violations
pnpm format    # Auto-fix formatting issues
```
