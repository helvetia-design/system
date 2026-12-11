/**
 * Returns `true` if the keyboard event was triggered by the `Enter` key
 */
export function isTabKey(event: KeyboardEvent): boolean {
  return event.key === 'Tab'
}

/**
 * Returns `true` if the keyboard event was triggered by the `Enter` key
 */
export function isEnterKey(event: KeyboardEvent): boolean {
  return event.key === 'Enter'
}

/**
 * Returns `true` if the keyboard event was triggered by the `Space` key
 */
export function isSpaceKey(event: KeyboardEvent): boolean {
  return event.key === ' '
}

/**
 * Returns `true` if the keyboard event was triggered by the `Escape` key
 */
export function isEscapeKey(event: KeyboardEvent): boolean {
  return event.key === 'Escape'
}

/**
 * Returns `true` if the keyboard event was triggered by the `ArrowDown` key
 */
export function isArrowDownKey(event: KeyboardEvent): boolean {
  return event.key === 'ArrowDown' || event.key === 'Down'
}

/**
 * Returns `true` if the keyboard event was triggered by the `ArrowUp` key
 */
export function isArrowUpKey(event: KeyboardEvent): boolean {
  return event.key === 'ArrowUp' || event.key === 'Up'
}

/**
 * Returns `true` if the keyboard event was triggered by the `ArrowLeft` key
 */
export function isArrowLeftKey(event: KeyboardEvent): boolean {
  return event.key === 'ArrowLeft' || event.key === 'Left'
}

/**
 * Returns `true` if the keyboard event was triggered by the `ArrowRight` key
 */
export function isArrowRightKey(event: KeyboardEvent): boolean {
  return event.key === 'ArrowRight' || event.key === 'Right'
}

/**
 * Returns `true` if the keyboard event was triggered by the `Home` key
 */
export function isHomeKey(event: KeyboardEvent): boolean {
  return event.key === 'Home'
}

/**
 * Returns `true` if the keyboard event was triggered by the `End` key
 */
export function isEndKey(event: KeyboardEvent): boolean {
  return event.key === 'End'
}

/**
 * Index the roving focus of a tablist moves to for `key`, or `undefined` if the key does not move it.
 */
export function nextRovingIndex(
  event: KeyboardEvent,
  count: number,
  currentIndex: number,
  vertical: boolean,
): number | undefined {
  if (count <= 0) return undefined
  if (isHomeKey(event)) return 0
  if (isEndKey(event)) return count - 1
  if (vertical ? isArrowDownKey(event) : isArrowRightKey(event)) return (currentIndex + 1) % count
  if (vertical ? isArrowUpKey(event) : isArrowLeftKey(event)) return (currentIndex - 1 + count) % count
  return undefined
}

/**
 * Calls `callback` and prevents the default action when `event` is Enter or Space.
 */
export function onActivationKey(event: KeyboardEvent, callback: () => void): void {
  if (isEnterKey(event) || isSpaceKey(event)) {
    event.preventDefault()
    callback()
  }
}
