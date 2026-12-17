import { Component, Element, Event, EventEmitter, h, Host, Listen, Method, Prop, State } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import {
  Logger,
  type LogInstance,
  stopEventBubbling,
  byTagName,
  directChildren,
  linkItemsToPanels,
  nextRovingIndex,
  OneOf,
  Type,
  raf,
  watchSubtree,
  scrollBehavior,
} from '@utils'
import {
  DsComponentInterface,
  DsConfigObserver,
  DsConfigState,
  DsLanguage,
  ListenToConfig,
  defaultConfig,
} from '@global'
import {
  TABS_COLORS,
  TabsColor,
  TabsChangeDetail,
  TABS_VERTICAL_COL_SIZES,
  TabsVerticalColSize,
} from '../tabs.interfaces'
import { i18nDsTabs } from './tabs.i18n'

/**
 * Tabs coordinates ds-tab and ds-tab-panel children into an accessible tabbed interface, supporting panels and navigation variants.
 *
 * @slot - ds-tab-panel children (panels variant).
 * @slot tab - ds-tab children; managed automatically by ds-tabs.
 * @part tablist - The tablist container.
 * @part indicator - The animated line under the selected tab.
 * @part scroll-button - The carousel scroll buttons, shown when the tabs overflow.
 */
@Component({
  tag: 'ds-tabs',
  styleUrl: 'tabs.host.scss',
  shadow: true,
})
export class Tabs implements DsComponentInterface, DsConfigObserver {
  log!: LogInstance

  @Logger('tabs')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  @State() language: DsLanguage = defaultConfig.language
  @State() private canScrollLeft = false
  @State() private canScrollRight = false

  private tablistEl?: HTMLElement
  private indicatorEl?: HTMLElement
  private resizeObserver?: ResizeObserver
  private stopWatching?: () => void

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * Accent color applied to the bottom border track and selected indicator.
   */
  @Prop()
  @OneOf(TABS_COLORS)
  readonly color?: TabsColor

  /**
   * If `true`, tab buttons expand to fill the available width equally.
   */
  @Prop()
  @Type('boolean')
  readonly fullwidth: boolean = false

  /**
   * If `true`, the component adapts for use on a dark (primary) background — all labels and the indicator become white.
   */
  @Prop()
  @Type('boolean')
  readonly inverted: boolean = false

  /**
   * Accessible label for the navigation landmark (navigation variant) or the tablist (panels variant).
   */
  @Prop()
  @Type('string')
  readonly label: string = ''

  /**
   * The `name` of the currently selected ds-tab (panels variant).
   */
  @Prop({ mutable: true, reflect: true })
  @Type('string')
  value?: string | null

  /**
   * If `true`, the tablist is displayed vertically on the left side.
   */
  @Prop()
  @Type('boolean')
  readonly vertical: boolean = false

  /**
   * The col size of the tablist in vertical mode.
   */
  @Prop()
  @OneOf(TABS_VERTICAL_COL_SIZES)
  readonly verticalColSize: TabsVerticalColSize = 'one-third'

  /**
   * Emitted when the selected tab changes (panels variant only).
   */
  @Event() dsChange!: EventEmitter<TabsChangeDetail>

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  connectedCallback() {
    // Reconnecting after a DOM move: componentDidLoad only runs once, but disconnectedCallback tore down the listeners.
    if (this.tablistEl) {
      this.initCarousel()
      this.observeCurrent()
      this.updateChildren()
    }
  }

  componentWillLoad() {
    // Before the first render, so scoped SSR can place the tabs into the named slot.
    this.getTabs().forEach(tab => tab.setAttribute('slot', 'tab'))
  }

  componentWillRender() {
    this.ensureValidValue()
  }

  componentDidLoad() {
    this.setup()
    this.initCarousel()
    this.observeCurrent()
    raf(() => this.moveIndicator(false))
  }

  componentDidUpdate() {
    this.updateChildren()
    this.checkOverflow()
    this.moveIndicator(true)
  }

