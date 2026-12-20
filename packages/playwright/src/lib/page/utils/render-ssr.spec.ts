import { beforeEach, describe, expect, it, vi } from 'vitest'

let metadata: Record<string, unknown> = {}
vi.mock('@playwright/test', () => ({ test: { info: () => ({ project: { metadata } }) } }))

const { renderSsr, renderSsrMarkup } = await import('./render-ssr')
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

describe('renderSsrMarkup', () => {
  const rendering = (html: string | null) => vi.fn(async () => ({ html, hydratedCount: 1, diagnostics: [] }))

  it('returns the markup without style blocks and comments', async () => {
    const renderToString = rendering('<style>a{}</style><p>one</p><!-- note --><style scoped>b{}</style><p>two</p>')
    expect(await renderSsrMarkup(renderToString as never, '<ds-tag></ds-tag>')).toBe('<p>one</p><p>two</p>')
  })

  it('renders one component as declarative shadow DOM, not a full document', async () => {
    const renderToString = rendering('<p></p>')
    await renderSsrMarkup(renderToString as never, '<ds-tag></ds-tag>')
    expect(renderToString).toHaveBeenCalledWith('<ds-tag></ds-tag>', {
      fullDocument: false,
      serializeShadowRoot: 'declarative-shadow-dom',
    })
  })

  it('drops the rest of the markup after a block that never closes', async () => {
    expect(await renderSsrMarkup(rendering('<p>one</p><style>a{}<p>two</p>') as never, '<ds-tag></ds-tag>')).toBe(
      '<p>one</p>',
    )
  })

  it('returns an empty string when the render has no html', async () => {
    expect(await renderSsrMarkup(rendering(null) as never, '<ds-tag></ds-tag>')).toBe('')
  })

  it('fails when renderToString returns a stream', async () => {
    const renderToString = (async () => ({ pipe: () => undefined })) as never
    await expect(renderSsrMarkup(renderToString, '<ds-tag></ds-tag>')).rejects.toThrow('returned a stream')
  })
})
