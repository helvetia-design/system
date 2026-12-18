import type { RenderToString } from './mount-ssr'
import { serializeShadowRoot } from './ssr-mode'

/** Renders `html` with `renderToString` in the project's SSR mode (see `serializeShadowRoot()`) and fails on render errors or when no component rendered server-side. */
export const renderSsr = async (renderToString: RenderToString, html: string, url: string, caller: string) => {
  const rendered = await renderToString(html, {
    fullDocument: true,
    // Stencil's default stops after 300 components and leaves the rest as bare tags
    maxHydrateCount: Number.MAX_SAFE_INTEGER,
    url,
    serializeShadowRoot: serializeShadowRoot(),
  })
  if (!('diagnostics' in rendered)) {
    throw new Error(`${caller}: renderToString unexpectedly returned a stream`)
  }
  const errors = rendered.diagnostics.filter(d => d.level === 'error')
  if (errors.length) {
    throw new Error(`${caller}: SSR render failed:\n${errors.map(e => e.messageText).join('\n\n')}`)
  }
  // `shadowrootmode` alone isn't a reliable "SSR actually happened" signal — some components
  // (e.g. ds-content, ds-stack, ds-root) render light DOM only. `hydratedCount` reflects every
  // component Stencil actually rendered server-side, regardless of shadow DOM usage.
  if (!rendered.hydratedCount) {
    throw new Error(`${caller}: hydratedCount is 0 — no component rendered server-side`)
  }
  if (rendered.html === null) {
    throw new Error(`${caller}: renderToString returned no html`)
  }
  return rendered.html
}

const withoutBlocks = (html: string, open: string, close: string) => {
  let result = ''
  let position = 0
  while (position < html.length) {
    const start = html.indexOf(open, position)
    if (start === -1) {
      return result + html.slice(position)
    }
    result += html.slice(position, start)
    const end = html.indexOf(close, start)
    if (end === -1) {
      return result
    }
    position = end + close.length
  }
  return result
}

/** Renders one component with `renderToString` and returns its markup without `<style>` blocks and comments, for assertions on the server markup. */
export const renderSsrMarkup = async (renderToString: RenderToString, html: string) => {
  const rendered = await renderToString(html, { fullDocument: false, serializeShadowRoot: 'declarative-shadow-dom' })
  if (!('diagnostics' in rendered)) {
    throw new Error('renderSsrMarkup: renderToString unexpectedly returned a stream')
  }
  return withoutBlocks(withoutBlocks(rendered.html ?? '', '<style', '</style>'), '<!--', '-->')
}
