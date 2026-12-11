import { describe, expect, it } from 'vitest'
import { tags } from '../src/global/constants/tags.constant'
import { ssrRenderOptions, ssrSerializeShadowRoot } from '../ssr.mjs'

describe('ssrSerializeShadowRoot', () => {
  const dsdTags: string[] = ssrSerializeShadowRoot['declarative-shadow-dom']

  it('renders scoped by default', () => {
    expect(ssrSerializeShadowRoot.default).toBe('scoped')
  })

  it('lists only existing components, once each', () => {
    expect(dsdTags.filter(tag => !tags.includes(tag))).toEqual([])
    expect(new Set(dsdTags).size).toBe(dsdTags.length)
  })

  it('moves component families together', () => {
    for (const family of ['tabs', 'steps', 'segment', 'carousel', 'modal', 'select']) {
      const members = tags.filter(tag => tag === `ds-${family}` || tag.startsWith(`ds-${family}-`))
      expect(members.filter(tag => dsdTags.includes(tag)).length, family).toBeGreaterThan(0)
      expect(
        members.filter(tag => !dsdTags.includes(tag)),
        family,
      ).toEqual([])
    }
  })
})

describe('ssrRenderOptions', () => {
  it('is the ready renderToString options for CMS pages: full document, mixed scoped, no component limit', () => {
    expect(ssrRenderOptions).toEqual({
      fullDocument: true,
      serializeShadowRoot: ssrSerializeShadowRoot,
      maxHydrateCount: Number.MAX_SAFE_INTEGER,
    })
  })
})
