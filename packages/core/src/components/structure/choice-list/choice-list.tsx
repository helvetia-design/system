import { Component, Element, Event, EventEmitter, h, Host, Prop, Watch } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import { DsComponentInterface } from '@global'
import {
  areArraysEqual,
  isArrowDownKey,
  isArrowUpKey,
  isEndKey,
  isEnterKey,
  isHomeKey,
  isSpaceKey,
  Logger,
  type LogInstance,
  OneOf,
  Type,
} from '@utils'
import {
  CHOICE_LIST_INDICATORS,
  CHOICE_LIST_SELECTIONS,
  type ChoiceListChangeDetail,
  type ChoiceListIndicator,
  type ChoiceListSelection,
} from './choice-list.interfaces'

// ds-token-check: intentional — typeahead buffer lifetime, not a motion duration
const TYPEAHEAD_RESET_MS = 500

/**
 * Choice list shows rows the user picks from. With `selection="none"` it is a plain list of link or button rows;
 * with `single` or `multiple` it is a listbox of options with one tab stop and arrow-key navigation.
 *
 * @slot - The `ds-choice-item` rows, or `ds-choice-group` elements that hold rows under a heading.
 * @part list - The element that wraps the rows.
 */
@Component({
  tag: 'ds-choice-list',
  styleUrl: 'choice-list.host.scss',
  shadow: true,
})
export class ChoiceList implements DsComponentInterface {
  log!: LogInstance

  @Logger('choice-list')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  private activeItem?: HTMLDsChoiceItemElement
  // Groups whose `open` the default rule set; the user or the consumer taking over removes them
  private ruled = new WeakSet<HTMLDsChoiceGroupElement>()
  private typeahead = ''
  private typeaheadTimer?: ReturnType<typeof setTimeout>

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * The accessible name of the list (`aria-label`). Required when `selection` is `single` or `multiple`.
   */
  @Prop()
  @Type('string')
  readonly accessibleName: string = ''

  /**
   * If `true`, each `ds-choice-group` folds behind its heading. Needs groups; rows outside a group are not supported.
   * With `single` or `multiple`, each open group is its own listbox and arrows stay inside it.
   */
  @Prop()
  @Type('boolean')
  readonly collapsible: boolean = false

  /**
   * If `true`, a line separates the rows.
   */
  @Prop()
  @Type('boolean')
  readonly dividers: boolean = true

  /**
   * The marker that shows the selected state. Defaults to `check` for `single` and `control` for `multiple`.
   * `none` is only valid with `selection="none"`; otherwise the default applies.
   */
  @Prop()
  @OneOf(CHOICE_LIST_INDICATORS)
  readonly indicator?: ChoiceListIndicator

  /**
   * How rows are selected. `none` renders link or button rows, `single` and `multiple` render a listbox.
   */
  @Prop({ reflect: true })
  @OneOf(CHOICE_LIST_SELECTIONS)
  readonly selection: ChoiceListSelection = 'none'

  /**
   * The value of the selected row. A string for `single`; for `multiple` an array, or a comma-separated string.
   * The list updates it when the user selects a row.
   */
  @Prop({ mutable: true, reflect: true })
  @Type(['string', 'array'])
  value: string | string[] = ''

  /**
   * Emitted after the user changes the selection, with the new value.
   */
  @Event() dsChange!: EventEmitter<ChoiceListChangeDetail>

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  componentWillLoad() {
    this.syncItems()
  }

  disconnectedCallback() {
    clearTimeout(this.typeaheadTimer)
  }

  componentDidLoad() {
    this.warn()
  }

  /**
   * WATCHERS
   * ─────────────────────────────────────────────────────
   */

  @Watch('selection')
  selectionChanged() {
    this.syncItems()
    this.warn()
  }

  @Watch('value')
  valueChanged() {
    // The tab stop follows the selected row again, also after the user moved focus with the arrows
    this.activeItem = undefined
    this.syncItems()
  }

  @Watch('indicator')
  indicatorChanged() {
    this.syncItems()
    this.warn()
  }

