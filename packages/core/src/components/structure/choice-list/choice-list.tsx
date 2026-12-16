import { Component, Element, Event, EventEmitter, h, Host, Prop, Watch } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import { DsComponentInterface } from '@global'
import {
  areArraysEqual,
  hasValue,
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
  CHOICE_LIST_SIZES,
  type ChoiceListChangeDetail,
  type ChoiceListIndicator,
  type ChoiceListSelection,
  type ChoiceListSize,
} from './choice-list.interfaces'

/**
 * Choice list shows rows the user picks from. With `selection="none"` it is a plain list of link or button rows;
 * with `single` or `multiple` it is a listbox of options with one tab stop and arrow-key navigation.
 *
 * @slot - The `ds-choice-item` rows.
 * @part list - The element that wraps the rows.
 *
 * @variant is-inverted - Inverted color scheme for use on dark backgrounds such as the primary surface.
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
   * If `true`, the list uses an inverted color scheme for use on dark backgrounds such as the primary surface.
   */
  @Prop()
  @Type('boolean')
  readonly inverted: boolean = false

  /**
   * How rows are selected. `none` renders link or button rows, `single` and `multiple` render a listbox.
   */
  @Prop({ reflect: true })
  @OneOf(CHOICE_LIST_SELECTIONS)
  readonly selection: ChoiceListSelection = 'none'

  /**
   * The size of the rows. If not set, the default (base) size is used.
   */
  @Prop()
  @OneOf(CHOICE_LIST_SIZES)
  readonly size?: ChoiceListSize

  /**
   * The value of the selected row. A string for `single`; for `multiple` an array, or a comma-separated string.
   * The list updates it when the user selects a row.
   */
  @Prop({ mutable: true })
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

  componentDidLoad() {
    if (this.selection !== 'none' && !this.accessibleName) {
      console.warn('[ds-choice-list] `accessibleName` is required when `selection` is "single" or "multiple".')
    }
    if (this.selection !== 'none' && this.indicator === 'none') {
      console.warn('[ds-choice-list] `indicator="none"` is only valid with `selection="none"`. Using the default.')
    }
  }

  /**
   * WATCHERS
   * ─────────────────────────────────────────────────────
   */

  @Watch('selection')
  selectionChanged() {
    this.syncItems()
  }

  @Watch('value')
  valueChanged() {
    this.syncItems()
  }

  @Watch('indicator')
  indicatorChanged() {
    this.syncItems()
  }

  @Watch('inverted')
  invertedChanged() {
    this.syncItems()
  }

  @Watch('size')
  sizeChanged() {
    this.syncItems()
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private get items(): HTMLDsChoiceItemElement[] {
    return Array.from(this.el.querySelectorAll(':scope > ds-choice-item'))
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

    if (!this.activeItem || !items.includes(this.activeItem)) this.activeItem = undefined
    const firstSelected = items.find(item => selected.includes(item.value))
    const roving = this.selection === 'none' ? undefined : (this.activeItem ?? firstSelected ?? items[0])

    items.forEach(item => {
      item.groupSelection = this.selection
      item.groupIndicator = indicator
      item.selected = selected.includes(item.value)
      item.focusable = item === roving
      item.inverted = this.inverted
      item.size = this.size
    })
  }

  private select(item: HTMLDsChoiceItemElement) {
    if (this.selection === 'none' || item.disabled) return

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
    if (!item) return
    this.focusItem(item)
    this.select(item)
  }

  private handleKeyDown = (ev: KeyboardEvent) => {
    if (this.selection === 'none') return
    const item = this.itemFromEvent(ev)
    if (!item) return

    const items = this.items
    const index = items.indexOf(item)

    if (isArrowDownKey(ev) || isArrowUpKey(ev)) {
      ev.preventDefault()
      this.focusItem(items[index + (isArrowDownKey(ev) ? 1 : -1)])
    } else if (isHomeKey(ev) || isEndKey(ev)) {
      ev.preventDefault()
      this.focusItem(isHomeKey(ev) ? items[0] : items[items.length - 1])
    } else if (isSpaceKey(ev) || isEnterKey(ev)) {
      // Space would scroll the page
      ev.preventDefault()
      this.select(item)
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
        role={isListbox ? 'listbox' : 'list'}
        aria-label={this.accessibleName || undefined}
        aria-multiselectable={this.selection === 'multiple' ? 'true' : undefined}
        onClick={this.handleClick}
        onKeyDown={this.handleKeyDown}
        class={{
          'is-inverted': this.inverted,
          'has-dividers': this.dividers,
          [`is-${this.size}`]: hasValue(this.size),
        }}
      >
        <div id="list" part="list">
          <slot onSlotchange={() => this.syncItems()}></slot>
        </div>
      </Host>
    )
  }
}
