import { DigitMask, joinParts } from '../input.mask'
import { InputMask } from '../input.interfaces'

export class VehicleRegistrationNumber extends DigitMask {
  name: InputMask = 'vehicle-registration-number'
  maxLength = 12

  protected formatValue(value: string): string {
    return joinParts(this.digits(value), [3, 3, 3, 3], ['.', '.', '.'])
  }
}
