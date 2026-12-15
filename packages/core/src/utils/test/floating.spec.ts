import { computePosition, type Middleware } from '@floating-ui/dom'
import { positionFloating } from '../floating'

vi.mock('@floating-ui/dom', () => ({
  computePosition: vi.fn(),
}))

describe('floating', () => {
  describe('positionFloating', () => {
    const result = { x: 12, y: 34, placement: 'top-start', middlewareData: {}, strategy: 'fixed' }

    beforeEach(() => {
      vi.mocked(computePosition).mockResolvedValue(result as never)
    })

    test('should write left and top and the placement side to the floating element', async () => {
      const floating = document.createElement('div')

      await positionFloating(document.createElement('button'), floating, { placement: 'bottom' })

      expect(floating.style.left).toBe('12px')
      expect(floating.style.top).toBe('34px')
      expect(floating.dataset['placement']).toBe('top')
    })

    test('should return the computePosition result', async () => {
      const actual = await positionFloating(document.createElement('button'), document.createElement('div'), {
        placement: 'bottom',
      })

      expect(actual).toBe(result)
    })

    test('should use the fixed strategy and drop undefined and false middleware', async () => {
      const first: Middleware = { name: 'first', fn: () => ({}) }
      const second: Middleware = { name: 'second', fn: () => ({}) }
      const reference = document.createElement('button')

      await positionFloating(reference, document.createElement('div'), {
        placement: 'left',
        middleware: [first, undefined, false, second],
      })

      expect(computePosition).toHaveBeenCalledWith(reference, expect.any(HTMLElement), {
        placement: 'left',
        strategy: 'fixed',
        middleware: [first, second],
      })
    })
  })
})
