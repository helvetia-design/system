import type { ExpectMatcherState } from '@playwright/test'

import type { EventSpy } from '../page/event-spy'
import { waitForSpy } from './wait-for-spy'

export async function toHaveReceivedEventTimes(this: ExpectMatcherState, eventSpy: EventSpy, count: number) {
  if (!eventSpy) {
    return {
      message: () => `toHaveReceivedEventTimes event spy is null`,
      pass: false,
    }
  }

  if (typeof (eventSpy as any).then === 'function') {
    return {
      message: () =>
        `expected spy to have received event, but it was not resolved (did you forget an await operator?).`,
      pass: false,
    }
  }

  if (!eventSpy.eventName) {
    return {
      message: () => `toHaveReceivedEventTimes did not receive an event spy`,
      pass: false,
    }
  }

  const pass = await waitForSpy(this, () => eventSpy.length === count)

  return {
    message: () =>
      `expected event "${eventSpy.eventName}" to have been called ${count} times, but it was called ${eventSpy.events.length} times`,
    pass: pass,
  }
}
