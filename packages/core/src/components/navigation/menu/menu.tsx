import { Component, Element, Event, EventEmitter, h, Host, Listen, Method, Prop, State, Watch } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import {
  DsComponentInterface,
  DsConfigObserver,
  DsConfigState,
  DsLanguage,
  ListenToConfig,
  defaultConfig,
} from '@global'
import {
  byTagName,
  directChildren,
  DsBreakpoints,
  ListenToBreakpoints,
  Logger,
  type LogInstance,
  OneOf,
  Type,
  dsBrowser,
  getSlottedText,
  isArrowDownKey,
  isArrowLeftKey,
  isArrowRightKey,
  isArrowUpKey,
  isEndKey,
  isEnterKey,
  isEscapeKey,
  isHomeKey,
  isSpaceKey,
  isTabKey,
  motionDurationMs,
  raf,
  wait,
} from '@utils'
import {
  MENU_FOCUS_TARGETS,
  MENU_PLACEMENTS,
  type MenuDismissDetail,
  type MenuFocusTarget,
  type MenuPlacement,
  type MenuPresentDetail,
} from './menu.interfaces'
import { i18nDsMenu } from './menu.i18n'

// ds-token-check: intentional — typeahead buffer lifetime, not a motion duration
const TYPEAHEAD_RESET_MS = 500

// ds-token-check: intentional — pointer intent delay, not a motion duration
const SUBMENU_HOVER_DELAY_MS = 150

// ds-token-check: intentional — gap passed to ds-popup's floating-ui offset, a number not a CSS value
const TRIGGER_GAP_PX = 4

const nextFrame = (): Promise<void> => new Promise(resolve => raf(() => resolve()))

// Native activation already turns Enter and Space into a click on these triggers, so handling
// the key as well would open and immediately close the menu again.
const SELF_ACTIVATING_TRIGGERS =
  'button,summary,input[type=button],input[type=submit],input[type=reset],input[type=image]'
// Links turn Enter into a click but not Space.
const LINK_TRIGGERS = 'a[href]'
// Space types a character here, so only Enter may open the menu.
const TEXT_ENTRY_TRIGGERS = 'input:not([type=button],[type=submit],[type=reset],[type=image]),textarea'

/**
 * Menu displays a list of actions in an overlay anchored to a trigger element.
 *
 * @slot - The menu items: `ds-menu-item` elements, optionally separated by `ds-divider`.
 * @part menu - The floating menu panel.
 */
@Component({
  tag: 'ds-menu',
  styleUrl: 'menu.host.scss',
  shadow: true,
})
export class Menu implements DsComponentInterface, DsConfigObserver {
  private currentTrigger: HTMLElement | undefined = undefined
  private hoverTimer: ReturnType<typeof setTimeout> | undefined = undefined
  private lastPointerX: number | undefined = undefined
  private lastPointerY: number | undefined = undefined
  private pendingFocus: MenuFocusTarget = 'first'
  private popupEl: HTMLDsPopupElement | undefined
  private drawerEl: HTMLDsDrawerElement | undefined
  private typeahead = ''
  private typeaheadTimer: ReturnType<typeof setTimeout> | undefined = undefined

  log!: LogInstance

  @Logger('menu')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  @State() isTouch = false

  @State() animated = true

  @State() language: DsLanguage = defaultConfig.language

  /** On touch viewports: a child item's submenu has replaced this menu's list. */
  @State() drilled = false

  /** On touch viewports: the list slides out before a child's submenu slides in. */
  @State() leaving = false

  /** On touch viewports: the list slides back in after its submenu closed. */
  @State() returning = false

  /** On touch viewports, for a submenu: the level slides out before its parent list returns. */
  @State() levelLeaving = false

  private drillTarget: HTMLDsMenuElement | undefined
  private backEl: HTMLButtonElement | undefined

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * If `true` the menu is open.
   */
  @Prop({ reflect: true, mutable: true })
  @Type('boolean')
  open: boolean = false

  @Watch('open')
  openChanged(newValue: boolean) {
    newValue ? this.runPresent() : this.runDismiss()
  }

