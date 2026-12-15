import SlimSelect, { type CloseInfo } from 'slim-select'
import type { Option, Optgroup } from 'slim-select/dist/store'
import type { DsLanguage } from '@global'
import { i18nDsSelect } from './select.i18n'
import { SelectOption, SelectOptionGroup } from './select.interfaces'

export function buildSlimData(
  options: SelectOption[],
  optionGroups: SelectOptionGroup[],
  placeholder: string,
  value: string | string[] | null,
): (Partial<Option> | Partial<Optgroup>)[] {
  const selected = Array.isArray(value) ? value : value ? [value] : []
  const placeholderEntry = { text: placeholder || '', placeholder: true } as Partial<Option>
  const toSlimOption = (opt: SelectOption): Partial<Option> => ({
    text: opt.label,
    value: opt.value,
    disabled: !!opt.disabled,
    selected: selected.includes(opt.value),
  })

  const items =
    optionGroups.length > 0
      ? optionGroups.map(group => ({ label: group.label, options: group.options.map(toSlimOption) }))
      : options.map(toSlimOption)
  return [placeholderEntry, ...items]
}

export interface SelectPickerConfig {
  selectEl: HTMLSelectElement
  popupEl: HTMLDivElement
  shadowRoot: ShadowRoot
  triggerId: string
  ariaLabel?: string
  tabindex?: string
  language: DsLanguage
  placeholder: string
  searchable: boolean
  disabled: boolean
  readonly: boolean
  multiple: boolean
  clearable: boolean
  data: (Partial<Option> | Partial<Optgroup>)[]
  /** Touch viewport: the options live in a ds-drawer, which owns focus, dismissal and (via forwarding) the keys. */
  touch: boolean
  onOpenChange: (open: boolean) => void
  onChange: (selected: Option[]) => void
}

const TYPEAHEAD_TIMEOUT_MS = 500

export class SelectPickerController {
  private slimSelect: SlimSelect | undefined
  private config: SelectPickerConfig
  private typeAheadBuffer = ''
  private typeAheadLastTime = 0
  private lastPointerX: number | undefined
  private lastPointerY: number | undefined
  private lastDocumentClick: MouseEvent | undefined
  private silent = false
  private listeners = new AbortController()

  constructor(config: SelectPickerConfig) {
    this.config = config
    this.init()
  }

  /**
   * PUBLIC API
   * ------------------------------------------------------
   */

  open() {
    this.slimSelect?.open()
  }

  close() {
    this.slimSelect?.close()
  }

  focus() {
    this.trigger?.focus()
  }

  blur() {
    this.trigger?.blur()
  }

  /** Touch: moves focus into the open drawer, to the search field or else the list. */
  focusInDrawer() {
    // Focusing the search field would raise the on-screen keyboard over the drawer; the list takes focus and a tap on the field opens it.
    this.list?.focus()
    this.mirrorActiveDescendant()
  }

  // Replacing the options re-derives the selection; that is not a user change, so it must not emit dsChange.
  setData(data: (Partial<Option> | Partial<Optgroup>)[]) {
    this.silent = true
    try {
      this.slimSelect?.setData(data)
    } finally {
      this.silent = false
    }
  }

  setSelected(value: string | string[]) {
    this.slimSelect?.setSelected(value, false)
  }

  setDisabled(disabled: boolean) {
    if (disabled) {
      this.slimSelect?.disable()
    } else {
      this.slimSelect?.enable()
    }
  }

  // Mirrors the host's validity state onto the custom trigger (.ss-main), which slim-select owns.
  syncTriggerAria(state: { invalid: boolean; required: boolean }) {
    const ssMain = this.trigger
    if (!ssMain) return
    ssMain.setAttribute('aria-describedby', 'description')
    ssMain.setAttribute('aria-invalid', state.invalid ? 'true' : 'false')
    ssMain.setAttribute('aria-required', state.required ? 'true' : 'false')
  }

