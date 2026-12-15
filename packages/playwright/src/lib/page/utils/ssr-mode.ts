import { test } from '@playwright/test'

export type SsrMode = 'declarative-shadow-dom' | 'scoped'

/** What Stencil's `renderToString` accepts: one mode, or a default plus tags that always use declarative shadow DOM. */
export type SerializeShadowRoot = SsrMode | { 'default': SsrMode; 'declarative-shadow-dom': string[] }

/** `serializeShadowRoot` option of the running Playwright project (`metadata.serializeShadowRoot`), DSD by default. Call inside a test body only. */
export const serializeShadowRoot = (): SerializeShadowRoot =>
  (test.info().project.metadata?.['serializeShadowRoot'] as SerializeShadowRoot | undefined) ?? 'declarative-shadow-dom'

/** Server render mode of the running Playwright project; a mixed config counts as `scoped` (its default). Call inside a test body only. */
export const ssrMode = (): SsrMode => {
  const mode = serializeShadowRoot()
  return (typeof mode === 'string' ? mode : mode.default) === 'scoped' ? 'scoped' : 'declarative-shadow-dom'
}
