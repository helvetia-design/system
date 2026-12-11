import type { Page } from '@playwright/test'
import { describe, expect, it } from 'vitest'
import { assertHydrated, trackConsoleErrors } from './assert-hydrated'

const fakePage = (leftover: number) => ({ on: () => undefined, evaluate: async () => leftover }) as unknown as Page

describe('assertHydrated', () => {
  it('names the missing DS_SSR_TESTING build as the usual cause of leftover c-id', async () => {
    const page = fakePage(3)
    trackConsoleErrors(page)
    await expect(assertHydrated(page)).rejects.toThrow(/DS_SSR_TESTING=true/)
  })

  it('passes without leftover c-id', async () => {
    const page = fakePage(0)
    trackConsoleErrors(page)
    await expect(assertHydrated(page)).resolves.toBeUndefined()
  })
})