  updateSearchTexts(language: DsLanguage) {
    const { searchPlaceholder, noResults, deselectText, removeText, resultsText, maxValuesMessage } =
      i18nDsSelect[language]
    if (this.slimSelect) {
      Object.assign(this.slimSelect.settings, {
        searchPlaceholder,
        searchText: noResults,
        deselectText,
        removeText,
        resultsText,
        maxValuesMessage,
      })
    }
    this.config.shadowRoot.querySelector('.ss-deselect')?.setAttribute('aria-label', deselectText)
    this.config.shadowRoot.querySelectorAll('.ss-value').forEach(chip => {
      const text = chip.querySelector('.ss-value-text')?.textContent
      chip.querySelector('.ss-value-delete')?.setAttribute('aria-label', `${removeText} ${text}`)
    })
    const searchInput = this.config.shadowRoot.querySelector<HTMLInputElement>('.ss-search input')
    if (searchInput) {
      searchInput.placeholder = searchPlaceholder
      searchInput.setAttribute('aria-label', searchPlaceholder)
    }
  }

  rememberDocumentClick(ev: MouseEvent) {
    this.lastDocumentClick = ev
  }

  destroy() {
    this.listeners.abort()
    this.slimSelect?.destroy()
    this.slimSelect = undefined
  }

  /**
   * PRIVATE
   * ------------------------------------------------------
   */

  private get trigger(): HTMLElement | null {
    return this.config.shadowRoot.querySelector<HTMLElement>('.ss-main')
  }

  private get list(): HTMLElement | null {
    return this.config.popupEl.querySelector<HTMLElement>('.ss-list')
  }

  private getHighlightedOption(): HTMLDivElement | null {
    const render = this.slimSelect?.render
    if (!render) return null
    return this.config.popupEl.querySelector<HTMLDivElement>(`.${render.classes.getFirst('highlighted')}`)
  }

  private init() {
    const { selectEl, popupEl, language, searchable, placeholder, disabled, readonly, multiple, clearable, data } =
      this.config

    this.slimSelect = new SlimSelect({
      select: selectEl,
      settings: {
        contentLocation: popupEl,
        contentPosition: 'relative',
        searchHighlight: true,
        showSearch: searchable,
        focusSearch: searchable,
        searchPlaceholder: i18nDsSelect[language].searchPlaceholder,
        searchText: i18nDsSelect[language].noResults,
        deselectText: i18nDsSelect[language].deselectText,
        removeText: i18nDsSelect[language].removeText,
        resultsText: i18nDsSelect[language].resultsText,
        maxValuesMessage: i18nDsSelect[language].maxValuesMessage,
        placeholderText: placeholder || ' ',
        disabled: disabled || readonly,
        closeOnSelect: !multiple,
        allowDeselect: clearable,
        modal: 'off',
      },
      data,
      events: {
        afterChange: (newVal: Option[]) => {
          if (!this.silent) this.config.onChange(newVal)
          this.fixValueDeleteFocus()
        },
        beforeOpen: () => {
          this.setContentExposed(true)
          this.config.onOpenChange(true)
        },
        afterOpen: () => this.highlightOnOpen(),
        afterClose: () => {
          this.setContentExposed(false)
          this.config.onOpenChange(false)
        },
        beforeClose: (info: CloseInfo) => this.allowClose(info),
      },
    })

    this.setContentExposed(false)
    this.connectLabelToTrigger()
    this.fixSearchListener()
    this.fixKeyboardOpen()
    this.fixOptionFocus()
    this.fixTypeAhead()
    this.fixDrawerKeyboard()
    this.fixHoverHighlight()
    this.fixValueDeleteFocus()
    this.highlightFirstOption()
  }

  // slim-select only hides the closed dropdown visually, so its listbox and options stay in the accessibility
  // tree (a disabled select would read out every option on hover). Keep it aria-hidden until opened.
  private setContentExposed(exposed: boolean) {
    const content = this.slimSelect?.render.content.main
    if (!content) return
    if (exposed) content.removeAttribute('aria-hidden')
    else content.setAttribute('aria-hidden', 'true')
  }

  // Under reduced motion slim-select attaches its outside-click listener during the opening click, whose target
  // shadow DOM retargets to the host. The host records every document click, so the real path is checked here.
  private allowClose(info: CloseInfo): boolean {
    if (info.source !== 'outside' || !this.slimSelect) return true
    // in the drawer the backdrop and × dismiss it, and the dismissal closes the picker
    if (this.config.touch) return false
    const path = this.lastDocumentClick?.composedPath() ?? []
    const { main, content } = this.slimSelect.render
    return !path.includes(main.main) && !path.includes(content.main)
  }

