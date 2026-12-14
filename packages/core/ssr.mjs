/**
 * `serializeShadowRoot` option for `renderToString` (`@helvetia-design/core/hydrate`) on CMS and
 * plain-HTML pages: every component renders scoped, except the listed families, which always render
 * as declarative shadow DOM. Plain module, so a Node server imports it without the browser runtime.
 * See docs/adr/0042-scoped-ssr-for-non-react-consumers.md.
 */
export const ssrSerializeShadowRoot = {
  'default': 'scoped',
  'declarative-shadow-dom': [
    'ds-app-navbar',
    'ds-app-footer',
    'ds-carousel',
    'ds-carousel-item',
    'ds-datepicker',
    'ds-slider',
    'ds-tabs',
    'ds-tab',
    'ds-tab-panel',
    'ds-steps',
    'ds-step',
    'ds-step-panel',
    'ds-segment',
    'ds-segment-item',
    'ds-pagination',
    'ds-modal',
    'ds-modal-header',
    'ds-modal-body',
    'ds-drawer',
    'ds-sheet',
    'ds-popup',
    'ds-toast',
    'ds-snackbar',
    'ds-notification',
    'ds-alert-container',
    'ds-select',
    'ds-select-option',
    'ds-select-optgroup',
    'ds-phone-input',
    'ds-file-upload',
    'ds-number-input',
    'ds-counter',
  ],
}

/**
 * Ready `renderToString` options for CMS and plain-HTML pages: a full document (scoped mode puts the component CSS
 * into `<head>`), the mixed config above, and no component limit — Stencil stops after `maxHydrateCount`
 * components (default 300) and leaves the rest as bare, unstyled tags.
 * Use: `renderToString(html, { ...ssrRenderOptions, url })`.
 */
export const ssrRenderOptions = {
  fullDocument: true,
  serializeShadowRoot: ssrSerializeShadowRoot,
  maxHydrateCount: Number.MAX_SAFE_INTEGER,
}
