import { Component, Element, Event, EventEmitter, h, Host, Listen, Method, Prop, State } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import {
  Logger,
  type LogInstance,
  stopEventBubbling,
  byTagName,
  directChildren,
  OneOf,
  Type,
  watchSubtree,
} from '@utils'
import {
  DsComponentInterface,
  DsConfigObserver,
  DsConfigState,
  ListenToConfig,
  defaultConfig,
  type DsLanguage,
} from '@global'
import { i18nDsStep } from '../step/step.i18n'
import { STEPS_COLORS, StepsColor, StepsChangeDetail } from '../steps.interfaces'

/**
 * Steps coordinates ds-step and ds-step-panel children into an accessible stepped interface, supporting panels and navigation variants.
 *
 * In navigation mode, set `aria-current="step"` on the link of the current page. ds-steps reads it to mark the active step and warns
 * when no step has it.
 *
 * @slot - ds-step-panel children (panels variant).
 * @slot step - ds-step children; managed automatically by ds-steps.
 * @part steplist - The row of ds-step children (a column when `vertical`). It is the `tablist` in panels mode, and the list inside the `nav` landmark in navigation mode.
 */
@Component({
  tag: 'ds-steps',
  styleUrl: 'steps.host.scss',
  shadow: true,
})
export class Steps implements DsComponentInterface, DsConfigObserver {
  log!: LogInstance

  @Logger('steps')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  @State() language: DsLanguage = defaultConfig.language

  private currentWarned = false

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * Accent color applied to inactive circles and connector lines.
   */
  @Prop()
  @OneOf(STEPS_COLORS)
  readonly color?: StepsColor

  /**
   * Accessible label of the tablist (panels variant) or the navigation landmark (navigation variant). The navigation landmark falls
   * back to a translated "Steps".
   */
  @Prop()
  @Type('string')
  readonly label: string = ''

  /**
   * The `name` of the currently selected ds-step (panels variant).
   */
  @Prop({ mutable: true, reflect: true })
  @Type('string')
  value?: string | null

  /**
   * If `true`, the steplist is displayed vertically.
   */
  @Prop()
  @Type('boolean')
  readonly vertical: boolean = false

  /**
   * Emitted when the selected step changes (panels variant only).
   */
  @Event() dsChange!: EventEmitter<StepsChangeDetail>

  /**
   * @internal
   */
  @Method()
  @ListenToConfig()
  async configChanged(state: DsConfigState): Promise<void> {
    this.language = state.language
  }

  private steplistEl?: HTMLElement
  private stopWatching?: () => void

  connectedCallback() {
    // Reconnecting after a DOM move: componentDidLoad only runs once, but disconnectedCallback tore down the observer.
    if (this.steplistEl) {
      this.observeChildren()
      this.updateChildren()
    }
  }

  componentDidLoad() {
    this.setup()
    this.observeChildren()
  }

  componentDidUpdate() {
    this.updateChildren()
  }

  disconnectedCallback() {
    this.stopWatching?.()
  }

  /**
   * PROPERTY VALIDATION
   * ------------------------------------------------------
   */

  /**
   * PUBLIC LISTENERS
   * ─────────────────────────────────────────────────────
   */

