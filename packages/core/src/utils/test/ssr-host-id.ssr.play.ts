import { expect, holdHydration, template, test, waitForServerMarkup } from '@helvetia-design/playwright'
import { renderToString } from '@helvetia-design/core/hydrate'
import { ssrSerializeShadowRoot } from '@helvetia-design/core/ssr'

// In scoped markup the host carries the component's scope class, so a rule like `#button.sc-ds-button` also matches
// a page element `<ds-button id="button">` unless it is nested under `:host`.
const CASES: [tag: string, id: string, scopedOnly?: true][] = [
  ['ds-button', 'button'],
  ['ds-card', 'card'],
  ['ds-text', 'text'],
  ['ds-heading', 'heading'],
  ['ds-checkbox', 'hint'],
  ['ds-radio', 'hint'],
  // declarative shadow DOM in the mixed config, so only plain `scoped` exposes them
  ['ds-app-navbar', 'nav', true],
  ['ds-segment', 'pill', true],
]

test.describe('scoped ssr host id', () => {
  CASES.forEach(([tag, id, scopedOnly]) => {
    test(`<${tag} id="${id}"> is styled like the same host without the id`, async ({ page }, testInfo) => {
      const url = `${testInfo.project.use.baseURL}/ssr-host-id-${tag}`
      const rendered = await renderToString(
        template(`<${tag} data-case="plain">Label</${tag}><${tag} data-case="with-id" id="${id}">Label</${tag}>`),
        { fullDocument: true, url, serializeShadowRoot: scopedOnly ? 'scoped' : ssrSerializeShadowRoot },
      )
      await page.route(url, route =>
        route.fulfill({ status: 200, contentType: 'text/html', body: rendered.html as string }),
      )
      await holdHydration(page)
      await page.mainFrame().goto(url, { waitUntil: 'commit' })
      await waitForServerMarkup(page)

      const styleOf = (dataCase: string) =>
        page.evaluate(name => {
          const style = getComputedStyle(document.querySelector(`[data-case="${name}"]`) as Element)
          return Object.fromEntries(Array.from(style).map(prop => [prop, style.getPropertyValue(prop)]))
        }, dataCase)

      const plain = await styleOf('plain')
      const withId = await styleOf('with-id')
      expect(Object.keys(plain).length).toBeGreaterThan(100)
      expect(withId).toEqual(plain)
    })
  })
})
