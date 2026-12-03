import { isCtrlOrCommandKey, ACTION_KEYS, NUMBER_KEYS } from '@global'
import { stopEventBubbling } from '@utils'
import { type InputMask } from './input.interfaces'

export interface InputMaskInterface {}

export class InputMaskUtil {
  private formatter?: InputMaskFormatterInterface

  constructor(private component: InputMaskInterface) {}

  setFormatter(formatter: InputMaskFormatterInterface | undefined) {
    if (formatter) {
      this.formatter = formatter
    }
  }

  format(value: string | null) {
    return this.formatter?.format(value)
  }

  onInput(ev: InputEvent) {
    return this.formatter?.onInput(ev)
  }

  onKeydown(ev: KeyboardEvent) {
    return this.formatter?.onKeydown(ev)
  }
}

export interface InputMaskFormatterInterface {
  name: InputMask
  maxLength: number

  format(value: string | null): string | null

  onInput(ev: InputEvent): void

  onKeydown(ev: KeyboardEvent): void
}

export class InputMaskFormatter {}

/**
 * Base for masks that accept digits only and format them into fixed-size groups.
 */
export abstract class DigitMask implements InputMaskFormatterInterface {
  abstract name: InputMask
  abstract maxLength: number

  format(value: string | null): string | null {
    if (!value) return value
    return this.formatValue(value)
  }

  onInput(ev: InputEvent): void {
    const input = ev.target as HTMLInputElement | null
    if (!input) return
    const cursorStart = input.selectionStart ?? 0
    const cursorEnd = input.selectionEnd ?? 0
    const raw = this.normalize(input.value).substring(0, this.maxLength)
    input.value = this.formatValue(raw)
    if (cursorStart < raw.length) {
      input.setSelectionRange(cursorStart, cursorEnd)
    }
  }

  onKeydown(ev: KeyboardEvent): void {
    if (isCtrlOrCommandKey(ev)) return
    if (!this.isKeyAllowed(ev)) {
      stopEventBubbling(ev)
    }
  }

  protected isKeyAllowed(ev: KeyboardEvent): boolean {
    return [...NUMBER_KEYS, ...ACTION_KEYS].includes(ev.key)
  }

  protected digits(value: string): string {
    return value.replace(/\D/g, '')
  }

  protected normalize(value: string): string {
    return this.digits(value)
  }

  protected abstract formatValue(value: string): string
}

export function stripLeadingZero(digits: string): string {
  return digits.charAt(0) === '0' ? digits.substring(1) : digits
}

/**
 * Splits `value` into consecutive groups of `sizes` and joins the non-empty groups with `separators`.
 */
export function joinParts(value: string, sizes: number[], separators: string[]): string {
  const parts: string[] = []
  let start = 0
  for (const size of sizes) {
    parts.push(value.substring(start, start + size))
    start += size
  }
  return parts
    .filter(part => part.length > 0)
    .reduce((result, part, index) => (index === 0 ? part : `${result}${separators[index - 1]}${part}`), '')
}
