import { Component, Element, Event, EventEmitter, h, Host, Method, Prop, State } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import { DsComponentInterface } from '@global'
import { byTagName, directChildren, Logger, type LogInstance, Type, isSpaceKey } from '@utils'
import { type MenuFocusTarget, type MenuItemSelectDetail } from '../menu.interfaces'

/**
 * Menu item renders a single action inside a ds-menu.
 *
 * With a `ds-menu` in the `submenu` slot the item opens a nested menu to the side instead of
 * emitting a selection.
 *
 * @slot - The item label.
 * @slot start - Content shown before the label, typically a `ds-icon`.
 * @slot end - Content shown after the label, for example a keyboard shortcut.
 * @slot submenu - A nested `ds-menu` that opens to the side.
 * @part item - The native `<button>` or `<a>` element.
 */
@Component({
  tag: 'ds-menu-item',
  styleUrl: 'menu-item.host.scss',
  shadow: true,
})
export class MenuItem implements DsComponentInterface {
  private itemEl: HTMLElement | undefined

  log!: LogInstance

  @Logger('menu-item')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  @State() submenuOpen = false

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * If `true`, the item is not actionable. It stays focusable so keyboard users can still read it.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly disabled: boolean = false

  /**
   * Renders the item as a link to this URL.
   */
  @Prop()
  @Type('string')
  readonly href?: string

  /**
   * Browsing context of the link, e.g. `_blank`. Only applies together with `href`.
   */
  @Prop()
  @Type('string')
  readonly target?: string

  /**
   * Value reported in the `dsMenuItemSelect` event payload.
   */
  @Prop()
  @Type('string')
  readonly value?: string

  /**
   * `true` while a `ds-menu` is slotted into the `submenu` slot.
   * @internal
   */
  @Prop({ mutable: true })
  @Type('boolean')
  hasSubmenu: boolean = false

  /**
   * Emitted when the user selects the item. Items that open a submenu do not emit it.
   */
  @Event() dsMenuItemSelect!: EventEmitter<MenuItemSelectDetail>

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  componentDidLoad(): void {
    this.wireSubmenu()
  }

  /**
   * PUBLIC METHODS
   * ─────────────────────────────────────────────────────
   */

  /** Moves focus to the item. */
  @Method()
  async setFocus(): Promise<void> {
    this.itemEl?.focus()
  }

  /**
   * Opens the submenu, if there is one and the item is not disabled.
   * @internal
   */
  @Method()
  async openSubmenu(focus: MenuFocusTarget = 'first'): Promise<void> {
    if (this.disabled) return
    await this.submenuEl?.present(focus)
  }

  /**
   * Closes the submenu, if there is one.
   * @internal
   */
  @Method()
  async closeSubmenu(): Promise<void> {
    await this.submenuEl?.dismiss()
  }

  /**
   * EVENT HANDLERS
   * ─────────────────────────────────────────────────────
   */

  private handleClick = (ev: MouseEvent): void => {
    if (this.disabled) {
      ev.preventDefault()
      ev.stopPropagation()
      return
    }

    if (this.hasSubmenu) {
      ev.preventDefault()
      void (this.submenuOpen ? this.closeSubmenu() : this.openSubmenu())
      return
    }

    this.dsMenuItemSelect.emit({ value: this.value })
  }

  private handleKeyDown = (ev: KeyboardEvent): void => {
    // A <button> turns Space into a click on its own, an <a> does not.
    if (isSpaceKey(ev) && this.href) {
      ev.preventDefault()
      this.itemEl?.click()
    }
  }

  private handleSubmenuSlotChange = (): void => {
    this.wireSubmenu()
  }

  private handleSubmenuPresent = (ev: CustomEvent): void => {
    if (ev.target === this.submenuEl) this.submenuOpen = true
  }

  private handleSubmenuDismiss = (ev: CustomEvent): void => {
    if (ev.target === this.submenuEl) this.submenuOpen = false
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private get submenuEl(): HTMLDsMenuElement | undefined {
    return directChildren<HTMLDsMenuElement>(
      this.el,
      child => byTagName('DS-MENU')(child) && child.getAttribute('slot') === 'submenu',
    )[0]
  }

  private wireSubmenu(): void {
    const submenu = this.submenuEl
    this.hasSubmenu = !!submenu
    if (!submenu || !this.itemEl) return
    submenu.submenu = true
    submenu.trigger = this.itemEl
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    // aria-haspopup and aria-expanded on the item are owned by the submenu's ds-popup.
    const Tag = this.href ? 'a' : 'button'

    return (
      <Host
        role="none"
        class={{ 'is-disabled': this.disabled, 'has-submenu': this.hasSubmenu }}
        onDsWillPresent={this.handleSubmenuPresent}
        onDsWillDismiss={this.handleSubmenuDismiss}
      >
        <Tag
          aria-disabled={this.disabled ? 'true' : undefined}
          class={{ 'is-submenu-open': this.submenuOpen }}
          href={this.href}
          onClick={this.handleClick}
          onKeyDown={this.handleKeyDown}
          part="item"
          ref={(el: HTMLElement | undefined) => (this.itemEl = el)}
          role="menuitem"
          tabindex="-1"
          target={this.target}
          type={this.href ? undefined : 'button'}
        >
          <span class="start">
            <slot name="start" />
          </span>
          <span class="label">
            <slot />
          </span>
          <span class="end">
            <slot name="end" />
            {this.hasSubmenu && <ds-icon name="caret-right" size="sm" aria-hidden="true" />}
            {/* only new-tab links get an icon: caret-right, which ds-list-item uses for links, marks a submenu here */}
            {this.href && this.target === '_blank' && !this.hasSubmenu && (
              <ds-icon name="link" size="sm" aria-hidden="true" />
            )}
          </span>
        </Tag>
        <slot name="submenu" onSlotchange={this.handleSubmenuSlotChange} />
      </Host>
    )
  }
}