  disconnectedCallback() {
    this.resizeObserver?.disconnect()
    this.stopWatching?.()
    this.tablistEl?.removeEventListener('scroll', this.checkOverflow)
  }

  /**
   * PUBLIC LISTENERS
   * ─────────────────────────────────────────────────────
   */

  @Listen('dsTabSelect')
  listenToDsTabSelect(ev: CustomEvent<{ name: string }>) {
    stopEventBubbling(ev)
    this.activateTab(ev.detail.name)
  }

  /**
   * PUBLIC METHODS
   * ─────────────────────────────────────────────────────
   */

  /**
   * @internal define config for the component
   */
  @Method()
  @ListenToConfig()
  async configChanged(state: DsConfigState): Promise<void> {
    this.language = state.language
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private getTabs(): HTMLDsTabElement[] {
    return directChildren<HTMLDsTabElement>(this.el, byTagName('DS-TAB'))
  }

  private getPanels(): HTMLDsTabPanelElement[] {
    return directChildren<HTMLDsTabPanelElement>(this.el, byTagName('DS-TAB-PANEL'))
  }

  private isNavigation(): boolean {
    return this.getPanels().length === 0
  }

  private setup() {
    const tabs = this.getTabs()
    const panels = this.getPanels()
    const isNav = this.isNavigation()

    tabs.forEach(tab => {
      // Place ds-tab into the named tablist slot
      tab.setAttribute('slot', 'tab')
      tab.navigation = isNav
    })

    if (!isNav) linkItemsToPanels(tabs, panels, 'ds-tab', () => tabIds++)

    this.ensureValidValue()
    this.updateChildren()
  }

  private ensureValidValue() {
    if (this.isNavigation()) return
    const tabs = this.getTabs()
    if (!tabs.length) return
    if (tabs.some(t => t.name === this.value)) return
    const hadValue = !!this.value
    this.value = tabs[0].name
    if (hadValue) this.dsChange.emit({ value: this.value })
  }

  private updateChildren() {
    const isNav = this.isNavigation()

    this.getTabs().forEach(tab => {
      tab.navigation = isNav
      tab.fullwidth = this.fullwidth
      tab.inverted = this.inverted
      tab.selected = isNav ? !!tab.querySelector('[aria-current]') : tab.name === this.value
      tab.vertical = this.vertical
    })

    this.getPanels().forEach(panel => {
      panel.selected = panel.for === this.value
    })
  }

  private activateTab(name: string) {
    if (name === this.value) return
    this.value = name
    this.dsChange.emit({ value: name })
    this.focusSelectedTab()
  }

  private focusSelectedTab() {
    const selected = this.getTabs().find(t => t.name === this.value)
    if (!selected) return
    selected.focus()
    selected.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: scrollBehavior() })
  }

  private observeCurrent() {
    this.stopWatching?.()
    this.stopWatching = watchSubtree(this.el, ['aria-current'], () => {
      if (this.isNavigation()) this.updateChildren()
    })
  }

  private initCarousel() {
    if (this.vertical || !this.tablistEl) return
    this.tablistEl.addEventListener('scroll', this.checkOverflow, { passive: true })
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(this.checkOverflow)
      this.resizeObserver.observe(this.tablistEl)
    }
    this.checkOverflow()
  }

  private checkOverflow = () => {
    const el = this.tablistEl
    if (!el) return
    this.canScrollLeft = el.scrollLeft > 0
    this.canScrollRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
  }

  private moveIndicator(animate: boolean) {
    const indicator = this.indicatorEl
    const tablist = this.tablistEl
    if (!indicator || !tablist || this.isNavigation()) return

    const selected = this.getTabs().find(t => t.name === this.value)
    if (!selected) {
      indicator.style[this.vertical ? 'height' : 'width'] = '0px'
      return
    }

    // offsetLeft/offsetTop of slotted elements is relative to the shadow host, not
    // #tablist. Use getBoundingClientRect() to get the position relative to #tablist's
    // visible area, then add scroll offset to convert to the scrollable coordinate space.
    const tablistRect = tablist.getBoundingClientRect()
    const selectedRect = selected.getBoundingClientRect()

    if (!animate) indicator.style.transition = 'none'

    if (this.vertical) {
      const top = selectedRect.top - tablistRect.top + tablist.scrollTop
      indicator.style.height = `${selectedRect.height}px`
      indicator.style.transform = `translateY(${top}px)`
    } else {
      const left = selectedRect.left - tablistRect.left + tablist.scrollLeft
      indicator.style.width = `${selectedRect.width}px`
      indicator.style.transform = `translateX(${left}px)`
    }

    if (!animate) {
      void indicator.offsetWidth // force reflow so transition:none takes effect
      indicator.style.transition = ''
    }
  }

  private scrollPrev = () => {
    const el = this.tablistEl
    if (el) el.scrollBy({ left: -(el.clientWidth / 2), behavior: scrollBehavior() })
  }

  private scrollNext = () => {
    const el = this.tablistEl
    if (el) el.scrollBy({ left: el.clientWidth / 2, behavior: scrollBehavior() })
  }

  /**
   * EVENT HANDLERS
   * ─────────────────────────────────────────────────────
   */

  private handleKeyDown = (ev: KeyboardEvent) => {
    if (this.isNavigation()) return
    const focusable = this.getTabs()
    const currentIndex = focusable.findIndex(t => t.name === this.value)
    const nextIndex = nextRovingIndex(ev, focusable.length, currentIndex, this.vertical)
    if (nextIndex === undefined) return
    ev.preventDefault()
    this.activateTab(focusable[nextIndex].name)
  }

  private handleSlotChange = () => {
    this.setup()
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const isNav = this.isNavigation()

    const tablistDiv = (
      <div
        id="tablist"
        part="tablist"
        role={isNav ? undefined : 'tablist'}
        aria-label={isNav ? undefined : this.label || undefined}
        aria-orientation={!isNav && this.vertical ? 'vertical' : undefined}
        onKeyDown={this.handleKeyDown}
        ref={el => {
          this.tablistEl = el as HTMLElement
        }}
      >
        <slot name="tab" onSlotchange={this.handleSlotChange} />
        <div
          class="indicator"
          part="indicator"
          aria-hidden="true"
          ref={el => {
            this.indicatorEl = el as HTMLElement
          }}
        />
      </div>
    )

    const i18n = i18nDsTabs[this.language]

    const tablistContainer = this.vertical ? (
      tablistDiv
    ) : (
      <div class="tablist-outer">
        <button
          class="scroll-btn scroll-btn--prev"
          part="scroll-button"
          aria-label={i18n.scrollLeft}
          aria-hidden="true"
          tabIndex={-1}
          onClick={this.scrollPrev}
        >
          <ds-icon name="caret-left" size="sm" />
        </button>
        <div class="tablist-track">{tablistDiv}</div>
        <button
          class="scroll-btn scroll-btn--next"
          part="scroll-button"
          aria-label={i18n.scrollRight}
          aria-hidden="true"
          tabIndex={-1}
          onClick={this.scrollNext}
        >
          <ds-icon name="caret-right" size="sm" />
        </button>
      </div>
    )

    return (
      <Host
        class={{
          'is-fullwidth': this.fullwidth,
          'is-inverted': this.inverted,
          'is-purple': this.color === 'purple',
          'is-green': this.color === 'green',
          'is-red': this.color === 'red',
          'is-yellow': this.color === 'yellow',
          'is-vertical': this.vertical,
          [`is-col-${this.verticalColSize}`]: this.vertical,
          'is-navigation': isNav,
          'has-overflow': this.canScrollLeft || this.canScrollRight,
          'can-scroll-left': this.canScrollLeft,
          'can-scroll-right': this.canScrollRight,
        }}
      >
        {isNav ? <nav aria-label={this.label || undefined}>{tablistContainer}</nav> : tablistContainer}
        <slot onSlotchange={this.handleSlotChange} />
      </Host>
    )
  }
}

let tabIds = 0
