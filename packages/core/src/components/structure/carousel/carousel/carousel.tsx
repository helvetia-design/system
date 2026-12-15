import { Component, Element, Event, EventEmitter, h, Host, Listen, Method, Prop, State, Watch } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import {
  Logger,
  type LogInstance,
  stopEventBubbling,
  byTagName,
  directChildren,
  OneOf,
  Type,
  raf,
  warnOnce,
  prefersReducedMotion,
  scrollBehavior,
} from '@utils'
import {
  DsComponentInterface,
  DsConfigObserver,
  DsConfigState,
  DsLanguage,
  DsRegion,
  ListenToConfig,
  defaultConfig,
} from '@global'
import {
  CAROUSEL_CONTROLS,
  CarouselControls,
  CAROUSEL_VARIANTS,
  CarouselVariant,
  CarouselChangeDetail,
} from '../carousel.interfaces'
import { i18nDsCarousel } from './carousel.i18n'

/**
 * Carousel coordinates ds-carousel-item children into a scrollable, accessible slide interface. Supports an image slider and a product tile strip.
 *
 * @slot - ds-carousel-item children.
 * @part track - The scrollable item track.
 */
@Component({
  tag: 'ds-carousel',
  styleUrl: 'carousel.host.scss',
  shadow: true,
})
export class Carousel implements DsComponentInterface, DsConfigObserver {
  log!: LogInstance

  @Logger('carousel')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  @State() language: DsLanguage = defaultConfig.language
  @State() region: DsRegion = defaultConfig.region
  @State() private activeIndex = 0
  @State() private itemCount = 0
  @State() private canScrollLeft = false
  @State() private canScrollRight = false
  // only `@md:`/`@lg:`/`@xl:` values need the track as size container; legacy-only values stay viewport-based
  @State() private containerWidths = false

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * Control style. `dots` shows dot pagination with prev/next arrows (image variant). `large` shows large side arrows (product variant). `large-below` shows large round arrow buttons centered below the track. `none` hides all controls.
   */
  @Prop()
  @OneOf(CAROUSEL_CONTROLS)
  readonly controls: CarouselControls = 'dots'

  /**
   * Visual variant. `slide` uses scroll-snap and shows one slide at a time. `tile` shows multiple items with free scrolling.
   */
  @Prop()
  @OneOf(CAROUSEL_VARIANTS)
  readonly variant: CarouselVariant = 'slide'

  @Watch('variant')
  variantChanged() {
    this.teardownTracking()
    this.setup()
    this.setupTracking()
    if (this.variant !== 'tile') {
      this.canScrollLeft = false
      this.canScrollRight = false
    }
  }

  /**
   * Number of items visible at once. `auto` sizes items by content. A number divides the container width equally. A string sets it per breakpoint with `@md:`-style prefixes, e.g. `"1 @md:2 @lg:3 @xl:4"`; `@md:`, `@lg:` and `@xl:` follow the carousel's width. The viewport-based `tablet:` and `desktop:` prefixes are deprecated, removed in next major.
   */
  @Prop()
  readonly itemsPerView: number | 'auto' | string = 'auto'

  @Watch('language')
  languageChanged() {
    this.updateChildren()
  }

  @Watch('itemsPerView')
  itemsPerViewChanged() {
    this.setup()
  }

  /**
   * Accessible label for the carousel region.
   */
  @Prop()
  @Type('string')
  readonly label: string = ''

  /**
   * Number of items to advance per arrow click.
   */
  @Prop()
  @Type('number')
  readonly steps: number = 1

  /**
   * Name of the currently selected ds-carousel-item.
   */
  @Prop({ mutable: true, reflect: true })
  @Type('string')
  value?: string | null

  @Watch('value')
  valueChanged() {
    // Sync selection/activeIndex now so the post-render updateChildren() has nothing left to change.
    this.updateChildren()
    // Internal changes (observer, activateItem, setup default) already have the track where it needs to be.
    if (this.isInternalValueChange) return
    this.scrollToActive()
  }

  /**
   * Emitted when the selected item changes.
   */
  @Event() dsChange!: EventEmitter<CarouselChangeDetail>

