export const pauseHandlers = (el: HTMLElement, pause: () => void, resume: () => void) => ({
  onMouseEnter: pause,
  onMouseLeave: () => {
    if (!el.matches(':focus-within')) resume()
  },
  onFocusin: pause,
  onFocusout: (ev: FocusEvent) => {
    const focusStaysInside = ev.relatedTarget instanceof Node && el.contains(ev.relatedTarget)
    if (!focusStaysInside && !el.matches(':hover')) resume()
  },
})
