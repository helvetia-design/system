/* eslint-disable @typescript-eslint/no-namespace */
interface CustomMatchers<R = unknown> {
  /**
   * Waits until the event spy received the expected event.
   */
  toHaveReceivedEvent(): Promise<R>

  /**
   * Waits until the last event the spy received has the expected detail.
   * @param eventDetail The expected detail of the event.
   */
  toHaveReceivedEventDetail(eventDetail: any): Promise<R>

  /**
   * Waits until the event has been received the expected number of times.
   * A count of 0 checks once, so let the page settle before asserting it.
   */
  toHaveReceivedEventTimes(count: number): Promise<R>
}

declare global {
  namespace PlaywrightTest {
    interface Matchers<R> extends CustomMatchers<R> {}
  }
}

export {}
