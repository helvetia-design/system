import { Build } from '@stencil/core'

/** Calls `handler` when web fonts finish loading, so text measurements can be redone. Returns the unsubscribe function. */
export const observeFonts = (handler: () => void): (() => void) => {
  if (!Build.isBrowser || typeof document === 'undefined' || !document.fonts) return () => undefined
  const fonts = document.fonts
  fonts.addEventListener('loadingdone', handler)
  void fonts.ready.then(handler)
  return () => fonts.removeEventListener('loadingdone', handler)
}
