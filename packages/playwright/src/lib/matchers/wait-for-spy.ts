import type { ExpectMatcherState } from '@playwright/test'

const POLL_INTERVAL = 20

/**
 * Re-checks an event spy until the condition holds or the expect timeout ends, and returns the last result.
 * Events reach the spy through a Playwright exposed function, so an action can resolve before its event arrives.
 * A negated assertion checks once: waiting for an event that must not arrive would always use up the timeout.
 */
export async function waitForSpy({ isNot, timeout }: ExpectMatcherState, condition: () => boolean): Promise<boolean> {
  const deadline = Date.now() + timeout
  while (!condition()) {
    if (isNot || Date.now() >= deadline) {
      return false
    }
    await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL))
  }
  return true
}
