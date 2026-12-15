import { DigitMask, joinParts } from '../input.mask'
import { InputMask } from '../input.interfaces'

export class BeEnterpriseNumber extends DigitMask {
  name: InputMask = 'be-enterprise-number'
  maxLength = 10

  protected formatValue(value: string): string {
    return joinParts(this.digits(value), [4, 3, 3], ['.', '.'])
  }
}
