import { linkItemsToPanels } from '../dom'

const item = (name: string, id = '') => Object.assign(document.createElement('div'), { name, id })
const panel = (forName: string, id = '') => Object.assign(document.createElement('div'), { for: forName, id })

describe('linkItemsToPanels', () => {
  test('should generate ids and link each item to the panel with the matching name', () => {
    let counter = 0
    const items = [item('a'), item('b')]
    const panels = [panel('b'), panel('a')]

    linkItemsToPanels(items, panels, 'ds-tab', () => counter++)

    expect(items.map(i => i.id)).toEqual(['ds-tab-0', 'ds-tab-2'])
    expect(panels.map(p => p.id)).toEqual(['ds-tab-panel-3', 'ds-tab-panel-1'])
    expect(items[0].getAttribute('aria-controls')).toBe('ds-tab-panel-1')
    expect(panels[1].getAttribute('aria-labelledby')).toBe('ds-tab-0')
    expect(items[1].getAttribute('aria-controls')).toBe('ds-tab-panel-3')
    expect(panels[0].getAttribute('aria-labelledby')).toBe('ds-tab-2')
  })

  test('should keep existing ids', () => {
    const items = [item('a', 'my-tab')]
    const panels = [panel('a', 'my-panel')]

    linkItemsToPanels(items, panels, 'ds-tab', () => 0)

    expect(items[0].getAttribute('aria-controls')).toBe('my-panel')
    expect(panels[0].getAttribute('aria-labelledby')).toBe('my-tab')
  })

  test('should skip items without a name and leave items without a panel unlinked', () => {
    let counter = 0
    const unnamed = item('')
    const orphan = item('x')

    linkItemsToPanels([unnamed, orphan], [], 'ds-step', () => counter++)

    expect(unnamed.id).toBe('')
    expect(orphan.id).toBe('ds-step-0')
    expect(orphan.hasAttribute('aria-controls')).toBe(false)
  })
})
