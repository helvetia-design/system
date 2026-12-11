import { PropertyType } from '../property-types'
import { createValidatorDecorator, getValidationContext } from './create-validator-decorator'

/**
 * Property decorator that validates the property value is of the specified type.
 *
 * Validation runs on `componentDidLoad` and whenever the property value changes.
 *
 * @param type - The expected type ('boolean', 'number', 'string', 'array', 'object', 'function'), or an array of types when any of them is valid.
 */
export function Type(type: PropertyType | readonly PropertyType[]) {
  const types = Array.isArray(type) ? type : [type]

  return createValidatorDecorator({
    priority: 1,
    blocking: false,
    run(component, property) {
      const { value, showError } = getValidationContext(component, property)

      const isValid = types.some(expected =>
        expected === 'array' ? Array.isArray(value) : !Array.isArray(value) && typeof value === expected,
      )

      if (!isValid) {
        showError(`must be of type ${types.map(expected => `"${expected}"`).join(' or ')}`)
        return false
      }
      return true
    },
  })
}
