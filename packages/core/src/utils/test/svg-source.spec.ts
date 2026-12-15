import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { clearSvgCache, fetchSvg, sanitizeSvg } from '../svg'
import { SvgSource } from '../svg-source'

vi.mock('../svg', async importOriginal => {
  const original = await importOriginal<typeof import('../svg')>()
  return { ...original, fetchSvg: vi.fn(original.fetchSvg), sanitizeSvg: vi.fn(original.sanitizeSvg) }
})

const svgOf = (id: string) => `<svg xmlns="http://www.w3.org/2000/svg"><circle id="${id}"/></svg>`

const stubFetch = () => {
  const pending = new Map<string, (body: string) => void>()
  const fetchMock = vi.fn(
    (url: string) =>
      new Promise(resolve => {
        pending.set(new URL(url).pathname, body =>
          resolve({ ok: true, status: 200, text: () => Promise.resolve(body) }),
        )
      }),
  )
  vi.stubGlobal('fetch', fetchMock)
  const respond = async (path: string, body: string) => {
    await vi.waitFor(() => expect(pending.has(path)).toBe(true))
    pending.get(path)!(body)
  }
  return { fetchMock, respond }
}

const settle = () => new Promise(resolve => setTimeout(resolve, 0))

beforeEach(() => {
  clearSvgCache()
  vi.clearAllMocks()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('SvgSource', () => {
  test('drops the response of a replaced src', async () => {
    const { respond } = stubFetch()
    const source = new SvgSource()
    const apply = vi.fn()

    source.update('/a.svg', '', apply)
    source.update('/b.svg', '', apply)

    await respond('/b.svg', svgOf('b'))
    await vi.waitFor(() => expect(apply).toHaveBeenCalledOnce())
    await respond('/a.svg', svgOf('a'))
    await settle()

    expect(apply).toHaveBeenCalledOnce()
    expect(apply.mock.calls[0][0]).toContain('id="b"')
  })

  test('drops the response of a cleared src', async () => {
    const { respond } = stubFetch()
    const source = new SvgSource()
    const apply = vi.fn()

    source.update('/a.svg', '', apply)
    source.update('', '', apply)
    await respond('/a.svg', svgOf('a'))
    await settle()

    expect(apply.mock.calls).toEqual([['']])
  })

  test('applies nothing while the fetch of the same src is pending', async () => {
    const { respond } = stubFetch()
    const source = new SvgSource()
    const apply = vi.fn()

    source.update('/a.svg', '', apply)
    source.update('/a.svg', '', apply)
    expect(apply).not.toHaveBeenCalled()

    await respond('/a.svg', svgOf('a'))
    await vi.waitFor(() => expect(apply).toHaveBeenCalledOnce())
  })

  test('applies the fetched markup again without a new fetch while src stays the same', async () => {
    const { respond } = stubFetch()
    const source = new SvgSource()
    const apply = vi.fn()

    source.update('/a.svg', '', apply)
    await respond('/a.svg', svgOf('a'))
    await vi.waitFor(() => expect(apply).toHaveBeenCalledOnce())

    source.update('/a.svg', '', apply)

    expect(apply).toHaveBeenCalledTimes(2)
    expect(apply.mock.calls[1][0]).toContain('id="a"')
    expect(fetchSvg).toHaveBeenCalledOnce()
  })

  test('fetches the same src again after src was cleared', async () => {
    const { respond } = stubFetch()
    const source = new SvgSource()
    const apply = vi.fn()

    source.update('/a.svg', '', apply)
    await respond('/a.svg', svgOf('a'))
    await vi.waitFor(() => expect(apply).toHaveBeenCalledOnce())

    source.update('', '', apply)
    source.update('/a.svg', '', apply)
    await vi.waitFor(() => expect(apply).toHaveBeenCalledTimes(3))

    expect(apply.mock.calls[1][0]).toBe('')
    expect(apply.mock.calls[2][0]).toContain('id="a"')
    expect(fetchSvg).toHaveBeenCalledTimes(2)
  })

  test('applies an inline svg synchronously and sanitizes an unchanged svg only once', () => {
    const source = new SvgSource()
    const apply = vi.fn()
    const raw = svgOf('inline')

    source.update('', raw, apply)
    source.update('', raw, apply)

    expect(apply).toHaveBeenCalledTimes(2)
    expect(apply.mock.calls[1][0]).toContain('id="inline"')
    expect(sanitizeSvg).toHaveBeenCalledOnce()
  })

  test('prefers src over svg and switches to the svg once src is cleared', async () => {
    const { respond } = stubFetch()
    const source = new SvgSource()
    const apply = vi.fn()

    source.update('/a.svg', svgOf('inline'), apply)
    await respond('/a.svg', svgOf('a'))
    await vi.waitFor(() => expect(apply).toHaveBeenCalledOnce())
    expect(apply.mock.calls[0][0]).toContain('id="a"')

    source.update('', svgOf('inline'), apply)

    expect(apply.mock.calls[1][0]).toContain('id="inline"')
  })
})
