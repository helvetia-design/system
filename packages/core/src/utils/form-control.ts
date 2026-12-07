import { EventEmitter } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import { waitAfterIdleCallback } from './helpers'

/**
 * FORM CONTROL
 * ------------------------------------------------------
 */

export interface FormControlInterface<Value extends NonNullable<unknown> | null = string | null, ReturnValue = Value> {
  el: HTMLStencilElement
  internals: ElementInternals
  // Properties
  disabled: boolean
  readonly: boolean
  focused: boolean
  value: Value
  name: string
  // Events
  dsClick: EventEmitter<MouseEvent>
  dsFocus: EventEmitter<FocusEvent>
  dsBlur: EventEmitter<FocusEvent>
  dsInput: EventEmitter<ReturnValue>
  dsChange: EventEmitter<ReturnValue>
}

type ControlValue = File | string | FormData | null

/**
 * Stencil's mock-doc `attachInternals()` (used by `@helvetia-design/core/hydrate` during SSR) returns a
 * Proxy whose methods aren't implemented — calling them throws. Form association is meaningless
 * during SSR anyway, so this is a no-op there.
 */
export const setFormValue = (internals: ElementInternals, value: ControlValue): void => {
  if (typeof internals.setFormValue === 'function') {
    internals.setFormValue(value)
  }
}

export class FormControl<Value extends NonNullable<unknown> | null = string | null> {
  private resetHandlerTimer?: NodeJS.Timeout

  initialValue: Value = null as Value
  inputValue: Value = null as Value
  // Baseline for hasValueChanged, kept apart from component.value so an external value set while focused still emits on blur.
  committedValue: Value = null as Value

  nativeEl?: HTMLInputElement | HTMLTextAreaElement

  constructor(
    private component: FormControlInterface<Value>,
    private isDisabled: () => boolean = () => component.disabled,
  ) {}

  /**
   * LISTENERS
   * ------------------------------------------------------
   */

  listenOnClick = (ev: UIEvent): void => {
    if ((this.isDisabled() || this.component.readonly) && ev.target && ev.target === this.component.el) {
      stopEventBubbling(ev)
    }
  }

  listenOnReset = (ev: UIEvent): void => {
    const formElement = ev.target as HTMLElement
    if (formElement?.contains(this.component.el)) {
      this.setValue(this.initialValue)

      clearTimeout(this.resetHandlerTimer)

      this.resetHandlerTimer = setTimeout(() => {
        if (this.nativeEl) {
          this.nativeEl.value = this.component.value as any
          this.syncFileFormValue()
        }
      })
    }
  }

  /**
   * LIFECYCLE
   * ------------------------------------------------------
   */

  connectedCallback() {
    this.initialValue = this.component.value
  }

  componentDidLoad() {
    this.inputValue = this.component.value
    this.committedValue = this.component.value
    setFormValue(this.component.internals, this.getFormValue(this.inputValue))
  }

  /**
   * EVENT HANDLERS
   * ------------------------------------------------------
   */

  onClick = (ev: MouseEvent) => {
    if (!this.isDisabled() && !this.component.readonly) {
      this.component?.dsClick.emit(ev)
    }
  }

  onFocus = (ev: FocusEvent) => {
    this.component.focused = true
    this.inputValue = this.component.value
    if (!this.isDisabled()) {
      this.component?.dsFocus.emit(ev)
    }
  }

  onBlur = (ev: FocusEvent) => {
    this.component.focused = false
    if (!this.isDisabled()) {
      this.component?.dsBlur.emit(ev)
      this.setValue(this.inputValue)
    }
  }

  onInput = (_ev: InputEvent) => {
    this.inputValue = (this.nativeEl?.value || null) as Value
    this.syncFileFormValue()
    this.component.dsInput.emit(this.inputValue || undefined)
  }

  /**
   * METHODS
   * ------------------------------------------------------
   */

  setValue = (newValue: Value) => {
    if (hasValueChanged(this.committedValue, newValue)) {
      this.component.value = newValue
      this.inputValue = newValue
      this.committedValue = newValue
      this.component.dsChange.emit(this.component.value)
    }
  }

  valueChanged = () => {
    this.inputValue = this.component.value
    // Only while not focused: a focused change is exactly what onBlur's dsChange must still catch.
    if (!this.component.focused) {
      this.committedValue = this.component.value
    }
    setFormValue(this.component.internals, this.getFormValue(this.component.value))
  }

  private isFileInput = (): boolean => this.nativeEl?.type === 'file'

  private getFileFormData = (): FormData => {
    const data = new FormData()
    const files = (this.nativeEl as HTMLInputElement).files
    const name = this.component.name
    if (files?.length) {
      Array.from(files).forEach(file => data.append(name, file))
    } else {
      data.append(name, new File([], ''))
    }
    return data
  }

  private getFormValue = (value: unknown): ControlValue =>
    this.isFileInput() ? this.getFileFormData() : toControlValue(value)

  private syncFileFormValue = (): void => {
    if (this.isFileInput()) {
      setFormValue(this.component.internals, this.getFileFormData())
    }
  }

  setBlur = async (): Promise<void> => {
    this?.nativeEl?.blur()
  }

  setFocus = async (): Promise<void> => {
    await waitAfterIdleCallback()
    this?.nativeEl?.focus()
  }
}

/**
 * HELPER FUNCTIONS
 * ------------------------------------------------------
 */

const toControlValue = (value: unknown): ControlValue =>
  typeof value === 'number' && isNaN(value) ? null : (value as ControlValue)

export const getControlTarget = (ev: Event): HTMLInputElement | null => {
  return ev.target as HTMLInputElement | null
}

export const isEmptyValue = (value: any): boolean => {
  return (
    value === '' ||
    value === undefined ||
    value === null ||
    (Array.isArray(value) && !value.length) ||
    (typeof value === 'number' && isNaN(value))
  )
}

export const parseValue = <Value>(value: Value): Value | undefined => {
  return isEmptyValue(value) ? undefined : value
}

export const hasValueChanged = (oldValue: any, newValue: any): boolean => {
  return parseValue(oldValue) !== parseValue(newValue)
}

export const stopEventBubbling = (ev: Event): void => {
  if (ev) {
    ev.preventDefault()
    ev.stopPropagation()
  }
}