  /**
   * The trigger element. Setting this wires up aria-haspopup and aria-expanded automatically.
   * Alternatively give the trigger a `data-menu` attribute matching this menu's `id`.
   */
  @Prop()
  readonly trigger: HTMLElement | undefined = undefined

  /**
   * Preferred placement of the menu relative to its trigger. Submenus always open to the side.
   */
  @Prop()
  @OneOf(MENU_PLACEMENTS)
  readonly placement: MenuPlacement = 'bottom-start'

  /**
   * Accessible label for the menu. Defaults to the trigger's `aria-label` or text, and for a
   * submenu to the text of its item.
   */
  @Prop()
  @Type('string')
  readonly label: string = ''

  /**
   * Set by ds-menu-item. When `true`, this menu is a submenu of the item it is slotted into.
   * @internal
   */
  @Prop({ mutable: true })
  @Type('boolean')
  readonly submenu: boolean = false

  /**
   * Set by the parent menu on touch viewports once its list has made room for this submenu.
   * @internal
   */
  @Prop({ mutable: true })
  @Type('boolean')
  revealed: boolean = false

  @Watch('revealed')
  async revealedChanged(revealed: boolean): Promise<void> {
    if (!revealed) return
    // Stencil renders in the next frame; the items must be visible before they take focus.
    await nextFrame()
    this.dsDidPresent.emit({ trigger: this.resolvedTrigger })
  }

  /**
   * EVENTS
   * ─────────────────────────────────────────────────────
   * Dispatched by the inner ds-popup and re-targeted to this element's own DOM node as it
   * bubbles out of the popup's shadow tree, so these declarations carry no `.emit()` of their
   * own — they exist to type the framework wrappers (React, Angular) and HTMLDsMenuElement's
   * event map.
   */

  @Event() dsWillPresent!: EventEmitter<MenuPresentDetail>

  @Event() dsDidPresent!: EventEmitter<MenuPresentDetail>

  @Event() dsWillDismiss!: EventEmitter<MenuDismissDetail>

  @Event() dsDidDismiss!: EventEmitter<MenuDismissDetail>

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  componentDidLoad(): void {
    this.markSeparators()
    this.wireTrigger()
    if (this.open) this.runPresent()
  }

  componentDidUpdate(): void {
    this.wireTrigger()
  }

  disconnectedCallback(): void {
    clearTimeout(this.hoverTimer)
    clearTimeout(this.typeaheadTimer)
  }

  /**
   * PUBLIC LISTENERS
   * ─────────────────────────────────────────────────────
   */

  @ListenToBreakpoints()
  listenToBreakpoint(breakpoints: DsBreakpoints): void {
    const wasTouch = this.isTouch
    this.isTouch = breakpoints.touch
    if (wasTouch !== this.isTouch) this.open = false
  }

  @Listen('click', { target: 'document' })
  listenToDocumentClick(ev: MouseEvent): void {
    if (this.submenu) return
    const trigger = this.matchTrigger(ev)
    if (!trigger) return
    // A link trigger must open the menu, not navigate.
    if (trigger.matches(LINK_TRIGGERS)) ev.preventDefault()
    this.currentTrigger = trigger
    this.open ? this.dismiss() : this.present()
  }

  @Listen('keydown', { target: 'document' })
  listenToDocumentKeyDown(ev: KeyboardEvent): void {
    if (this.submenu) return
    const trigger = this.matchTrigger(ev)
    if (!trigger) return

    if (isArrowDownKey(ev) || isArrowUpKey(ev)) {
      ev.preventDefault()
      this.currentTrigger = trigger
      this.present(isArrowUpKey(ev) ? 'last' : 'first')
      return
    }

    const activates = isEnterKey(ev) || (isSpaceKey(ev) && !trigger.matches(TEXT_ENTRY_TRIGGERS))
    // Enter on a link already fires a click, handled by listenToDocumentClick.
    const handledByClick =
      trigger.matches(SELF_ACTIVATING_TRIGGERS) || (isEnterKey(ev) && trigger.matches(LINK_TRIGGERS))
    if (activates && !handledByClick) {
      ev.preventDefault()
      this.currentTrigger = trigger
      this.present()
    }
  }

