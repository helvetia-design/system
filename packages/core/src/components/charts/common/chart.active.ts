import type { ChartActiveEntry } from './chart.interfaces'

export const isActive = (active: readonly ChartActiveEntry[], name: string): boolean =>
  active.some(item => item.name === name)

/** True when other entries are highlighted and this one is not, so it gets dimmed. */
export const isInactive = (active: readonly ChartActiveEntry[], name: string): boolean =>
  active.length > 0 && !isActive(active, name)

/** Returns a new list with the entry, or the same list when it is already active. */
export const addActive = (active: ChartActiveEntry[], entry: ChartActiveEntry): ChartActiveEntry[] =>
  isActive(active, entry.name) ? active : [...active, entry]

/** Returns a new list without the entry, or the same list when it is not active. */
export const removeActive = (active: ChartActiveEntry[], entry: ChartActiveEntry): ChartActiveEntry[] =>
  isActive(active, entry.name) ? active.filter(item => item.name !== entry.name) : active
