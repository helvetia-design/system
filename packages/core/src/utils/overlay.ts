/** Runs an overlay transition after the queued ones; a failure goes to `onError` so later transitions still run. */
export const queueTransition = (
  queue: Promise<void>,
  transition: () => Promise<void>,
  onError: (error: unknown) => void,
): Promise<void> => queue.then(transition).catch(onError)