  @Listen('keydown')
  listenToKeyDown(ev: KeyboardEvent): void {
    if (!this.open || !this.owns(ev.target)) return

    if (isEscapeKey(ev)) {
      // preventDefault also stops a surrounding native <dialog> (ds-modal, ds-drawer) from closing.
      ev.preventDefault()
      ev.stopPropagation()
      // In the touch drawer Escape closes the drawer, not just the current level.
      void (this.isTouch ? this.rootMenu.dismiss() : this.dismiss())
      return
    }

    if (isTabKey(ev)) {
      // In a drawer level Tab moves between the back button and the list.
      if (this.isLevel && !this.drilled && this.backEl) {
        ev.preventDefault()
        const onBack = this.el.shadowRoot?.activeElement === this.backEl
        void (onBack ? this.focusableItems[0]?.setFocus() : this.backEl.focus())
        return
      }
      // Focus leaves the menu entirely; the whole chain closes and Tab moves on as usual.
      this.rootMenu.dismiss()
      return
    }

    if (isArrowDownKey(ev) || isArrowUpKey(ev)) {
      ev.preventDefault()
      this.moveFocus(isArrowDownKey(ev) ? 1 : -1)
      return
    }

    if (isHomeKey(ev) || isEndKey(ev)) {
      ev.preventDefault()
      const items = this.focusableItems
      void (isHomeKey(ev) ? items[0] : items[items.length - 1])?.setFocus()
      return
    }

    if (isArrowRightKey(ev)) {
      const item = this.activeItem
      if (!item?.hasSubmenu) return
      ev.preventDefault()
      void item.openSubmenu('first')
      return
    }

    if (isArrowLeftKey(ev) && this.submenu) {
      // The popup returns focus to the parent item it is anchored to.
      ev.preventDefault()
      this.dismiss()
      return
    }

    if (ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      this.handleTypeahead(ev.key)
    }
  }

  @Listen('mouseover')
  listenToMouseOver(ev: MouseEvent): void {
    // A tap fires mouseover too; on touch a submenu opens on tap only.
    if (!this.open || this.isTouch) return
    const item = (ev.target as globalThis.Element | null)?.closest<HTMLDsMenuItemElement>('ds-menu-item')
    if (!item || item.parentElement !== this.el) return

    clearTimeout(this.hoverTimer)
    this.items.forEach(other => other !== item && void other.closeSubmenu())
    if (!item.hasSubmenu) return
    this.hoverTimer = setTimeout(() => void item.openSubmenu('none'), SUBMENU_HOVER_DELAY_MS)
  }

  // Focus is the only highlight, so the item under a moving mouse takes focus and arrow keys
  // continue from there. Events with unchanged coordinates are dropped: browsers fire them when
  // keyboard navigation scrolls a new item under a resting cursor, and they must not steal focus.
  @Listen('pointermove')
  listenToPointerMove(ev: PointerEvent): void {
    if (!this.open || ev.pointerType !== 'mouse') return
    const moved = ev.clientX !== this.lastPointerX || ev.clientY !== this.lastPointerY
    this.lastPointerX = ev.clientX
    this.lastPointerY = ev.clientY
    if (!moved) return

    const item = (ev.target as globalThis.Element | null)?.closest<HTMLDsMenuItemElement>('ds-menu-item')
    if (!item || item.parentElement !== this.el || item.disabled || item.matches(':focus-within')) return
    void item.setFocus()
  }

  @Listen('dsMenuItemSelect')
  listenToMenuItemSelect(): void {
    // Only the outermost menu closes, which takes the whole chain of submenus with it.
    if (this.submenu) return
    this.dismiss()
  }

  @Listen('dsWillPresent')
  listenToWillPresent(ev: CustomEvent): void {
    if (this.isChildSubmenu(ev.target)) {
      if (!this.isTouch) return
      this.drillTarget = ev.target as HTMLDsMenuElement
      this.animated ? (this.leaving = true) : this.drill()
      return
    }
    if (ev.target !== this.el) return
    this.open = true
  }

