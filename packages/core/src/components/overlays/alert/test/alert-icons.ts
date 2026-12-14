export const COLOR_ICONS = [
  ['primary', 'info-circle'],
  ['info', 'info-circle'],
  ['success', 'check-circle'],
  ['warning', 'alert-triangle'],
  ['danger', 'alert-octagon'],
] as const

export const UNSAFE_SVG =
  '<svg viewBox="0 0 10 10" onload="window.__pwned = true"><script>window.__pwned = true</script><path d="M0 0h10v10z"/></svg>'