  @Watch('collapsible')
  collapsibleChanged() {
    this.syncItems()
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private warn() {
    if (this.selection !== 'none' && !this.accessibleName) {
      console.warn('[ds-choice-list] `accessibleName` is required when `selection` is "single" or "multiple".')
    }
    if (this.selection !== 'none' && this.indicator === 'none') {
      console.warn('[ds-choice-list] `indicator="none"` is only valid with `selection="none"`. Using the default.')
    }
    // No `:scope` here: the SSR DOM does not support it
    if (this.el.querySelector('ds-choice-group ds-choice-group')) {
      console.warn(
        '[ds-choice-list] Groups nest one level only. A `ds-choice-group` inside another group is not synced.',
      )
    }
    if (this.collapsible && this.children_('DS-CHOICE-ITEM', this.el).length) {
      console.warn('[ds-choice-list] A `collapsible` list needs every `ds-choice-item` inside a `ds-choice-group`.')
    }
  }

  private get items(): HTMLDsChoiceItemElement[] {
    // Rows sit directly in the list or one level down in a group, in DOM order. No `:scope`: the SSR DOM lacks it.
    return Array.from(this.el.children).flatMap(child =>
      child.tagName === 'DS-CHOICE-ITEM'
        ? [child]
        : child.tagName === 'DS-CHOICE-GROUP'
          ? this.children_('DS-CHOICE-ITEM', child)
          : [],
    ) as HTMLDsChoiceItemElement[]
  }

  private children_(tag: string, parent: Element) {
    return Array.from(parent.children).filter(child => child.tagName === tag)
  }

  // The direct parent only: `closest` would climb past this list into the group of an outer one
  private groupOf(item: HTMLDsChoiceItemElement): HTMLDsChoiceGroupElement | null {
    return item.parentElement?.tagName === 'DS-CHOICE-GROUP' ? (item.parentElement as HTMLDsChoiceGroupElement) : null
  }

  // Arrows, Home/End and typeahead stay inside the group of a collapsible list
  private scope(item: HTMLDsChoiceItemElement): HTMLDsChoiceItemElement[] {
    const group = this.collapsible ? this.groupOf(item) : null
    return group ? this.items.filter(entry => this.groupOf(entry) === group) : this.items
  }

  private get groups(): HTMLDsChoiceGroupElement[] {
    return this.children_('DS-CHOICE-GROUP', this.el) as HTMLDsChoiceGroupElement[]
  }

  // A row is disabled by its own prop or by its group
  private isDisabled(item: HTMLDsChoiceItemElement) {
    return item.disabled || !!this.groupOf(item)?.disabled
  }

  private get selected(): string[] {
    const raw = this.value
    const list = Array.isArray(raw)
      ? raw
      : typeof raw === 'string' && raw !== ''
        ? this.selection === 'multiple'
          ? raw.split(',').map(entry => entry.trim())
          : [raw]
        : []
    return this.selection === 'single' ? list.slice(0, 1) : list
  }

  private get effectiveIndicator(): ChoiceListIndicator {
    if (this.selection === 'none') return 'none'
    const fallback = this.selection === 'single' ? 'check' : 'control'
    return !this.indicator || this.indicator === 'none' ? fallback : this.indicator
  }

  private syncItems() {
    const items = this.items
    const selected = this.selected
    const indicator = this.effectiveIndicator
    const groups = this.groups

    groups.forEach(group => {
      group.groupSelection = this.selection
      group.collapsible = this.collapsible
      group.selectedCount = items.filter(item => this.groupOf(item) === group && selected.includes(item.value)).length
    })
    // A group the consumer left without `open` starts open when it holds the selection, else the first one when none does
    if (this.collapsible) {
      const undecided = groups.filter(group => group.open === undefined)
      undecided.forEach(group => (group.open = group.selectedCount > 0))
      if (undecided.length && !groups.some(group => group.open)) undecided[0].open = true
      // Remember which groups the rule opened, so a value that arrives later can still open its group
      undecided.forEach(group => this.ruled.add(group))
      groups.forEach(group => {
        if (this.ruled.has(group) && group.selectedCount > 0) group.open = true
      })
    }

    // A row that has focus and turns disabled (its group did) hands focus to the new tab stop
    const lostFocus = items.find(item => item.matches(':focus-within') && this.isDisabled(item))
    if (!this.activeItem || !items.includes(this.activeItem) || this.isDisabled(this.activeItem))
      this.activeItem = undefined
    const enabled = items.filter(item => !this.isDisabled(item))
    // One tab stop for the list, or one per open group when it folds
    const pools = this.collapsible
      ? groups.filter(group => group.open).map(group => enabled.filter(item => this.groupOf(item) === group))
      : [enabled]
    const roving = new Set<HTMLDsChoiceItemElement>()
    if (this.selection !== 'none') {
      pools.forEach(pool => {
        const pick =
          (this.activeItem && pool.includes(this.activeItem) ? this.activeItem : undefined) ??
          pool.find(item => selected.includes(item.value)) ??
          pool[0]
        if (pick) roving.add(pick)
      })
    }

    items.forEach(item => {
      item.groupSelection = this.selection
      item.groupIndicator = indicator
      item.selected = selected.includes(item.value)
      item.focusable = roving.has(item)
      item.groupDisabled = !!this.groupOf(item)?.disabled
      // No line before a heading or after the last row of a group
      const next = item.nextElementSibling
      item.groupEdge = next ? next.tagName === 'DS-CHOICE-GROUP' : item.parentElement !== this.el
    })
    if (lostFocus) [...roving][0]?.focus()
  }

  private select(item: HTMLDsChoiceItemElement) {
    if (this.selection === 'none' || this.isDisabled(item)) return

    if (this.selection === 'single') {
      if (this.selected[0] === item.value) return
      this.value = item.value
      this.dsChange.emit(this.value)
      return
    }

    const next = new Set(this.selected)
    if (next.has(item.value)) next.delete(item.value)
    else next.add(item.value)
    // DOM order, not click order
    const value = this.items.map(entry => entry.value).filter(entry => next.has(entry))
    if (areArraysEqual(value, this.selected)) return
    this.value = value
    this.dsChange.emit(value)
  }

  private focusItem(item?: HTMLDsChoiceItemElement) {
    if (!item) return
    this.activeItem = item
    this.syncItems()
    item.focus()
  }

  private handleTypeahead(key: string, items: HTMLDsChoiceItemElement[], current: number) {
    this.typeahead += key.toLowerCase()
    clearTimeout(this.typeaheadTimer)
    this.typeaheadTimer = setTimeout(() => (this.typeahead = ''), TYPEAHEAD_RESET_MS)

    // A single character jumps to the next match, so repeating it cycles through the matches
    const from = this.typeahead.length === 1 ? current + 1 : Math.max(current, 0)
    const ordered = [...items.slice(from), ...items.slice(0, from)]
    this.focusItem(
      ordered.find(entry => !this.isDisabled(entry) && entry.label.trim().toLowerCase().startsWith(this.typeahead)),
    )
  }

  private itemFromEvent(ev: Event): HTMLDsChoiceItemElement | null {
    return (ev.target as HTMLElement | null)?.closest('ds-choice-item') ?? null
  }

  /**
   * EVENT HANDLERS
   * ─────────────────────────────────────────────────────
   */

  private handleClick = (ev: MouseEvent) => {
    if (this.selection === 'none') return
    const item = this.itemFromEvent(ev)
    if (!item || this.isDisabled(item)) return
    this.focusItem(item)
    this.select(item)
  }

  private handleKeyDown = (ev: KeyboardEvent) => {
    if (this.selection === 'none') return
    const item = this.itemFromEvent(ev)
    if (!item) return

    const items = this.scope(item)
    const enabled = items.filter(entry => !this.isDisabled(entry))
    const index = items.indexOf(item)

    if (isArrowDownKey(ev) || isArrowUpKey(ev)) {
      ev.preventDefault()
      const step = isArrowDownKey(ev) ? 1 : -1
      // Wrap, skipping disabled rows
      for (let i = 1; i <= items.length; i++) {
        const next = items[(index + step * i + items.length * i) % items.length]
        if (!this.isDisabled(next)) {
          this.focusItem(next)
          break
        }
      }
    } else if (isHomeKey(ev) || isEndKey(ev)) {
      ev.preventDefault()
      this.focusItem(isHomeKey(ev) ? enabled[0] : enabled[enabled.length - 1])
    } else if (isSpaceKey(ev) || isEnterKey(ev)) {
      // Space would scroll the page
      ev.preventDefault()
      this.select(item)
    } else if (ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      this.handleTypeahead(ev.key, items, index)
    }
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const isListbox = this.selection !== 'none'

    return (
      <Host
        role={!isListbox ? 'list' : this.collapsible ? 'group' : 'listbox'}
        aria-label={this.accessibleName || undefined}
        aria-multiselectable={this.selection === 'multiple' && !this.collapsible ? 'true' : undefined}
        onClick={this.handleClick}
        onKeyDown={this.handleKeyDown}
        onDsChoiceGroupSync={() => this.syncItems()}
        onDsToggle={(ev: CustomEvent) => this.ruled.delete(ev.target as HTMLDsChoiceGroupElement)}
        class={{
          'has-dividers': this.dividers,
        }}
      >
        <div id="list" part="list">
          <slot onSlotchange={() => this.syncItems()}></slot>
        </div>
      </Host>
    )
  }
}
