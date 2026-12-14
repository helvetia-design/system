import { DigitMask, joinParts } from '../input.mask'
import { InputMask } from '../input.interfaces'

export class OfferNumber extends DigitMask {
  name: InputMask = 'offer-number'
  maxLength = 9

  protected formatValue(value: string): string {
    return joinParts(this.digits(value), [2, 1, 3, 3], ['/', '.', '.'])
  }
}