  private trackEl?: HTMLElement
  private resizeObserver?: ResizeObserver
  private intersectionObserver?: IntersectionObserver
  private intersectionInitialized = false
  private momentumAnimId = 0
  private dragStartX = 0
  private dragStartScrollLeft = 0
  private velocityHistory: Array<{ x: number; t: number }> = []
  // True while a programmatic scroll (from scrollToActive) is in flight. While the browser
  // animates toward the target, it visually passes through intermediate slides, which would
  // otherwise cross the IntersectionObserver's 50% threshold and briefly reassign `value` to
  // whichever slide is mid-transit — causing the active dot to jump backward before catching up.
  private isProgrammaticScroll = false
  private programmaticScrollTimeout = 0
  private snapRestoreTimeout = 0
  // True while `value` is being assigned by the component itself, so the value watcher doesn't scroll.
  private isInternalValueChange = false
  private hasPresetValue = false
  // Plain field, not @State: the class is toggled on the track directly so a press does not re-render.
  private dragging = false

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  connectedCallback() {
    // Reconnecting after a DOM move: componentDidLoad only runs once, but disconnectedCallback tore down the observers.
    if (this.trackEl) this.setupTracking()
  }

  componentWillLoad() {
    // State (itemCount, value default, activeIndex) is set here, not in componentDidLoad, to avoid a second render pass.
    this.hasPresetValue = !!this.value
    this.setup()
  }

  componentWillRender() {
    this.ensureValidValue()
  }

  componentDidLoad() {
    this.setupTracking()
    if (this.hasPresetValue) this.scrollToActive('instant')
  }

  componentDidUpdate() {
    this.updateChildren()
    if (this.variant === 'tile') this.checkOverflow()
  }

  disconnectedCallback() {
    this.teardownTracking()
    cancelAnimationFrame(this.momentumAnimId)
    clearTimeout(this.programmaticScrollTimeout)
    clearTimeout(this.snapRestoreTimeout)
  }

  /**
   * PUBLIC LISTENERS
   * ─────────────────────────────────────────────────────
   */

  @Listen('dsCarouselItemSelect')
  listenToDsCarouselItemSelect(ev: CustomEvent<{ name: string }>) {
    stopEventBubbling(ev)
    this.activateItem(ev.detail.name)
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
    this.region = state.region
  }

  /**
   * EVENT HANDLERS
   * ─────────────────────────────────────────────────────
   */

  private handleKeyDown = (ev: KeyboardEvent) => {
    const items = this.getItems()
    const currentIndex = items.findIndex(i => i.name === this.value)
    const isForward = ev.key === 'ArrowRight'
    const isBackward = ev.key === 'ArrowLeft'

    if (ev.key === 'Home') {
      ev.preventDefault()
      this.activateItem(items[0]?.name)
    } else if (ev.key === 'End') {
      ev.preventDefault()
      this.activateItem(items[items.length - 1]?.name)
    } else if (isForward) {
      ev.preventDefault()
      this.activateItem(items[(currentIndex + 1) % items.length]?.name)
    } else if (isBackward) {
      ev.preventDefault()
      this.activateItem(items[(currentIndex - 1 + items.length) % items.length]?.name)
    }
  }

  private handleSlotChange = () => {
    this.setup()
    this.initIntersection()
  }

  private scrollPrev = () => this.scrollBySteps(-1)

  private scrollNext = () => this.scrollBySteps(1)

  private scrollBySteps(direction: 1 | -1) {
    const el = this.trackEl
    if (!el) return
    if (this.variant === 'slide') {
      el.scrollBy({ left: direction * el.clientWidth * this.steps, behavior: scrollBehavior() })
      return
    }
    const items = this.getItems()
    const firstVisible = this.getFirstVisibleIndex(items, el)
    const target = items[Math.min(Math.max(firstVisible + direction * this.steps, 0), items.length - 1)]
    if (!target) return
    const fadeWidth = this.getFadeWidthPx()
    const dx = target.getBoundingClientRect().left - el.getBoundingClientRect().left - fadeWidth
    el.scrollBy({ left: dx, behavior: scrollBehavior() })
  }

