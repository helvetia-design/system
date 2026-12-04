export const COLOR_ICONS = [
  ['primary', 'bell'],
  ['info', 'information'],
  ['success', 'check'],
  ['warning', 'alert'],
  ['danger', 'alert'],
] as const

export const UNSAFE_SVG =
  '<svg viewBox="0 0 10 10" onload="window.__pwned = true"><script>window.__pwned = true</script><path d="M0 0h10v10z"/></svg>'
