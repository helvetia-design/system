# 43. Framework apps use shadow DOM; scoped SSR is for CMS pages only

Package: `packages/core`, `packages/react`, `packages/angular`

Date: 2026-12-03

## Status

Accepted. Narrows [ADR 0042](0042-scoped-ssr-for-non-react-consumers.md): scoped SSR is for CMS and plain-HTML pages, not for every non-React consumer.

## Context

ADR 0042 added a second server render mode, `serializeShadowRoot: 'scoped'`. Before hydration it writes each component's internal nodes into the light DOM, next to the children the page put there, and emulates slots by moving those children. On hydration the client moves everything into a real shadow root.

In a framework app (React, Next.js, Angular, Vue and similar) the framework renders and updates the DOM around and inside the `ds-*` hosts:

- **Ownership.** The framework owns the host's light-DOM children; the component owns its shadow tree. Shadow DOM keeps that line clear. In scoped markup the component's nodes and the framework's nodes sit in the same light DOM, and nodes move between them on hydration.
- **Conditional rendering.** `{cond && …}`, `@if`/`*ngIf`, keyed lists and re-renders insert, remove and reorder children the framework believes it controls. With scoped markup those children may have been moved by slot emulation or by the switch to shadow DOM, so the framework patches the wrong node, or its hydration finds markup it did not render (React hydration mismatch).

A CMS page such as AEM has none of this: the server output is static HTML, and no framework re-renders the `ds-*` subtree afterwards.

## Decision

- **Framework apps use shadow DOM.** React, Next.js, Angular (including Angular SSR) and any other app where a framework renders or updates the DOM around `ds-*` components use real shadow DOM: client rendering as shipped, and on the server only `serializeShadowRoot: 'declarative-shadow-dom'`. The React and Next.js server wrappers already do this (ADR 0031).
- **Scoped SSR only for CMS and plain-HTML pages.** `serializeShadowRoot: 'scoped'` with `fullDocument: true` is for pages whose server markup is static output with no framework re-rendering the `ds-*` subtree, such as AEM.
- **Framework islands on a CMS page** render on the client or with declarative shadow DOM, never with scoped SSR.
- **Not supported.** Scoped SSR inside a framework app is not supported. Bug reports from that setup are closed with a pointer to this ADR.

## Considered options

- **Scoped everywhere for the smaller HTML.** Rejected: it mixes component and framework nodes in the light DOM and breaks conditional rendering and framework hydration.
- **Declarative shadow DOM for CMS pages too.** Rejected in ADR 0042: 15x the gzip size and about twice the time to a finished page on large pages.

## Consequences

- The React and Angular wrappers and the React server wrappers stay on shadow DOM. No wrapper offers a scoped option.
- Scoped SSR bugs (for example #498) only affect CMS and plain-HTML pages.
- The getting-started guide recommends scoped SSR for CMS and plain-HTML pages only, and declarative shadow DOM for framework apps.