  private getFirstVisibleIndex(items: HTMLDsCarouselItemElement[], trackEl: HTMLElement): number {
    const trackLeft = trackEl.getBoundingClientRect().left
    for (let i = 0; i < items.length; i++) {
      if (items[i].getBoundingClientRect().left >= trackLeft - 2) return i
    }
    return 0
  }

  private getFadeWidthPx(): number {
    const outer = this.trackEl?.parentElement
    if (!outer) return 0
    return parseFloat(getComputedStyle(outer, '::before').width) || 0
  }

  private checkOverflow = () => {
    const el = this.trackEl
    if (!el) return
    this.canScrollLeft = el.scrollLeft > 0
    this.canScrollRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
  }

  private handlePointerDown = (ev: PointerEvent) => {
    const el = this.trackEl
    if (!el) return
    cancelAnimationFrame(this.momentumAnimId)
    this.setDragging(true)
    this.dragStartX = ev.clientX
    this.dragStartScrollLeft = el.scrollLeft
    this.velocityHistory = []
    // Disable CSS smooth-scroll during drag so track follows pointer exactly.
    // NOTE: setPointerCapture is intentionally deferred to the first pointermove.
    // Setting it here causes Chromium to retarget click away from interactive
    // children (carousel-items) when pointerdown and pointerup targets differ.
    el.style.scrollBehavior = 'auto'
    if (this.variant === 'slide') {
      // Suspend mandatory scroll-snap for the full drag + settle sequence. Set as an inline
      // style (not the .is-dragging CSS class) so it survives regardless of Stencil's render
      // timing — restoring snap while the post-release settle animation is still in flight
      // causes the browser to interrupt it mid-transit, leaving the track at a partial offset.
      clearTimeout(this.snapRestoreTimeout)
      el.removeEventListener('scrollend', this.restoreSnap)
      el.style.scrollSnapType = 'none'
    }
  }

  private setDragging(dragging: boolean) {
    this.dragging = dragging
    this.trackEl?.classList.toggle('is-dragging', dragging)
  }

  private restoreSnap = () => {
    if (this.trackEl) this.trackEl.style.scrollSnapType = ''
    clearTimeout(this.snapRestoreTimeout)
    this.trackEl?.removeEventListener('scrollend', this.restoreSnap)
  }

  private handlePointerMove = (ev: PointerEvent) => {
    if (!this.dragging || !this.trackEl) return
    const el = this.trackEl
    // Capture the pointer on first actual movement so dragging stays smooth
    // even when the pointer leaves the track — but only after a real drag starts.
    if (!el.hasPointerCapture(ev.pointerId)) {
      el.setPointerCapture(ev.pointerId)
    }
    const dx = ev.clientX - this.dragStartX
    el.scrollLeft = this.dragStartScrollLeft - dx
    this.velocityHistory.push({ x: ev.clientX, t: performance.now() })
    if (this.velocityHistory.length > 5) this.velocityHistory.shift()
  }

  private handlePointerUp = (ev: PointerEvent) => {
    if (!this.dragging || !this.trackEl) return
    const el = this.trackEl
    this.setDragging(false)
    el.style.scrollBehavior = ''
    el.releasePointerCapture(ev.pointerId)

    const velocity = this.calcVelocity()

    if (this.variant === 'slide') {
      const slideWidth = el.clientWidth
      const travelDx = this.dragStartScrollLeft - el.scrollLeft
      // Keep scroll-snap suspended until the settle animation actually finishes; a fallback
      // timeout covers browsers/cases where 'scrollend' never fires.
      clearTimeout(this.snapRestoreTimeout)
      this.snapRestoreTimeout = window.setTimeout(this.restoreSnap, 800)
      el.addEventListener('scrollend', this.restoreSnap, { once: true })
      // Commit next/prev if swipe is fast enough or covers > 25 % of slide width. The target is
      // computed from dragStartScrollLeft (the aligned position the drag began from), not the
      // current mid-drag scrollLeft — scrollNext/scrollPrev scroll by a relative clientWidth, which
      // would overshoot past the neighboring slide since the drag already moved partway there.
      if (velocity > 0.3 || travelDx < -(slideWidth * 0.25)) {
        el.scrollTo({ left: this.dragStartScrollLeft + slideWidth, behavior: scrollBehavior() })
      } else if (velocity < -0.3 || travelDx > slideWidth * 0.25) {
        el.scrollTo({ left: this.dragStartScrollLeft - slideWidth, behavior: scrollBehavior() })
      } else {
        el.scrollTo({ left: this.dragStartScrollLeft, behavior: scrollBehavior() })
      }
    } else if (!prefersReducedMotion()) {
      // under reduced motion there is no glide: stay where the drag ended
      this.applyMomentum(velocity)
    }
  }

