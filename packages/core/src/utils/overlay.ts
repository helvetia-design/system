/** Duration of the overlay enter and leave transition; must match the `300ms` transitions in the overlay stylesheets. */
export const OVERLAY_ANIMATION_MS = 300

/** Runs an overlay transition after the queued ones; a failure goes to `onError` so later transitions still run. */
export const queueTransition = (
  queue: Promise<void>,
  transition: () => Promise<void>,
  onError: (error: unknown) => void,
): Promise<void> => queue.then(transition).catch(onError)