  @Listen('dsStepSelect')
  listenToDsStepSelect(ev: CustomEvent<{ name: string }>) {
    stopEventBubbling(ev)
    this.activateStep(ev.detail.name)
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private getSteps(): HTMLDsStepElement[] {
    return directChildren<HTMLDsStepElement>(this.el, byTagName('DS-STEP'))
  }

  private getPanels(): HTMLDsStepPanelElement[] {
    return directChildren<HTMLDsStepPanelElement>(this.el, byTagName('DS-STEP-PANEL'))
  }

  private isNavigation(): boolean {
    return this.getPanels().length === 0
  }

  private setup() {
    const steps = this.getSteps()
    const panels = this.getPanels()
    const isNav = this.isNavigation()

    steps.forEach(step => {
      step.setAttribute('slot', 'step')
      step.navigation = isNav
      step.vertical = this.vertical

      if (!isNav && step.name) {
        if (!step.id) step.id = `ds-step-${stepIds++}`
        const panel = panels.find(p => p.for === step.name)
        if (panel) {
          if (!panel.id) panel.id = `ds-step-panel-${stepIds++}`
          step.setAttribute('aria-controls', panel.id)
          panel.setAttribute('aria-labelledby', step.id)
        }
      }
    })

    if (!isNav && !this.value) this.selectFirstOperable()

    this.updateChildren()
  }

  private observeChildren() {
    this.stopWatching?.()
    this.stopWatching = watchSubtree(this.el, ['aria-current', 'hidden'], () => this.updateChildren())
  }

  private selectFirstOperable() {
    const first = this.getSteps().find(s => !s.hidden && !s.disabled)
    if (first) this.value = first.name
  }

  private updateChildren() {
    const isNav = this.isNavigation()
    const steps = this.getSteps()
    const panels = this.getPanels()

    let visibleIndex = 0
    steps.forEach(step => {
      step.index = step.hidden ? 0 : ++visibleIndex
    })

    if (!isNav && steps.find(s => s.name === this.value)?.hidden) this.selectFirstOperable()

    // Navigation mode derives the active step from `aria-current` on the slotted <a>
    // (set by the consumer's router to match the current page), not from `value`.
    const activeStep = isNav
      ? steps.find(s => s.querySelector('[aria-current]'))
      : steps.find(s => s.name === this.value)
    const activeIndex = activeStep ? activeStep.index : 0

    if (isNav && steps.length && !activeStep && !this.currentWarned) {
      this.currentWarned = true
      console.warn('[ds-steps] No step has `aria-current="step"` on its link, so no step is marked as the current one.')
    }

    const lastVisible = [...steps].reverse().find(s => !s.hidden)

    steps.forEach(step => {
      step.navigation = isNav
      step.vertical = this.vertical
      step.last = step === lastVisible
      step.selected = step === activeStep
      step.activeIndex = activeIndex
    })

    panels.forEach(panel => {
      panel.selected = panel.for === this.value && !steps.find(s => s.name === panel.for)?.hidden
    })
  }

  private activateStep(name: string) {
    if (name === this.value) return
    const step = this.getSteps().find(s => s.name === name)
    if (step?.disabled) return
    this.value = name
    this.dsChange.emit({ value: name })
    this.focusSelectedStep()
  }

  private focusSelectedStep() {
    const selected = this.getSteps().find(s => s.name === this.value)
    selected?.focus()
  }

  /**
   * EVENT HANDLERS
   * ─────────────────────────────────────────────────────
   */

  private handleKeyDown = (ev: KeyboardEvent) => {
    if (this.isNavigation()) return
    const focusable = this.getSteps().filter(s => !s.disabled && !s.hidden)
    const currentIndex = focusable.findIndex(s => s.name === this.value)

    const isForward = this.vertical ? ev.key === 'ArrowDown' : ev.key === 'ArrowRight'
    const isBackward = this.vertical ? ev.key === 'ArrowUp' : ev.key === 'ArrowLeft'

    if (ev.key === 'Home') {
      ev.preventDefault()
      this.activateStep(focusable[0]?.name)
    } else if (ev.key === 'End') {
      ev.preventDefault()
      this.activateStep(focusable[focusable.length - 1]?.name)
    } else if (isForward) {
      ev.preventDefault()
      this.activateStep(focusable[(currentIndex + 1) % focusable.length]?.name)
    } else if (isBackward) {
      ev.preventDefault()
      this.activateStep(focusable[(currentIndex - 1 + focusable.length) % focusable.length]?.name)
    }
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

    const hostClass = {
      'is-vertical': this.vertical,
      'is-navigation': isNav,
      'is-purple': this.color === 'purple',
      'is-green': this.color === 'green',
      'is-red': this.color === 'red',
      'is-yellow': this.color === 'yellow',
    }

    const slotRef = (el?: HTMLElement) => {
      if (el) this.steplistEl = el
    }

    if (isNav) {
      return (
        <Host class={hostClass}>
          <nav aria-label={this.label || i18nDsStep[this.language].steps}>
            <ol id="steplist" part="steplist" ref={slotRef}>
              <slot name="step" onSlotchange={this.handleSlotChange} />
            </ol>
          </nav>
          <slot onSlotchange={this.handleSlotChange} />
        </Host>
      )
    }

    return (
      <Host class={hostClass}>
        <div
          id="steplist"
          part="steplist"
          role="tablist"
          aria-label={this.label || undefined}
          aria-orientation={this.vertical ? 'vertical' : undefined}
          onKeyDown={this.handleKeyDown}
          ref={slotRef}
        >
          <slot name="step" onSlotchange={this.handleSlotChange} />
        </div>
        <slot onSlotchange={this.handleSlotChange} />
      </Host>
    )
  }
}

let stepIds = 0
