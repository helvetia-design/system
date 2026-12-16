import { expect as playwrightExpect } from '@playwright/test'
import { describe, expect, it } from 'vitest'
import { matchers } from '.'
import { EventSpy } from '../page/event-spy'

const pwExpect = playwrightExpect.extend(matchers).configure({ timeout: 200 })

const spyWith = (...details: unknown[]) => {
  const spy = new EventSpy('dsChange')
  details.forEach(detail => spy.push({ detail } as CustomEvent))
  return spy
}

const pushLater = (spy: EventSpy, detail: unknown) => setTimeout(() => spy.push({ detail } as CustomEvent), 50)

describe('event matchers', () => {
  it('wait for an event that arrives after the assertion starts', async () => {
    const spy = spyWith()
    pushLater(spy, 42)
    await pwExpect(spy).toHaveReceivedEvent()
    pushLater(spy, 43)
    await pwExpect(spy).toHaveReceivedEventTimes(2)
    pushLater(spy, 44)
    await pwExpect(spy).toHaveReceivedEventDetail(44)
    pushLater(spy, 45)
    await pwExpect(spy).toHaveNthReceivedEventDetail(3, 45)
    await pwExpect(spy).toHaveFirstReceivedEventDetail(42)
  })

  it('fail after the timeout', async () => {
    await expect(pwExpect(spyWith()).toHaveReceivedEvent()).rejects.toThrow()
    await expect(pwExpect(spyWith()).toHaveReceivedEventDetail(1)).rejects.toThrow('was not received')
    await expect(pwExpect(spyWith(1, 2)).toHaveReceivedEventTimes(1)).rejects.toThrow('called 2 times')
    await expect(pwExpect(spyWith(1)).toHaveReceivedEventDetail(2)).rejects.toThrow('Expected: 2')
  })

  it('check a negated assertion once, without waiting', async () => {
    const start = Date.now()
    await pwExpect(spyWith()).not.toHaveReceivedEvent()
    await pwExpect(spyWith(1)).not.toHaveReceivedEventDetail(2)
    await expect(pwExpect(spyWith(1)).not.toHaveReceivedEvent()).rejects.toThrow()
    expect(Date.now() - start).toBeLessThan(200)
  })
})