  // px/ms — positive means pointer moved left → content scrolled right
  private calcVelocity(): number {
    const h = this.velocityHistory
    if (h.length < 2) return 0
    const dt = h[h.length - 1].t - h[0].t
    return dt > 0 ? (h[0].x - h[h.length - 1].x) / dt : 0
  }

  private applyMomentum(velocity: number) {
    const el = this.trackEl
    if (!el) return
    // Convert px/ms to per-frame pixels at ~60 fps (16 ms/frame)
    let v = velocity * 16
    const friction = 0.94

    const step = () => {
      if (Math.abs(v) < 0.5) return
      el.scrollLeft += v
      v *= friction
      this.momentumAnimId = raf(step)
    }

    this.momentumAnimId = raf(step)
  }

  private handlePaginationChange = (ev: CustomEvent<number>) => {
    stopEventBubbling(ev)
    const items = this.getItems()
    const item = items[ev.detail - 1]
    if (item) this.activateItem(item.name)
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private warnPrefix(message: string) {
    warnOnce(this.el, `[ds-carousel] ${message}`)
  }

  private getItems(): HTMLDsCarouselItemElement[] {
    return directChildren<HTMLDsCarouselItemElement>(this.el, byTagName('DS-CAROUSEL-ITEM'))
  }

  private setup() {
    const items = this.getItems()
    this.itemCount = items.length

    // "1 @md:2 @lg:3": bare token = base, `@md:`/`@lg:`/`@xl:` = from that container width up (legacy `tablet:`/`desktop:` = viewport)
    const widths: Record<string, string | undefined> = {
      '': undefined,
      '-md': undefined,
      '-lg': undefined,
      '-xl': undefined,
      '-tablet': undefined,
      '-desktop': undefined,
    }
    for (const token of String(this.itemsPerView).trim().split(/\s+/)) {
      const [, bp = '', n] = token.match(/^(?:(@md|@lg|@xl|md|lg|xl|tablet|desktop):)?(\d+(?:\.\d+)?)$/) ?? []
      if (!n) continue
      const legacy = bp === 'tablet' || bp === 'desktop'
      if (bp && !bp.startsWith('@') && !legacy) {
        // bare md:/lg:/xl: mean viewport elsewhere; here only container width exists, so ignore instead of guessing
        this.warnPrefix(`items-per-view "${bp}:" is ignored. Use "@${bp}:" (container width).`)
        continue
      }
      widths[bp && `-${bp.replace('@', '')}`] = n
      if (legacy) {
        this.warnPrefix(
          `items-per-view "${bp}:" is deprecated. Use "${bp === 'tablet' ? '@md' : '@lg'}:". Removed in next major.`,
        )
      }
    }

    this.containerWidths = ['-md', '-lg', '-xl'].some(k => widths[k])

    items.forEach((item, i) => {
      item.index = i + 1
      item.carouselVariant = this.variant
      for (const [suffix, n] of Object.entries(widths)) {
        const name = `--carousel-item-width${suffix}`
        if (n) item.style.setProperty(name, `calc(100% / ${n})`)
        else item.style.removeProperty(name)
      }
    })

    this.ensureValidValue()
    this.updateChildren()
  }

  private ensureValidValue() {
    const items = this.getItems()
    if (!items.length) return
    if (items.some(i => i.name === this.value)) return
    const hadValue = !!this.value
    this.setValue(items[0].name)
    if (!hadValue) return
    this.dsChange.emit({ value: items[0].name })
    if (this.trackEl) this.scrollToActive('instant')
  }

  private updateChildren() {
    const items = this.getItems()
    const { slide, slideOf } = i18nDsCarousel[this.language] ?? i18nDsCarousel.en
    items.forEach(item => {
      item.carouselVariant = this.variant
      item.count = items.length
      item.i18nSlide = { slide, slideOf }
      item.selected = item.name === this.value
    })
    this.activeIndex = items.findIndex(i => i.name === this.value)
  }

  private activateItem(name: string) {
    if (!name || name === this.value) return
    const items = this.getItems()
    this.setValue(name)
    // Update activeIndex synchronously alongside value so a re-render never observes
    // a stale activeIndex — ds-pagination is fed `value={activeIndex + 1}` and a lagging
    // activeIndex would briefly reset its disabled state, letting rapid clicks overshoot.
    this.activeIndex = items.findIndex(i => i.name === name)
    this.dsChange.emit({ value: name })
    this.scrollToActive()
  }

  private setValue(name: string) {
    this.isInternalValueChange = true
    this.value = name
    this.isInternalValueChange = false
  }

  private scrollToActive(behavior: ScrollBehavior = scrollBehavior()) {
    const items = this.getItems()
    const active = items.find(i => i.name === this.value)
    const track = this.trackEl
    if (!active || !track) return

    if (this.variant === 'slide' && behavior === 'smooth') {
      this.isProgrammaticScroll = true
      clearTimeout(this.programmaticScrollTimeout)
      // Fallback in case 'scrollend' doesn't fire (e.g. scroll is a no-op, or unsupported browser).
      this.programmaticScrollTimeout = window.setTimeout(this.handleScrollEnd, 800)
      track.addEventListener('scrollend', this.handleScrollEnd, { once: true })
    }

    // Scroll the track only: scrollIntoView would also scroll the window (page jumps to a carousel below the fold).
    const itemRect = active.getBoundingClientRect()
    const trackRect = track.getBoundingClientRect()
    // inline: 'nearest' — move only as far as needed to bring the item into view
    // shortcut: LTR only (rect delta vs scrollLeft<=0 in RTL), the DS has no RTL support; add when it does
    const delta =
      itemRect.left < trackRect.left
        ? itemRect.left - trackRect.left
        : itemRect.right > trackRect.right
          ? itemRect.right - trackRect.right
          : 0
    track.scrollTo({ left: track.scrollLeft + delta, behavior })
  }

  private handleScrollEnd = () => {
    this.isProgrammaticScroll = false
    clearTimeout(this.programmaticScrollTimeout)
    this.trackEl?.removeEventListener('scrollend', this.handleScrollEnd)
  }

  private teardownTracking() {
    this.resizeObserver?.disconnect()
    this.intersectionObserver?.disconnect()
    this.trackEl?.removeEventListener('scroll', this.checkOverflow)
    this.trackEl?.removeEventListener('scrollend', this.handleScrollEnd)
    this.trackEl?.removeEventListener('scrollend', this.restoreSnap)
  }

  private setupTracking() {
    this.initScroll()
    this.initIntersection()
  }

  private initScroll() {
    const el = this.trackEl
    if (!el || this.variant !== 'tile') return
    el.addEventListener('scroll', this.checkOverflow, { passive: true })
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(this.checkOverflow)
      // Fires once on observe(), which covers the initial overflow check.
      this.resizeObserver.observe(el)
    } else {
      requestAnimationFrame(this.checkOverflow)
    }
  }

