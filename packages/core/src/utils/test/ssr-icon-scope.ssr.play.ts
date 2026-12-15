import { expect, test } from '@helvetia-design/playwright'
import { renderToString } from '@helvetia-design/core/hydrate'
import { ssrSerializeShadowRoot } from '@helvetia-design/core/ssr'

// Scoped SSR styles only elements that carry the scope class. The svg is injected through `innerHTML`, so
// the icon copies the class from `#inner` to the svg and its children after rendering.
test.describe('scoped ssr icon svg', () => {
  test('the svg and its children carry the icon scope class', async () => {
    const svg = '<svg viewBox="0 0 24 24"><g><path d="M0 0h24v24H0z"></path></g></svg>'
    const rendered = await renderToString(`<ds-icon svg='${svg}'></ds-icon>`, {
      fullDocument: true,
      serializeShadowRoot: ssrSerializeShadowRoot,
    })
    expect(rendered.diagnostics.filter(d => d.level === 'error')).toEqual([])

    const inner = /<div id="inner"[^>]*>([\s\S]*?)<\/div>/.exec(rendered.html ?? '')?.[1] ?? ''
    const tags = [...inner.matchAll(/<(svg|g|path)\b[^>]*>/g)]
    expect(tags.map(m => m[1])).toEqual(['svg', 'g', 'path'])
    for (const [tag, name] of tags) {
      expect(tag, `<${name}> in #inner`).toMatch(/class="[^"]*\bsc-ds-icon\b/)
    }
  })
})
