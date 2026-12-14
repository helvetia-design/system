import { DigitMask, joinParts } from '../input.mask'
import { InputMask } from '../input.interfaces'

const NON_CLAIM_CHARS = /[^\dXx]/g

export class ClaimNumber extends DigitMask {
  name: InputMask = 'claim-number'
  maxLength = 11

  protected override isKeyAllowed(ev: KeyboardEvent): boolean {
    const input = ev.target as HTMLInputElement | null
    const rawLength = input?.value.replace(NON_CLAIM_CHARS, '').length ?? 0
    const isXAllowed = (ev.key === 'X' || ev.key === 'x') && rawLength >= this.maxLength - 1
    return isXAllowed || super.isKeyAllowed(ev)
  }

  protected override normalize(value: string): string {
    return value.replace(NON_CLAIM_CHARS, '')
  }

  protected formatValue(value: string): string {
    return joinParts(value.trim().toUpperCase(), [2, 6, 2, 1], ['/', '/', '.'])
  }
}
