import { ChangeDetectionStrategy, Component, forwardRef } from '@angular/core'
import { NG_VALUE_ACCESSOR } from '@angular/forms'
import { DsCheckboxGroupInputs, DsCheckboxGroupOutputs } from '../generated/meta'
import { DsCheckboxGroup as DsCheckboxGroupElement } from '../generated/proxies'
import { withValueAccessor } from './value-accessor'

/**
 * Wraps the generated `ds-checkbox-group` proxy with `ControlValueAccessor` support (value: `(string | number)[] | string`, change event:
 * `dsChange`) via the `withValueAccessor` mixin — see `value-accessor.ts` for what that wires up. Consumers only
 * ever import `DsCheckboxGroup` to use `<ds-checkbox-group>` at all, so registering `NG_VALUE_ACCESSOR` here —
 * rather than on a separate directive — means `formControlName`/`ngModel` work without any extra opt-in step.
 *
 * `ds-checkbox-group`'s `value` is an array or a comma-separated string rather than a plain scalar, but that needs no
 * accessor-level conversion: `DsValueAccessor<Element, K>`'s `Element[K]` generic just resolves to
 * `HTMLDsCheckboxGroupElement`'s own `value` type, so `writeValue`/`handleChange` already pass the array straight through unmodified —
 * the same `config` shape (`changeEvent`/`blurEvent`/`valueProp`) as `ds-input` carries over unchanged.
 *
 * `writeValue()` turns on core's `control` mode before the first value lands: without it the group ignores value
 * writes and its children's boolean `dsChange` bubbles up to the accessor, turning the form value into a boolean
 * instead of an array. It is set only once a form directive binds the group, because `control` also swallows the
 * children's own `dsChange` and overwrites their `checked`, which would break a group used as a plain fieldset
 * around checkboxes that each carry their own `formControlName`.
 *
 * `inputs`/`outputs` are re-declared rather than inherited: Angular's compiler resolves a component's inputs
 * and outputs statically from its own `@Component` decorator at build time. `DsCheckboxGroupInputs`/
 * `DsCheckboxGroupOutputs` are generated from `../generated/proxies.ts` (see
 * `packages/core/config/generate-angular-meta.mjs`), so this stays in sync automatically whenever
 * `ds-checkbox-group`'s props/events change — no manual list to maintain.
 */
@Component({
  selector: 'ds-checkbox-group',
  host: { 'data-ds-form-control': '' },
  template: '<ng-content></ng-content>',
  changeDetection: ChangeDetectionStrategy.OnPush,
  inputs: DsCheckboxGroupInputs,
  outputs: DsCheckboxGroupOutputs,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DsCheckboxGroup),
      multi: true,
    },
  ],
})
export class DsCheckboxGroup extends withValueAccessor<HTMLDsCheckboxGroupElement, 'value'>({
  changeEvent: 'dsChange',
  blurEvent: 'dsBlur',
  valueProp: 'value',
})(DsCheckboxGroupElement) {
  override writeValue(value: HTMLDsCheckboxGroupElement['value']): void {
    this.el.control = true
    super.writeValue(value)
  }
}
