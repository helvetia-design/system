/**
 * `hydrateModule` of the generated React server wrappers: Stencil's hydrate module with no component limit.
 * The React output target builds the `renderToString` options itself and has no way to pass `maxHydrateCount`,
 * so a wrapper with more than 300 `ds-*` descendants would leave the rest as bare, unstyled tags.
 * See docs/adr/0031-ssr-hydrate-build.md.
 */
import { ssrRenderOptions } from './ssr.mjs'
import { renderToString as stencilRenderToString, hydrateDocument as stencilHydrateDocument } from './hydrate/index.mjs'

export * from './hydrate/index.mjs'

const withNoLimit = options => ({ maxHydrateCount: ssrRenderOptions.maxHydrateCount, ...options })

export const renderToString = (input, options, asStream) => stencilRenderToString(input, withNoLimit(options), asStream)
export const hydrateDocument = (doc, options, asStream) => stencilHydrateDocument(doc, withNoLimit(options), asStream)