  // slim-select never auto-highlights an option: arrow keys are the only built-in trigger.
  // We want the first matching option highlighted whenever a search narrows the results, so
  // keyboard users can immediately Enter/Space it. Skip it if something is already highlighted
  // (e.g. from a previous arrow-key navigation).
  private highlightFirstOption() {
    if (this.getHighlightedOption()) return
    this.slimSelect?.render.highlight('down')
  }

  // On open, resume at the selected option (scrolled into view) rather than always resetting
  // to the top of the list, so opening the dropdown shows "where you are." Falls back to the
  // first option when nothing is selected. Skips entirely if something is already highlighted
  // (e.g. a previous arrow-key navigation left the list open in a filtered state).
  private highlightOnOpen() {
    if (this.getHighlightedOption()) return
    const selected = this.config.popupEl.querySelector<HTMLDivElement>('.ss-option.ss-selected:not(.ss-disabled)')
    if (selected) {
      this.setHighlightedOption(selected)
    } else {
      this.highlightFirstOption()
    }
  }

  // slim-select's hover styling is pure CSS (`.ss-option:hover`) and never touches the real
  // `.ss-highlighted` state, so mouse and keyboard position can silently diverge — two different
  // rows can look "highlighted" at once. Route hover through the same setHighlightedOption() path
  // arrow keys and type-ahead use, so there is a single source of truth for both visuals and
  // aria-activedescendant. Use pointerenter (capture phase, since it doesn't bubble) delegated on
  // the popup for a single listener; ignore touch input, disabled options, and — critically —
  // "phantom" events fired when ensureElementInView() scrolls a new option under a stationary
  // cursor during arrow-key navigation (detected by comparing clientX/clientY against the last
  // genuine pointer position).
  private fixHoverHighlight() {
    this.config.popupEl.addEventListener('pointerenter', ev => this.handlePointerEnter(ev as PointerEvent), {
      capture: true,
      signal: this.listeners.signal,
    })
  }

  private handlePointerEnter(ev: PointerEvent) {
    if (ev.pointerType !== 'mouse') return

    const moved = ev.clientX !== this.lastPointerX || ev.clientY !== this.lastPointerY
    this.lastPointerX = ev.clientX
    this.lastPointerY = ev.clientY
    if (!moved) return

    const target = ev.target as HTMLElement
    const option = target.closest<HTMLDivElement>('.ss-option:not(.ss-disabled)')
    if (!option) return

    this.setHighlightedOption(option)
  }

  // Shadow DOM event retargeting makes e.target null inside slim-select's keyup handler.
  // Intercept during capture phase (before slim-select's bubble listener), stop propagation,
  // and drive the search programmatically from the element reference instead.
  private fixSearchListener() {
    if (!this.config.searchable) return
    const searchInput = this.config.shadowRoot.querySelector<HTMLInputElement>('.ss-search input')
    if (!searchInput) return
    searchInput.addEventListener(
      'input',
      ev => {
        ev.stopImmediatePropagation()
        this.slimSelect?.search(searchInput.value ?? '')
        this.highlightFirstOption()
      },
      { capture: true, signal: this.listeners.signal },
    )
  }

