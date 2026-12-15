import { DigitMask, joinParts } from '../input.mask'
import { InputMask } from '../input.interfaces'

export class BeIBAN extends DigitMask {
  name: InputMask = 'be-iban'
  maxLength = 14

  protected formatValue(value: string): string {
    const digits = this.digits(value)
    if (!digits) return ''
    return `BE${joinParts(digits, [2, 4, 4, 4], [' ', ' ', ' '])}`
  }
}
