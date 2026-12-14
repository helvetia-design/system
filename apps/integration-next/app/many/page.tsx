import { createElement } from 'react'
import { DsRoot } from '@helvetia-design/react'

/**
 * More ds-* components than Stencil's default `maxHydrateCount` (300) inside one server wrapper.
 * The ds-heading that each ds-card-title renders in its shadow root is created after the 400 badges,
 * so Stencil leaves it bare once the limit is reached.
 */
export default function ManyPage() {
  return (
    <main>
      <DsRoot>
        {Array.from({ length: 400 }, (_, i) => createElement('ds-badge', { key: i }, i))}
        {createElement(
          'ds-card',
          null,
          createElement('ds-card-header', null, createElement('ds-card-title', null, 'Title')),
        )}
      </DsRoot>
    </main>
  )
}
