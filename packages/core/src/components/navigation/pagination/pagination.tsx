import {
  Component,
  Element,
  Event,
  EventEmitter,
  FunctionalComponent,
  Host,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core'
import {
  DsBreakpointObserver,
  DsBreakpoints,
  ListenToBreakpoints,
  dsBreakpoints,
  Logger,
  type LogInstance,
  hasValue,
  OneOf,
  Type,
} from '@utils'
import { DsComponentInterface, DsConfigState, DsLanguage, ListenToConfig, defaultConfig } from '@global'
import { i18nControlLabel } from './pagination.i18n'
import { generatePaginationControl, PaginationControl } from './pagination.util'
import {
  PaginationAlignment,
  PaginationSize,
  PaginationVariant,
  PaginationChangeDetail,
  PAGINATION_ALIGNMENTS,
  PAGINATION_SIZES,
  PAGINATION_VARIANTS,
} from './pagination.interfaces'
import { HTMLStencilElement } from '@stencil/core/internal'

/**
 * Pagination provides navigation controls for moving between pages of content with customizable size, alignment, and layout.
 *
 * @part navigation - The nav landmark wrapping all pagination controls.
 * @part previous - The button that navigates to the previous page.
 * @part next - The button that navigates to the next page.
 * @part list - The list containing the page and ellipsis items.
 * @part page - Each page number button.
 * @part ellipsis - The ellipsis item shown when pages are collapsed.
 */
@Component({
  tag: 'ds-pagination',
  styleUrl: 'pagination.host.scss',
  shadow: true,
})
export class Pagination implements DsComponentInterface, DsBreakpointObserver {
  log!: LogInstance

  @Logger('pagination')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  @State() isMobile = dsBreakpoints.isMobile
  @State() language: DsLanguage = defaultConfig.language

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * Align the buttons to start, center or end
   */
  @Prop()
  @OneOf(PAGINATION_ALIGNMENTS)
  readonly align?: PaginationAlignment

  /**
   * Disables component
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly disabled: boolean = false

  /**
   * The label for the navigation landmark
   */
  @Prop()
  @Type('string')
  readonly label: string = ''

  /**
   * Specify the max visible pages before and after the selected page
   */
  @Prop()
  @Type('number')
  readonly pageRange: number = 2

  /**
   * Size of the buttons
   */
  @Prop()
  @OneOf(PAGINATION_SIZES)
  readonly size?: PaginationSize

  /**
   * If `true`, the pagination will be sticky to the top.
   */
  @Prop()
  @Type('boolean')
  readonly sticky: boolean = false

  @Watch('sticky')
  stickyChanged(newValue: boolean) {
    if (newValue) {
      this.applyStickyTop()
    } else {
      this.el.style.top = ''
    }
  }

  /**
   * The label for the next page button
   */
  @Prop()
  @Type('string')
  readonly textNext: string = ''

  /**
   * The label for the previous page button
   */
  @Prop()
  @Type('string')
  readonly textPrevious: string = ''

  /**
   * If sticky, the top position will be determined by this value
   */
  @Prop()
  @Type('number')
  readonly top: number = 0

  @Watch('top')
  topChanged() {
    this.applyStickyTop()
  }

  /**
   * The total amount of pages
   */
  @Prop()
  @Type('number')
  readonly totalPages: number = 1

  /**
   * Current selected page
   */
  @Prop({ reflect: true, mutable: true })
  @Type('number')
  value: number = 1

  /**
   * Defines the layout of the pagination
   */
  @Prop()
  @OneOf(PAGINATION_VARIANTS)
  readonly variant?: PaginationVariant

  /**
   * Triggers when a page change happens
   */
  @Event({ eventName: 'dsChange' }) dsChangeEventEmitter!: EventEmitter<PaginationChangeDetail>

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  componentWillLoad() {
    this.applyStickyTop()
  }

  componentWillRender() {
    this.clampValue()
  }

  /**
   * PUBLIC LISTENERS
   * ─────────────────────────────────────────────────────
   */

  @ListenToBreakpoints()
  listenToBreakpoint(breakpoints: DsBreakpoints): void {
    this.isMobile = breakpoints.mobile
  }

  /**
   * PUBLIC METHODS
   * ─────────────────────────────────────────────────────
   */

  /**
   * Go to the next page
   */
  @Method()
  async next() {
    if (this.value < this.totalPages) {
      this.value = this.value + 1
      this.dsChangeEventEmitter.emit(this.value)
    }
  }

  /**
   * Go to the previous page
   */
  @Method()
  async previous() {
    if (this.value > 1) {
      this.value = this.value - 1
      this.dsChangeEventEmitter.emit(this.value)
    }
  }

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

  private applyStickyTop() {
    if (this.sticky) {
      this.el.style.top = `${this.top}px`
    }
  }

  private clampValue() {
    if (!Number.isFinite(this.totalPages) || this.totalPages < 1 || !Number.isFinite(this.value)) return
    const clamped = Math.min(Math.max(this.value, 1), this.totalPages)
    if (clamped === this.value) return
    this.value = clamped
    this.dsChangeEventEmitter.emit(clamped)
  }

  private selectPage(pageNumber: number) {
    if (this.disabled || pageNumber === this.value) return
    this.value = pageNumber
    this.dsChangeEventEmitter.emit(this.value)
  }

  private getItems(pageRange = 2) {
    const controls = generatePaginationControl(this.value, this.totalPages, pageRange)
    return controls.map((control: PaginationControl) => {
      if (control.type === 'page') {
        return this.renderPageElement(Number(control.label), control.active)
      } else {
        return this.renderEllipsisElement()
      }
    })
  }

  private renderEllipsisElement() {
    return (
      <li aria-hidden="true">
        <div id="ellipsis" part="ellipsis">
          <span>&hellip;</span>
        </div>
      </li>
    )
  }

  private renderPageElement(pageNumber: number, isActive: boolean) {
    const pageLabel = i18nControlLabel[this.language].page.replace('{n}', String(pageNumber))

    if (hasValue(this.variant)) {
      return (
        <li>
          <button
            part="page"
            class={{
              'dot': true,
              'is-active': isActive,
              'is-inactive': !isActive,
            }}
            aria-current={isActive ? 'page' : undefined}
            aria-label={pageLabel}
            title={pageLabel}
            disabled={this.disabled}
            onClick={() => this.selectPage(pageNumber)}
          />
        </li>
      )
    }
    return (
      <li>
        <button
          part="page"
          class={{
            'ds-button': true,
            'is-square': true,
            'is-primary': isActive,
            'is-ghost': !isActive,
            'is-disabled': this.disabled,
            'is-sm': this.isMobile || hasValue(this.size),
          }}
          aria-current={isActive ? 'page' : undefined}
          aria-label={pageLabel}
          disabled={this.disabled}
          onClick={() => this.selectPage(pageNumber)}
        >
          {pageNumber}
        </button>
      </li>
    )
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const items = this.isMobile ? this.getItems(1) : this.getItems(this.pageRange)

    const isVariantDots = hasValue(this.variant)
    const buttonSize = isVariantDots || hasValue(this.size) || this.isMobile ? 'is-sm' : ''

    const labelControlTitle = this.label || i18nControlLabel[this.language].label
    const leftControlTitle = this.textPrevious || i18nControlLabel[this.language].left
    const rightControlTitle = this.textNext || i18nControlLabel[this.language].right

    const hasBasicNavigationButtons = !hasValue(this.variant) || (isVariantDots && this.totalPages <= 5)

    const counterText = i18nControlLabel[this.language].counter
      .replace('{current}', String(this.value))
      .replace('{total}', String(this.totalPages))

    const DotsWithText: FunctionalComponent = () => (
      <span class="dots is-counter" role="status">
        <span class="sr-only">{counterText}</span>
        <strong aria-hidden="true">{this.value}</strong>
        <span aria-hidden="true">/</span>
        <span aria-hidden="true">{this.totalPages}</span>
      </span>
    )

    return (
      <Host
        class={{
          'is-sticky': this.sticky,
          'is-disabled': this.disabled,
          [`is-variant-${this.variant}`]: hasValue(this.variant),
          [`is-size-${this.size}`]: hasValue(this.size),
          [`is-align-${this.align}`]: hasValue(this.align),
        }}
      >
        <nav id="nav" part="navigation" aria-label={labelControlTitle}>
          {!this.disabled && (
            <button
              id="previous"
              part="previous"
              aria-label={leftControlTitle}
              title={leftControlTitle}
              class={{
                'ds-button': true,
                'is-square': true,
                'is-disabled': this.value < 2,
                'is-ghost': !(this.value < 2),
                [buttonSize]: true,
              }}
              // aria-disabled, not disabled: the button keeps focus when the bound is reached
              aria-disabled={this.value < 2 ? 'true' : undefined}
              onClick={() => this.previous()}
            >
              <ds-icon name="caret-left" size="sm" disabled={this.value < 2} />
            </button>
          )}
          {hasBasicNavigationButtons ? (
            <ul class={{ dots: hasValue(this.variant) }} part="list">
              {items}
            </ul>
          ) : (
            <DotsWithText></DotsWithText>
          )}
          {!this.disabled && (
            <button
              id="next"
              part="next"
              aria-label={rightControlTitle}
              title={rightControlTitle}
              class={{
                'ds-button': true,
                'is-square': true,
                'is-disabled': this.value >= this.totalPages,
                'is-ghost': true,
                [buttonSize]: true,
              }}
              aria-disabled={this.value >= this.totalPages ? 'true' : undefined}
              onClick={() => this.next()}
            >
              <ds-icon name="caret-right" size="sm" disabled={this.value >= this.totalPages} />
            </button>
          )}
        </nav>
      </Host>
    )
  }
}
