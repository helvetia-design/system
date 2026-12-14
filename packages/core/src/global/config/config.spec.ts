import { afterEach, describe, expect, test, vi } from 'vitest'
import { Config } from './config'
import { DsConfigObserver } from './observable/observer'

afterEach(() => vi.restoreAllMocks())

describe('Config observers', () => {
  test.each([
    ['attach', 'detach'],
    ['attachComponent', 'detachComponent'],
  ] as const)('%s / %s guard duplicates and unknowns silently', (attach, detach) => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    const config = new Config()
    const observer: DsConfigObserver = { configChanged: vi.fn() }

    config[attach](observer)
    config[attach](observer)
    config[detach](observer)
    config[detach](observer)
    config.language = 'fr'

    expect(observer.configChanged).toHaveBeenCalledTimes(1)
    expect(log).not.toHaveBeenCalled()
  })
})
