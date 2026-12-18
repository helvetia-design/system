import { addActive, removeActive } from './chart.active'
import type { ChartActivateDetail, ChartActiveEntry } from './chart.interfaces'

/** The chart component: its highlight state and its two events. */
export interface ChartActiveHost {
  active: ChartActiveEntry[]
  dsActivateEventEmitter: { emit: (detail: ChartActivateDetail) => unknown }
  dsDeactivateEventEmitter: { emit: (detail: ChartActivateDetail) => unknown }
}

/**
 * Owns which entries are highlighted and why: by the pointer, by keyboard focus, or by `activeEntries`.
 * An entry stays highlighted while any of them holds it, and entries from `activeEntries` are never dropped.
 */
export class ChartActiveController {
  private pointer?: string
  private keyboard?: string
  private external: ChartActiveEntry[] = []

  constructor(private readonly host: ChartActiveHost) {}

  /** Replaces the entries set from outside and resets the highlight to them. */
  setExternal(entries: ChartActiveEntry[]) {
    this.external = entries
    this.host.active = entries
  }

  activate(entry: ChartActiveEntry) {
    const next = addActive(this.host.active, entry)
    if (next === this.host.active) return
    this.host.active = next
    this.host.dsActivateEventEmitter.emit({ value: entry, entries: next })
  }

  deactivate(entry: ChartActiveEntry) {
    const next = removeActive(this.host.active, entry)
    if (next === this.host.active) return
    this.host.active = next
    this.host.dsDeactivateEventEmitter.emit({ value: entry, entries: next })
  }

  /** Highlights the entry under the pointer, or ends the pointer highlight with `undefined`. */
  setPointer(entry: ChartActiveEntry | undefined) {
    const name = entry?.name
    if (name === this.pointer) return
    const previous = this.pointer
    this.pointer = name
    if (previous !== undefined) this.releaseLegend(previous)
    if (entry) this.activate(entry)
  }

  /** Highlights the entry of the focused cell. */
  setKeyboard(entry: ChartActiveEntry) {
    this.keyboard = entry.name
    this.activate(entry)
  }

  /** Ends the keyboard highlight when the focus leaves the entry. */
  releaseKeyboard() {
    const previous = this.keyboard
    this.keyboard = undefined
    if (previous !== undefined && previous !== this.pointer && !this.isExternal(previous)) {
      this.deactivate({ name: previous })
    }
  }

  /** Ends a highlight from a legend entry, unless keyboard focus or `activeEntries` holds it. */
  releaseLegend(name: string) {
    if (this.keyboard !== name && !this.isExternal(name)) this.deactivate({ name })
  }

  private isExternal(name: string): boolean {
    return this.external.some(entry => entry.name === name)
  }
}