  private initIntersection() {
    this.intersectionObserver?.disconnect()
    this.intersectionInitialized = false
    if (this.variant !== 'slide' || !this.trackEl) return
    if (typeof IntersectionObserver === 'undefined') return

    this.intersectionObserver = new IntersectionObserver(
      entries => {
        // Skip the initial fire (triggered by observe()) so a preset value prop
        // is not overridden by whichever slide happens to be at scroll position 0.
        if (!this.intersectionInitialized) {
          this.intersectionInitialized = true
          return
        }
        // A programmatic scroll (triggered by pagination/keyboard nav) passes visually through
        // intermediate slides on its way to the target; ignore those transient crossings.
        if (this.isProgrammaticScroll) return
        const visible = entries.find(e => e.isIntersecting && e.intersectionRatio >= 0.5)
        if (!visible) return
        const items = this.getItems()
        const idx = items.findIndex(i => i === visible.target)
        if (idx !== -1) {
          const name = items[idx].name
          this.activeIndex = idx
          if (name !== this.value) {
            this.setValue(name)
            this.dsChange.emit({ value: name })
          }
        }
      },
      { root: this.trackEl, threshold: 0.5 },
    )

    this.getItems().forEach(item => this.intersectionObserver!.observe(item))
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const i18n = i18nDsCarousel[this.language] ?? i18nDsCarousel.en
    const isSlide = this.variant === 'slide'
    const showPagination = this.controls === 'dots'
    const showLargeArrows = this.controls === 'large'
    const showBelowArrows = this.controls === 'large-below'

    const arrow = (direction: 'prev' | 'next', below: boolean, disabled = false) => {
      const label = direction === 'prev' ? i18n.scrollLeft : i18n.scrollRight
      const onClick = direction === 'prev' ? this.scrollPrev : this.scrollNext
      const icon = <ds-icon name={direction === 'prev' ? 'caret-left' : 'caret-right'} size="sm" />
      if (!below) {
        return (
          <button class={`scroll-btn scroll-btn--${direction}`} aria-label={label} tabIndex={-1} onClick={onClick}>
            {icon}
          </button>
        )
      }
      return (
        <button
          class={{ 'scroll-btn-below': true, [`scroll-btn-below--${direction}`]: true, 'is-disabled': disabled }}
          aria-label={label}
          aria-disabled={disabled ? 'true' : undefined}
          onClick={disabled ? undefined : onClick}
        >
          {icon}
        </button>
      )
    }

    const track = (
      <div
        class={{ 'carousel-track': true, 'has-container-widths': this.containerWidths }}
        part="track"
        role="region"
        aria-label={this.label || i18n.carousel}
        tabIndex={0}
        onKeyDown={this.handleKeyDown}
        onPointerDown={this.handlePointerDown}
        onPointerMove={this.handlePointerMove}
        onPointerUp={this.handlePointerUp}
        onPointerCancel={this.handlePointerUp}
        ref={el => {
          this.trackEl = el as HTMLElement
        }}
      >
        <slot onSlotchange={this.handleSlotChange} />
      </div>
    )

    const atStart = this.activeIndex === 0
    const atEnd = this.activeIndex === this.itemCount - 1

    // Slide: driven by activeIndex (updates via intersection observer). Tile: driven by
    // scroll position (activeIndex only tracks explicit selection, not continuous scroll).
    const belowPrevDisabled = isSlide ? atStart : !this.canScrollLeft
    const belowNextDisabled = isSlide ? atEnd : !this.canScrollRight

    return (
      <Host
        class={{
          'is-slide': isSlide,
          'is-tile': !isSlide,
          'has-overflow': this.canScrollLeft || this.canScrollRight,
          'has-large-arrows': showLargeArrows,
          'can-scroll-left': this.canScrollLeft,
          'can-scroll-right': this.canScrollRight,
        }}
      >
        <div class="carousel-outer">
          {showLargeArrows && (isSlide ? !atStart && arrow('prev', false) : arrow('prev', false))}
          {track}
          {showLargeArrows && (isSlide ? !atEnd && arrow('next', false) : arrow('next', false))}
        </div>
        {showPagination && (
          <ds-pagination
            class="pagination"
            variant="dots"
            totalPages={this.itemCount}
            value={this.activeIndex + 1}
            textPrevious={i18n.scrollLeft}
            textNext={i18n.scrollRight}
            onDsChange={this.handlePaginationChange}
          />
        )}
        {showBelowArrows && (
          <div class="scroll-btn-below-group">
            {arrow('prev', true, belowPrevDisabled)}
            {arrow('next', true, belowNextDisabled)}
          </div>
        )}
      </Host>
    )
  }
}
