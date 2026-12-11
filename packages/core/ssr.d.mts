import type { SerializeDocumentOptions } from './hydrate/index.js'

/** Mixed `serializeShadowRoot` option for `renderToString`: scoped, with complex families as declarative shadow DOM. */
export declare const ssrSerializeShadowRoot: {
  'default': 'scoped'
  'declarative-shadow-dom': string[]
}

/** Ready `renderToString` options for CMS pages: full document, mixed scoped, no component limit (Stencil's default stops at 300). */
export declare const ssrRenderOptions: SerializeDocumentOptions & {
  fullDocument: true
  serializeShadowRoot: typeof ssrSerializeShadowRoot
  maxHydrateCount: number
}
