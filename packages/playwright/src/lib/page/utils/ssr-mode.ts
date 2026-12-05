import { test } from '@playwright/test'

export type SsrMode = 'declarative-shadow-dom' | 'scoped'

/** Server render mode of the running Playwright project (`metadata.serializeShadowRoot`). Call inside a test body only. */
export const ssrMode = (): SsrMode =>
  test.info().project.metadata?.['serializeShadowRoot'] === 'scoped' ? 'scoped' : 'declarative-shadow-dom'
