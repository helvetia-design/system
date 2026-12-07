import { Component, Element, Event, EventEmitter, h, Host, Method, Prop, State } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import {
  inheritAttributes,
  normalizeDeprecatedTShirtSize,
  Logger,
  type LogInstance,
  getSlottedText,
  hasValue,
  OneOf,
  Type,
} from '@utils'
import {
  TAG_COLORS,
  TAG_SIZES,
  TAG_PLACEMENTS,
  type TagColor,
  type TagSize,
  type TagPlacement,
  type TagCloseClickDetail,
} from './tag.interfaces'
import {
  DsComponentInterface,
  DsConfigObserver,
  DsConfigState,
  DsLanguage,
  ListenToConfig,
  defaultConfig,
} from '@global'
import { i18nDsClose } from '../../actions/close/close.i18n'
import { i18nTag } from './tag.i18n'

/**
 * Tag renders a compact label element for categorizing, filtering, or marking content with optional close button.
 *
 * @slot - The tag label text.
 * @part label - The tag content element.
 */
@Component({
  tag: 'ds-tag',
  styleUrl: 'tag.host.scss',
  shadow: true,
})
export class Tag implements DsComponentInterface, DsConfigObserver {
  log!: LogInstance

  @Logger('tag')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  @State() language: DsLanguage = defaultConfig.language
  @State() tagText = ''

  private inheritedAttributesClose: { [k: string]: any } = {}
  private textObserver?: MutationObserver

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * If `true` the tag shows a close button.
   */
  @Prop()
  @Type('boolean')
  readonly closable: boolean = false

  /**
   * The theme type of the tag.
   */
  @Prop()
  @OneOf(TAG_COLORS)
  readonly color?: TagColor

  /**
   * If `true`, the element is not mutable, focusable, or even submitted with the form. The user can neither edit nor focus on the control, nor its form control descendants.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly disabled: boolean = false

  /**
   * Choosing left or center the tag is aligned to that side in the ds-card.
   */
  @Prop({ reflect: true })
  @OneOf(TAG_PLACEMENTS)
  readonly position?: TagPlacement

  /**
   * The size of the tag element
   */
  @Prop()
  @OneOf(TAG_SIZES)
  readonly size?: TagSize

  /**
   * Emitted when the close button of the tag is clicked.
   */
  @Event() dsCloseClick!: EventEmitter<TagCloseClickDetail>

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  connectedCallback(): void {
    this.readTagText()
    if (typeof MutationObserver === 'undefined') return
    this.textObserver = new MutationObserver(() => this.readTagText())
    this.textObserver.observe(this.el, { characterData: true, childList: true, subtree: true })
  }

  disconnectedCallback(): void {
    this.textObserver?.disconnect()
  }

  componentWillLoad() {
    this.inheritedAttributesClose = inheritAttributes(this.el, ['tabindex'])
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

  private get closeLabel(): string {
    if (!this.tagText) return i18nDsClose[this.language].close
    return i18nTag[this.language].remove.replace('{text}', this.tagText)
  }

  private readTagText(): void {
    this.tagText = getSlottedText(this.el).trim()
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const size = normalizeDeprecatedTShirtSize(this.size) || ''

    return (
      <Host
        class={{
          [`is-${this.color}`]: hasValue(this.color),
          [`is-${size}`]: hasValue(this.size),
          'is-closable': this.closable,
          'is-disabled': this.disabled,
        }}
      >
        <span part="label">
          <slot />
        </span>
        {this.closable && !this.disabled ? (
          <ds-close
            {...this.inheritedAttributesClose}
            closeLabel={this.closeLabel}
            onClick={(ev: MouseEvent) => this.dsCloseClick.emit(ev)}
          ></ds-close>
        ) : (
          ''
        )}
      </Host>
    )
  }
}
