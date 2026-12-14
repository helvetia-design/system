import { expect, test } from '@helvetia-design/playwright'
import { renderToString } from '@helvetia-design/core/hydrate'
import { ssrSerializeShadowRoot } from '@helvetia-design/core/ssr'

// Mixed mode hoists scoped styles into <head>, which does not reach into a shadow root. Stencil
// must therefore copy the style of every scoped component nested in a shadow-DOM one into that root.
test.describe('mixed ssr nesting', () => {
  test('scoped components inside a shadow-DOM component carry their own style', async () => {
    const html = `<!doctype html><html><head></head><body><ds-root>
      <ds-modal open><ds-modal-header>H</ds-modal-header><ds-modal-body>B</ds-modal-body></ds-modal>
      <ds-counter></ds-counter><ds-datepicker></ds-datepicker><ds-file-upload></ds-file-upload>
      <ds-tabs><ds-tab>t</ds-tab><ds-tab-panel>p</ds-tab-panel></ds-tabs>
      <ds-carousel><ds-carousel-item>a</ds-carousel-item><ds-carousel-item>b</ds-carousel-item></ds-carousel>
      <ds-app-footer></ds-app-footer><ds-button>page</ds-button>
    </ds-root></body></html>`
    const rendered = await renderToString(html, { fullDocument: true, serializeShadowRoot: ssrSerializeShadowRoot })
    expect(rendered.diagnostics.filter(d => d.level === 'error')).toEqual([])
    const out = rendered.html ?? ''
    const dsdTags: string[] = ssrSerializeShadowRoot['declarative-shadow-dom']

    const roots = shadowRootContents(out)
    expect(roots.length).toBeGreaterThan(5)
    const nested = new Set<string>()
    for (const root of roots) {
      const styled = [...root.matchAll(/sty-id="sc-(ds-[a-z-]+)"/g)].map(m => m[1])
      const scopedTags = [...new Set([...root.matchAll(/<(ds-[a-z-]+)/g)].map(m => m[1]))].filter(
        tag => !dsdTags.includes(tag),
      )
      for (const tag of scopedTags) {
        nested.add(tag)
        expect(styled, `<${tag}> inside a shadow root has its style there`).toContain(tag)
      }
    }
    // the cases this test exists for really occurred
    expect([...nested]).toEqual(expect.arrayContaining(['ds-icon', 'ds-close', 'ds-button']))
    // and nothing that only lives in a shadow root leaked into <head>
    const head = out.slice(0, out.indexOf('</head>'))
    expect(head).toContain('sty-id="sc-ds-button"')
    expect(head).not.toContain('sty-id="sc-ds-close"')
  })
})

// Full content of every declarative shadow root, nested roots included. A lazy regex would stop at the
// first </template>, which closes a nested root, and miss the rest of the outer one.
const shadowRootContents = (html: string): string[] => {
  const open = /<template shadowrootmode="open"[^>]*>/g
  const tag = /<template\b[^>]*>|<\/template>/g
  const roots: string[] = []
  for (const start of html.matchAll(open)) {
    const from = start.index + start[0].length
    tag.lastIndex = from
    let depth = 1
    for (let m = tag.exec(html); m; m = tag.exec(html)) {
      depth += m[0] === '</template>' ? -1 : 1
      if (depth === 0) {
        roots.push(html.slice(from, m.index))
        break
      }
    }
  }
  return roots
}
