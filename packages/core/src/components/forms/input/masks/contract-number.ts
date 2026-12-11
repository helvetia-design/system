import { DigitMask, joinParts, stripLeadingZero } from '../input.mask'
import { InputMask } from '../input.interfaces'

export class ContractNumber extends DigitMask {
  name: InputMask = 'contract-number'
  maxLength = 10

  protected override normalize(value: string): string {
    return stripLeadingZero(super.normalize(value))
  }

  protected formatValue(value: string): string {
    const digits = this.digits(value)
    if (!digits) return ''
    const formatted = joinParts(digits.substring(0, 9), [2, 1, 3, 3], ['/', '.', '.'])
    const lastDigit = digits.substring(9, 10)
    return lastDigit ? `${formatted}-${lastDigit}` : formatted
  }
}