  @Listen('dsDidPresent')
  listenToDidPresent(ev: CustomEvent): void {
    if (ev.target !== this.el) return
    const items = this.focusableItems
    if (this.pendingFocus === 'first') void items[0]?.setFocus()
    if (this.pendingFocus === 'last') void items[items.length - 1]?.setFocus()
    this.pendingFocus = 'first'
  }

  @Listen('dsWillDismiss')
  listenToWillDismiss(ev: CustomEvent): void {
    if (this.isChildSubmenu(ev.target)) {
      const submenu = ev.target as HTMLDsMenuElement
      // Only a step back slides the list in; when the whole menu closes nothing moves.
      if (this.drilled) this.returning = this.animated && this.open
      this.leaving = false
      this.drilled = false
      this.drillTarget = undefined
      submenu.revealed = false
      const item = submenu.parentElement as HTMLDsMenuItemElement | null
      if (item) item.drilled = false
      return
    }
    if (ev.target !== this.el) return
    this.open = false
  }

  /**
   * @internal
   */
  @Method()
  @ListenToConfig()
  async configChanged(state: DsConfigState): Promise<void> {
    this.animated = state.animated
    this.language = state.language
  }

  /**
   * PUBLIC METHODS
   * ─────────────────────────────────────────────────────
   */

  /** Opens the menu and moves focus to the given item, or to the first item by default. */
  @Method()
  async present(focus: MenuFocusTarget = 'first'): Promise<void> {
    this.pendingFocus = MENU_FOCUS_TARGETS.includes(focus) ? focus : 'first'
    this.open = true
  }

  /** Closes the menu and every submenu below it. */
  @Method()
  async dismiss(): Promise<void> {
    this.open = false
  }

