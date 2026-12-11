import { afterEach, describe, expect, test, vi } from 'vitest'
import { Subject } from './signal'

class TestSubject extends Subject<(data?: number) => void, number> {}

afterEach(() => vi.restoreAllMocks())

describe('Subject', () => {
  test('guards duplicate attach and unknown detach silently', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    const subject = new TestSubject()
    const observer = vi.fn()

    subject.attach(observer)
    subject.attach(observer)
    subject.notify(1)
    subject.detach(observer)
    subject.detach(observer)
    subject.notify(2)

    expect(observer).toHaveBeenCalledTimes(1)
    expect(log).not.toHaveBeenCalled()
  })
})
