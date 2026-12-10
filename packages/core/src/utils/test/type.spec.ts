import { Type } from '../property-decorators'

const host = { localName: 'ds-test' }

vi.mock('@stencil/core', () => ({
  Build: { isServer: false },
  getElement: () => host,
}))

class Sample {
  @Type(['string', 'number'])
  value: unknown

  componentDidLoad?(): void
}

const load = (value: unknown) => {
  const instance = new Sample()
  instance.value = value
  instance.componentDidLoad?.()
}

describe('Type with a union of types', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  test.each(['on', 7])('accepts %j', value => {
    load(value)

    expect(console.error).not.toHaveBeenCalled()
  })

  test('rejects a type outside the union', () => {
    load(true)

    expect(console.error).toHaveBeenCalledWith(
      '[ds-test] Property "value" must be of type "string" or "number". Received: true.',
      host,
    )
  })
})
