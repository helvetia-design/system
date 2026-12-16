import { expect, type ExpectMatcherState } from '@playwright/test'
import deepEqual from 'fast-deep-equal'

import type { EventSpy } from '../page/event-spy'
import { waitForSpy } from './wait-for-spy'

export async function toHaveReceivedEventDetail(this: ExpectMatcherState, eventSpy: EventSpy, eventDetail: any) {
  if (eventSpy === null || eventSpy === undefined) {
    return {
      message: () => `toHaveReceivedEventDetail event spy is null`,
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
      message: () => `toHaveReceivedEventDetail did not receive an event spy`,
      pass: false,
    }
  }

  const pass = await waitForSpy(
    this,
    () => eventSpy.lastEvent != null && deepEqual(eventSpy.lastEvent.detail, eventDetail),
  )

  if (eventSpy.lastEvent === null || eventSpy.lastEvent === undefined) {
    return {
      message: () => `event "${eventSpy.eventName}" was not received`,
      pass: false,
    }
  }

  if (!pass && !this.isNot) {
    // throws with a readable diff
    expect(eventSpy.lastEvent.detail).toEqual(eventDetail)
  }

  return {
    message: () => `expected event "${eventSpy.eventName}" detail to ${pass ? 'not ' : ''}equal`,
    pass: pass,
  }
}
