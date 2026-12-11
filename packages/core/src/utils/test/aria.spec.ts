import { tabPanelHostAttributes } from '../aria'

describe('tabPanelHostAttributes', () => {
  test('should expose a selected panel and make it focusable', () => {
    expect(tabPanelHostAttributes(true)).toEqual({
      'role': 'tabpanel',
      'class': { 'is-selected': true },
      'aria-hidden': null,
      'tabIndex': 0,
    })
  })

  test('should hide an unselected panel and take it out of the tab order', () => {
    expect(tabPanelHostAttributes(false)).toEqual({
      'role': 'tabpanel',
      'class': { 'is-selected': false },
      'aria-hidden': 'true',
      'tabIndex': -1,
    })
  })
})