  // SlimSelect's Space/Enter listener uses document.activeElement to find its trigger,
  // but Shadow DOM retargeting returns the host element instead of .ss-main after a
  // programmatic focus() call — so Space stops working after the first selection.
  // We intercept keydown on the trigger directly to reopen the dropdown ourselves.
  //
  // Separately, SlimSelect's own onkeydown handler for Enter/Space *always* looks up
  // whatever option still carries `.ss-highlighted` in the (always-present-in-DOM) popup
  // and clicks it — even while the popup is closed, since that class isn't cleared on
  // close (highlightOnOpen()/highlightFirstOption() set it, and it persists). That means
  // Enter/Space on a closed trigger silently reopens and immediately (de)selects the
  // stale highlighted option. SlimSelect assigns its handler via the `onkeydown` property
  // during construction, and same-target listeners fire in registration order regardless
  // of the capture flag, so we can't out-order it by listening on the trigger itself. We
  // intercept during the capture phase on the shadow root instead — that fires while the
  // event is still travelling *down* to the trigger, before SlimSelect's target-phase
  // handler runs — and swallow the event ourselves so only opening (never selecting)
  // happens while closed.
  private fixKeyboardOpen() {
    const trigger = this.trigger
    if (!trigger) return
    this.config.shadowRoot.addEventListener(
      'keydown',
      ev => {
        const target = ev.target as HTMLElement
        const event = ev as KeyboardEvent
        // render.open() sets aria-expanded="true" on the trigger itself but only adds
        // the (confusingly, identically-named) "ss-open" class to the popup content
        // element — never to .ss-main — so aria-expanded is the only reliable signal
        // of open/closed state on the trigger.
        if (
          (event.key === ' ' || event.key === 'Enter') &&
          target === trigger &&
          !target.classList.contains('ss-value-delete') &&
          trigger.getAttribute('aria-expanded') !== 'true'
        ) {
          ev.preventDefault()
          ev.stopImmediatePropagation()
          this.slimSelect?.open()
        }
      },
      { capture: true, signal: this.listeners.signal },
    )
  }

  // Each multi-select chip's delete ("x") button is rendered by slim-select with
  // tabindex="0", making it its own Tab stop with a visible focus ring — but chips are
  // meant to be removed by mouse only, not by tabbing through every one individually
  // (keyboard users already have Backspace/Delete via the trigger, see fixSearchListener's
  // sibling handling in searchDiv()). Pull them out of the tab order. Chips are recreated
  // from scratch on every selection change, so this must be re-applied after each one.
  private fixValueDeleteFocus() {
    if (!this.config.multiple) return
    this.config.shadowRoot
      .querySelectorAll<HTMLElement>('.ss-value-delete')
      .forEach(deleteButton => deleteButton.setAttribute('tabindex', '-1'))
  }

  // Options are plain non-focusable divs, so a mouse click's mousedown phase makes the
  // browser blur .ss-main by default (before slim-select's own click handler ever runs).
  // Arrow-key navigation is wired to .ss-main's keydown, so once it loses focus keyboard
  // navigation silently breaks — and for multiple selects (closeOnSelect: false) slim-select
  // never re-focuses .ss-main afterwards, since it only does so on close. Prevent the browser's
  // default focus-shift at the source so .ss-main simply never loses focus during option clicks.
  private fixOptionFocus() {
    this.config.popupEl.addEventListener(
      'mousedown',
      ev => {
        const target = ev.target as HTMLElement
        if (target.closest('.ss-option')) ev.preventDefault()
      },
      { capture: true, signal: this.listeners.signal },
    )
  }

  // In the drawer a modal dialog holds focus, so the trigger (where slim-select listens for keys) is inert.
  // The list takes focus instead, as the listbox, and its keys are handed to the same handlers the trigger uses.
  // The search field keeps its own key handling.
  private fixDrawerKeyboard() {
    if (!this.config.touch) return
    const list = this.list
    if (!list) return
    list.setAttribute('role', 'listbox')
    list.setAttribute('tabindex', '-1')
    this.config.popupEl.addEventListener('keydown', ev => this.forwardKey(ev), { signal: this.listeners.signal })
  }

  private forwardKey(ev: KeyboardEvent) {
    const trigger = this.trigger
    if (!trigger || ev.target !== this.list) return
    if (['ArrowUp', 'ArrowDown', 'Home', 'End', 'Enter', ' '].includes(ev.key)) {
      ev.preventDefault()
      trigger.onkeydown?.call(trigger, ev)
    } else {
      this.handleTypeAhead(ev)
    }
    this.mirrorActiveDescendant()
  }

  // aria-activedescendant belongs on the element that has focus
  private mirrorActiveDescendant() {
    if (!this.config.touch) return
    const id = this.trigger?.getAttribute('aria-activedescendant')
    if (id) this.list?.setAttribute('aria-activedescendant', id)
  }

