import { h, Host, FunctionalComponent } from '@stencil/core'
import { ariaBooleanToString } from '@utils'
import { I18nDsLabel } from '../label/label.i18n'
import { DsLanguage } from '@global'
import { InputColor } from './input.interfaces'

export type FieldInterface = {
  color: InputColor
  disabled: boolean
  invalid: boolean
  loading?: boolean
  label: string
  description: string
  invalidText: string
  hasInvalidTextSlot?: boolean
  required: boolean
  language: DsLanguage
  inputId?: string
  cssClasses?: Record<string, boolean>
  onClick?: (ev: MouseEvent) => void
  onSlotChange?: (ev: Event) => void
}

export type FieldProps = FieldInterface & {
  role?: 'fieldset' | 'field'
  /**
   * Opt-in for `ds-radio-group`: a readonly group exposes `role="radiogroup"` and `aria-readonly="true"` on its fieldset.
   * Other components leave it unset and keep `role="group"`.
   */
  radiogroupReadonly?: boolean
}

export const Field: FunctionalComponent<FieldProps> = (props, children) => {
  const inputId = props.inputId ?? 'input'
  const role = props.role === 'fieldset' ? (props.radiogroupReadonly ? 'radiogroup' : 'group') : undefined
  const RoleTag = props.role === 'fieldset' ? 'fieldset' : 'div'
  const showsInvalidText = !!props.invalid && (!!props.invalidText || !!props.hasInvalidTextSlot)
  return (
    <Host
      class={{
        'ds-field ': true,
        'is-disabled': !!props.disabled,
        'is-danger': props.color === 'danger' || !!props.invalid,
        'is-success': props.color === 'success' && !props.invalid,
        'is-warning': props.color === 'warning' && !props.invalid,
        ...props.cssClasses,
      }}
    >
      <RoleTag
        id="inner"
        part="inner"
        role={role}
        aria-readonly={props.radiogroupReadonly ? 'true' : undefined}
        aria-disabled={ariaBooleanToString(props.disabled)}
        aria-invalid={ariaBooleanToString(props.invalid)}
        aria-labelledby="label"
        aria-describedby="description"
        onClick={(ev: MouseEvent) => props.onClick?.(ev)}
      >
        {/* ---------------------------------------- */}
        {/* Label                                    */}
        {/* ---------------------------------------- */}
        {props.label &&
          (props.role === 'fieldset' ? (
            <legend part="label" id="label">
              <slot name="label">{props.label}</slot>
              {!props.required && <span>{I18nDsLabel[props.language].optional || ''}</span>}
            </legend>
          ) : (
            <label htmlFor={inputId} part="label" id="label">
              <slot name="label">{props.label}</slot>
              {!props.required && <span>{I18nDsLabel[props.language].optional || ''}</span>}
            </label>
          ))}
        {/* ---------------------------------------- */}
        {/* Input Control                            */}
        {/* ---------------------------------------- */}
        <div id="container" part="control">
          <slot name="start" {...{ part: 'start' }}></slot>
          {children}
          <slot name="end" {...{ part: 'end' }}></slot>
          {/* ---------------------------------------- */}
          {/* Loading Indicator                        */}
          {/* ---------------------------------------- */}
          {props.loading === true && <ds-spinner size="sm" variation="circle" inverted={props.disabled}></ds-spinner>}
        </div>
        {/* ---------------------------------------- */}
        {/* Description / Invalid Text               */}
        {/* ---------------------------------------- */}
        {(props.label || props.description || props.invalidText || props.invalid) && (
          <span id="description" part="description" role={showsInvalidText ? 'alert' : undefined}>
            {showsInvalidText && <ds-icon name="alert"></ds-icon>}
            {props.invalid ? (
              <slot name="invalid-text">{props.invalidText || props.description}</slot>
            ) : (
              <slot name="description">{props.description}</slot>
            )}
          </span>
        )}
      </RoleTag>
    </Host>
  )
}