  /** Toggles the menu open or closed. */
  @Method()
  async toggle(): Promise<void> {
    this.open ? this.dismiss() : this.present()
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private get items(): HTMLDsMenuItemElement[] {
    const items = directChildren<HTMLDsMenuItemElement>(this.el, byTagName('DS-MENU-ITEM'))
    return items.filter(item => !item.hidden)
  }

  // Disabled items are skipped by the arrow keys, Home/End, typeahead and the first focus.
  private get focusableItems(): HTMLDsMenuItemElement[] {
    return this.items.filter(item => !item.disabled)
  }

  private get activeItem(): HTMLDsMenuItemElement | undefined {
    return this.items.find(item => item.matches(':focus-within'))
  }

  private get rootMenu(): HTMLDsMenuElement {
    const root = this.el.parentElement?.closest<HTMLDsMenuElement>('ds-menu')
    return root ?? (this.el as unknown as HTMLDsMenuElement)
  }

  private get resolvedTrigger(): HTMLElement | undefined {
    if (this.trigger) return this.trigger
    if (this.currentTrigger) return this.currentTrigger
    if (!this.el.id || !dsBrowser.hasDocument) return undefined
    const triggers = Array.from(document.querySelectorAll<HTMLElement>('[data-menu]'))
    return triggers.find(el => el.getAttribute('data-menu') === this.el.id)
  }

  // The panel sits in ds-popup's shadow root, where aria-labelledby cannot reach the trigger.
  private get accessibleName(): string {
    if (this.label) return this.label
    const trigger = this.submenu ? this.el.parentElement : this.resolvedTrigger
    if (!trigger) return ''
    // ds-button moves aria-label from the host to its inner control.
    const ariaLabel =
      trigger.getAttribute('aria-label') ??
      trigger.shadowRoot?.querySelector('button[aria-label], a[aria-label]')?.getAttribute('aria-label')
    return ariaLabel?.trim() || getSlottedText(trigger, this.el).trim()
  }

  /** A keydown or click on an item of a nested submenu belongs to that submenu, not to this menu. */
  private owns(target: EventTarget | null): boolean {
    const el = target as globalThis.Element | null
    return el?.closest('ds-menu') === this.el
  }

  private matchTrigger(ev: Event): HTMLElement | undefined {
    const path = ev.composedPath()
    if (this.trigger && path.includes(this.trigger)) return this.trigger
    if (!this.el.id) return undefined
    return path.find(
      (target): target is HTMLElement =>
        target instanceof HTMLElement && target.getAttribute('data-menu') === this.el.id,
    )
  }

  private wireTrigger(): void {
    if (this.popupEl) this.popupEl.trigger = this.resolvedTrigger
    if (this.isTouch) this.setTriggerExpanded(this.open)
  }

  // ds-popup keeps the trigger's aria in sync; ds-drawer and a submenu level have no trigger
  // wiring of their own, so the menu does it.
  private setTriggerExpanded(expanded: boolean): void {
    const trigger = this.resolvedTrigger
    if (!trigger) return
    trigger.setAttribute('aria-haspopup', this.submenu ? 'menu' : 'dialog')
    trigger.setAttribute('aria-expanded', String(expanded))
  }

  private get parentItem(): HTMLDsMenuItemElement | undefined {
    return this.submenu ? ((this.el.parentElement as HTMLDsMenuItemElement | null) ?? undefined) : undefined
  }

  private isChildSubmenu(target: EventTarget | null): boolean {
    const el = target as globalThis.Element | null
    return !!el && el !== this.el && el.tagName === 'DS-MENU' && el.parentElement?.parentElement === this.el
  }

  // On touch a submenu is a level inside the root drawer: it replaces its parent's list.
  // The parent menu reveals the level once its own list has slid out (see drill), and
  // dsDidPresent follows from revealedChanged.
  private presentLevel(): void {
    this.setTriggerExpanded(true)
    this.dsWillPresent.emit({ trigger: this.resolvedTrigger })
  }

  private async dismissLevel(): Promise<void> {
    const item = this.parentItem
    const hadFocus = this.el.matches(':focus-within')
    // A step back slides the level out first; when the whole drawer closes nothing waits.
    if (this.animated && this.revealed && this.rootMenu.open) {
      this.levelLeaving = true
      await wait(motionDurationMs(this.el, 'base'))
      this.levelLeaving = false
    }
    this.setTriggerExpanded(false)
    this.dsWillDismiss.emit({ trigger: this.resolvedTrigger })
    await nextFrame()
    if (hadFocus) await item?.setFocus()
    this.dsDidDismiss.emit({ trigger: this.resolvedTrigger })
  }

  // The list has made room: the child's submenu takes its place.
  private drill(): void {
    const submenu = this.drillTarget
    if (!submenu) return
    this.leaving = false
    this.drilled = true
    const item = submenu.parentElement as HTMLDsMenuItemElement | null
    if (item) item.drilled = true
    submenu.revealed = true
  }

  private handleBackClick = (): void => {
    void this.dismiss()
  }

  private handleListAnimationEnd = (ev: AnimationEvent): void => {
    if (ev.target !== ev.currentTarget) return
    if (this.leaving) this.drill()
    this.returning = false
  }

  // ds-drawer events carry no detail: re-emit them as the menu's own, with the trigger.
  private relayDrawerEvent(ev: CustomEvent, emitter: EventEmitter<MenuPresentDetail>, expanded?: boolean): void {
    // A submenu level's own events bubble through the drawer too; they are not the drawer's.
    if (ev.target !== this.drawerEl) return
    ev.stopPropagation()
    if (expanded !== undefined) this.setTriggerExpanded(expanded)
    emitter.emit({ trigger: this.resolvedTrigger })
  }

  /** A slotted ds-divider separates groups of items and is announced as such. */
  private markSeparators(): void {
    directChildren(this.el, byTagName('DS-DIVIDER')).forEach(divider => {
      if (!divider.hasAttribute('role')) divider.setAttribute('role', 'separator')
    })
  }

  private get isLevel(): boolean {
    return this.submenu && this.isTouch
  }

  private runPresent(): void {
    if (this.isLevel) {
      void this.presentLevel()
      return
    }
    void (this.isTouch ? this.drawerEl : this.popupEl)?.present()
  }

  private runDismiss(): void {
    clearTimeout(this.hoverTimer)
    this.returning = false
    this.leaving = false
    this.items.forEach(item => void item.closeSubmenu())
    if (this.isLevel) {
      void this.dismissLevel()
      return
    }
    void (this.isTouch ? this.drawerEl : this.popupEl)?.dismiss()
  }

  private moveFocus(delta: number): void {
    // In a drawer level the back button sits above the first item, in the same arrow-key cycle.
    const back = this.isLevel && !this.drilled ? this.backEl : undefined
    const stops: { focus: () => void; active: boolean }[] = [
      ...(back ? [{ focus: () => back.focus(), active: this.el.shadowRoot?.activeElement === back }] : []),
      ...this.focusableItems.map(item => ({
        focus: () => void item.setFocus(),
        active: item.matches(':focus-within'),
      })),
    ]
    if (!stops.length) return
    const current = stops.findIndex(stop => stop.active)
    const next = current === -1 ? (delta > 0 ? 0 : stops.length - 1) : (current + delta + stops.length) % stops.length
    stops[next].focus()
  }

  private handleTypeahead(key: string): void {
    this.typeahead += key.toLowerCase()
    clearTimeout(this.typeaheadTimer)
    this.typeaheadTimer = setTimeout(() => (this.typeahead = ''), TYPEAHEAD_RESET_MS)

    const items = this.focusableItems
    const current = items.findIndex(item => item.matches(':focus-within'))
    // A single character jumps to the next match, so repeating it cycles through the matches.
    const from = this.typeahead.length === 1 ? current + 1 : Math.max(current, 0)
    const ordered = [...items.slice(from), ...items.slice(0, from)]
    const match = ordered.find(item => (item.textContent ?? '').trim().toLowerCase().startsWith(this.typeahead))
    void match?.setFocus()
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  private renderTouchList(name: string) {
    // While drilled, the list only holds the open submenu, which is a menu of its own.
    return (
      <div class="clip">
        <div
          class={{
            'list': true,
            'is-drilled': this.drilled,
            'is-leaving': this.leaving,
            'is-returning': this.returning,
          }}
          role={this.drilled ? undefined : 'menu'}
          aria-label={this.drilled ? undefined : name || undefined}
          onAnimationEnd={this.handleListAnimationEnd}
        >
          <slot />
        </div>
      </div>
    )
  }

  render() {
    const name = this.accessibleName

    if (this.isLevel) {
      return (
        <Host>
          <div
            class={{ 'level': true, 'is-animated': this.animated, 'is-leaving': this.levelLeaving }}
            hidden={!this.revealed}
          >
            {!this.drilled && (
              <button
                type="button"
                class="back"
                aria-label={`${i18nDsMenu[this.language].back}: ${name}`}
                onClick={this.handleBackClick}
                ref={el => (this.backEl = el)}
              >
                <ds-icon name="caret-left" aria-hidden="true" />
                <span>{name}</span>
              </button>
            )}
            {this.renderTouchList(name)}
          </div>
        </Host>
      )
    }

    return (
      <Host>
        {this.isTouch ? (
          <ds-drawer
            ref={el => (this.drawerEl = el as HTMLDsDrawerElement)}
            closable={false}
            backdropDismiss
            label={name}
            onDsWillPresent={ev => this.relayDrawerEvent(ev, this.dsWillPresent, true)}
            onDsDidPresent={ev => this.relayDrawerEvent(ev, this.dsDidPresent)}
            onDsWillDismiss={ev => this.relayDrawerEvent(ev, this.dsWillDismiss, false)}
            onDsDidDismiss={ev => this.relayDrawerEvent(ev, this.dsDidDismiss)}
          >
            {this.renderTouchList(name)}
          </ds-drawer>
        ) : (
          <ds-popup
            ref={el => (this.popupEl = el as HTMLDsPopupElement)}
            backdropDismiss={!this.submenu}
            exportparts="panel: menu"
            label={name}
            offset={this.submenu ? 0 : TRIGGER_GAP_PX}
            panelRole="menu"
            placement={this.submenu ? 'right-start' : this.placement}
          >
            <div class="list">
              <slot />
            </div>
          </ds-popup>
        )}
      </Host>
    )
  }
}