  // Non-searchable selects have no way to jump to an option by typing, unlike a native
  // <select> which supports "hidden" keyboard search: typing a letter jumps to the first
  // option starting with it, and repeating the same letter cycles through matches. We
  // replicate that here — highlighting the match while open, or selecting it directly
  // when closed — since slim-select itself doesn't offer this for non-searchable mode.
  private fixTypeAhead() {
    if (this.config.searchable) return
    const trigger = this.trigger
    if (!trigger) return
    trigger.addEventListener('keydown', ev => this.handleTypeAhead(ev), { signal: this.listeners.signal })
  }

  private handleTypeAhead(ev: KeyboardEvent) {
    const key = ev.key
    if (key.length !== 1 || key === ' ' || ev.ctrlKey || ev.metaKey || ev.altKey) return

    const render = this.slimSelect?.render
    if (!render) return

    const now = Date.now()
    const withinTimeout = now - this.typeAheadLastTime <= TYPEAHEAD_TIMEOUT_MS
    this.typeAheadLastTime = now

    const isRepeat = withinTimeout && this.typeAheadBuffer.length > 0 && [...this.typeAheadBuffer].every(c => c === key)
    this.typeAheadBuffer = withinTimeout ? this.typeAheadBuffer + key : key

    const options = render.getOptions(true, true, true)
    if (options.length === 0) return

    const highlighted = this.getHighlightedOption()
    const startIndex = highlighted ? options.indexOf(highlighted) : -1

    const match = isRepeat
      ? this.findNextTypeAheadMatch(options, key, startIndex)
      : options.find(o => this.optionText(o).startsWith(this.typeAheadBuffer.toLowerCase()))
    if (!match) return

    ev.preventDefault()
    const isOpen = render.content.main.classList.contains(render.classes.getFirst('contentOpen'))
    if (isOpen) {
      this.setHighlightedOption(match)
    } else {
      match.click()
    }
  }

  private findNextTypeAheadMatch(
    options: HTMLDivElement[],
    char: string,
    startIndex: number,
  ): HTMLDivElement | undefined {
    const lower = char.toLowerCase()
    const matches = options.filter(o => this.optionText(o).startsWith(lower))
    if (matches.length === 0) return undefined
    return matches.find(o => options.indexOf(o) > startIndex) ?? matches[0]
  }

  private optionText(option: HTMLDivElement): string {
    return (option.textContent ?? '').trim().toLowerCase()
  }

  private setHighlightedOption(target: HTMLDivElement) {
    const render = this.slimSelect?.render
    if (!render) return
    const highlightedClass = render.classes.highlighted
    const current = this.getHighlightedOption()
    if (current && current !== target) render.removeClasses(current, highlightedClass)
    render.addClasses(target, highlightedClass)
    render.ensureElementInView(render.content.list, target)
    if (target.id) render.main.main.setAttribute('aria-activedescendant', target.id)
  }

  private connectLabelToTrigger() {
    const ssMain = this.trigger
    if (ssMain) {
      ssMain.id = this.config.triggerId
      if (this.config.tabindex !== undefined) ssMain.setAttribute('tabindex', this.config.tabindex)
      if (this.config.ariaLabel) {
        ssMain.setAttribute('aria-label', this.config.ariaLabel)
        ssMain.removeAttribute('aria-labelledby')
      } else {
        ssMain.setAttribute('aria-labelledby', 'label')
        ssMain.removeAttribute('aria-label')
      }
      ssMain.setAttribute('aria-describedby', 'description')
    }

    const list = this.config.shadowRoot.querySelector<HTMLElement>('.ss-list')
    if (list) {
      if (this.config.ariaLabel) {
        list.setAttribute('aria-label', this.config.ariaLabel)
        list.removeAttribute('aria-labelledby')
      } else {
        list.setAttribute('aria-labelledby', 'label')
        list.removeAttribute('aria-label')
      }
    }

    // <label for="..."> only focuses native labelable elements; .ss-main is a div,
    // so the browser ignores the for/id link. Wire it manually.
    const label = this.config.shadowRoot.querySelector<HTMLLabelElement>('label')
    if (label && ssMain) {
      label.addEventListener(
        'click',
        ev => {
          ev.preventDefault()
          ssMain.focus()
        },
        { signal: this.listeners.signal },
      )
    }
  }
}
