import { beforeEach, describe, expect, it, vi } from 'vitest'

let metadata: Record<string, unknown> = {}
vi.mock('@playwright/test', () => ({ test: { info: () => ({ project: { metadata } }) } }))

const { renderSsr } = await import('./render-ssr')
const { ssrMode } = await import('./ssr-mode')

const fakeRender = () => {
  const calls: Record<string, unknown>[] = []
  const renderToString = (async (_html: string, options: Record<string, unknown>) => {
    calls.push(options)
    return { html: '<p></p>', hydratedCount: 1, diagnostics: [] }
  }) as never
  return { calls, renderToString }
}

describe('renderSsr mode', () => {
  beforeEach(() => {
    metadata = {}
  })

  it('defaults to declarative shadow DOM without project metadata', async () => {
    const { calls, renderToString } = fakeRender()
    await renderSsr(renderToString, '<ds-tag></ds-tag>', 'http://x/', 'test')
    expect(calls[0]).toMatchObject({ fullDocument: true, serializeShadowRoot: 'declarative-shadow-dom' })
    expect(ssrMode()).toBe('declarative-shadow-dom')
  })

  it('uses scoped with fullDocument when project metadata says so', async () => {
    metadata = { serializeShadowRoot: 'scoped' }
    const { calls, renderToString } = fakeRender()
    await renderSsr(renderToString, '<ds-tag></ds-tag>', 'http://x/', 'test')
    expect(calls[0]).toMatchObject({ fullDocument: true, serializeShadowRoot: 'scoped' })
    expect(ssrMode()).toBe('scoped')
  })

  it('passes a mixed per-tag config through and reports scoped', async () => {
    const mixed = { 'default': 'scoped', 'declarative-shadow-dom': ['ds-tabs'] }
    metadata = { serializeShadowRoot: mixed }
    const { calls, renderToString } = fakeRender()
    await renderSsr(renderToString, '<ds-tag></ds-tag>', 'http://x/', 'test')
    expect(calls[0]).toMatchObject({ fullDocument: true, serializeShadowRoot: mixed })
    expect(ssrMode()).toBe('scoped')
  })

  it('lifts the 300-component default so later components still render', async () => {
    const { calls, renderToString } = fakeRender()
    await renderSsr(renderToString, '<ds-tag></ds-tag>', 'http://x/', 'test')
    expect(calls[0]).toMatchObject({ maxHydrateCount: Number.MAX_SAFE_INTEGER })
  })
})
