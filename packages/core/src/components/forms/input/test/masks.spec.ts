import { InputMaskUtil } from '../input.mask'
import { BasicContractNumber } from '../masks/basic-contract-number'
import { BeEnterpriseNumber } from '../masks/be-enterprise-number'
import { BeIBAN } from '../masks/be-iban'
import { ClaimNumber } from '../masks/claim-number'
import { ContractNumber } from '../masks/contract-number'
import { OfferNumber } from '../masks/offer-number'
import { VehicleRegistrationNumber } from '../masks/vehicle-registration-number'

const inputEvent = (value: string) => {
  const target = document.createElement('input')
  target.value = value
  return { ev: { target } as unknown as InputEvent, target }
}

describe('VehicleRegistrationNumber', () => {
  const formatter = new VehicleRegistrationNumber()

  describe('format', () => {
    test('full entry', () => {
      expect(formatter.format('123456789')).toStrictEqual('123.456.789')
    })
    test('empty', () => {
      expect(formatter.format('')).toStrictEqual('')
    })
    test('partial 2 characters', () => {
      expect(formatter.format('73')).toStrictEqual('73')
    })
    test('partial 3 characters', () => {
      expect(formatter.format('730')).toStrictEqual('730')
    })
    test('partial 4 characters', () => {
      expect(formatter.format('7303')).toStrictEqual('730.3')
    })
    test('partial 9 characters', () => {
      expect(formatter.format('123456789')).toStrictEqual('123.456.789')
    })
    test('partial 12 characters', () => {
      expect(formatter.format('123456789012')).toStrictEqual('123.456.789.012')
    })
    test('partial 13 characters', () => {
      expect(formatter.format('1234567890123')).toStrictEqual('123.456.789.012')
    })
  })
})

describe('ClaimNumber', () => {
  const formatter = new ClaimNumber()

  describe('format', () => {
    test('full entry', () => {
      expect(formatter.format('73001217169')).toStrictEqual('73/001217/16.9')
    })
    test('empty', () => {
      expect(formatter.format('')).toStrictEqual('')
    })
    test('partial 2 characters', () => {
      expect(formatter.format('73')).toStrictEqual('73')
    })
    test('partial 3 characters', () => {
      expect(formatter.format('730')).toStrictEqual('73/0')
    })
    test('partial 9 characters', () => {
      expect(formatter.format('730012171')).toStrictEqual('73/001217/1')
    })
    test('partial 12 characters', () => {
      expect(formatter.format('730012171699')).toStrictEqual('73/001217/16.9')
    })
    test('claim number with X postfix uppercase', () => {
      expect(formatter.format('7300772816X')).toStrictEqual('73/007728/16.X')
    })
    test('claim number with x postfix lowercase', () => {
      expect(formatter.format('7300772816x')).toStrictEqual('73/007728/16.X')
    })
  })
})

describe('OfferNumber', () => {
  const formatter = new OfferNumber()

  describe('format', () => {
    test('full entry', () => {
      expect(formatter.format('987654321')).toStrictEqual('98/7.654.321')
    })
    test('empty', () => {
      expect(formatter.format('')).toStrictEqual('')
    })
    test('3 characters', () => {
      expect(formatter.format('987')).toStrictEqual('98/7')
    })
    test('4 characters', () => {
      expect(formatter.format('9876')).toStrictEqual('98/7.6')
    })
    test('6 characters', () => {
      expect(formatter.format('987654')).toStrictEqual('98/7.654')
    })
    test('7 characters', () => {
      expect(formatter.format('9876543')).toStrictEqual('98/7.654.3')
    })
    test('10 characters truncates to 9', () => {
      expect(formatter.format('9876543219')).toStrictEqual('98/7.654.321')
    })
  })
})

describe('ContractNumber', () => {
  const formatter = new ContractNumber()

  describe('format', () => {
    test('full entry', () => {
      expect(formatter.format('9087654321')).toStrictEqual('90/8.765.432-1')
    })
    test('empty', () => {
      expect(formatter.format('')).toStrictEqual('')
    })
    test('9 characters', () => {
      expect(formatter.format('987654327')).toStrictEqual('98/7.654.327')
    })
    test('11 characters truncates to 10', () => {
      expect(formatter.format('90876543278')).toStrictEqual('90/8.765.432-7')
    })
  })
})

describe('BeEnterpriseNumber', () => {
  const formatter = new BeEnterpriseNumber()

  describe('format', () => {
    test('full entry', () => {
      expect(formatter.format('1234567890')).toStrictEqual('1234.567.890')
    })
    test('empty', () => {
      expect(formatter.format('')).toStrictEqual('')
    })
    test('leading zeros preserved', () => {
      expect(formatter.format('0123321123')).toStrictEqual('0123.321.123')
    })
    test('9 characters', () => {
      expect(formatter.format('987654327')).toStrictEqual('9876.543.27')
    })
    test('11 characters truncates to 10', () => {
      expect(formatter.format('90876543278')).toStrictEqual('9087.654.327')
    })
  })
})

describe('BeIBAN', () => {
  const formatter = new BeIBAN()

  describe('format', () => {
    test('full entry', () => {
      expect(formatter.format('68539007547034')).toStrictEqual('BE68 5390 0754 7034')
    })
    test('empty', () => {
      expect(formatter.format('')).toStrictEqual('')
    })
    test('2 characters', () => {
      expect(formatter.format('12')).toStrictEqual('BE12')
    })
    test('4 characters', () => {
      expect(formatter.format('1234')).toStrictEqual('BE12 34')
    })
    test('8 characters', () => {
      expect(formatter.format('12345678')).toStrictEqual('BE12 3456 78')
    })
    test('12 characters', () => {
      expect(formatter.format('123456789012')).toStrictEqual('BE12 3456 7890 12')
    })
    test('15 characters truncates to 14', () => {
      expect(formatter.format('11234567890123')).toStrictEqual('BE11 2345 6789 0123')
    })
  })
})

describe('BasicContractNumber', () => {
  const formatter = new BasicContractNumber()

  describe('format', () => {
    test('full entry', () => {
      expect(formatter.format('987654321')).toStrictEqual('98/7.654.321')
    })
    test('empty', () => {
      expect(formatter.format('')).toStrictEqual('')
    })
  })
})

describe.each([
  { name: 'BasicContractNumber', mask: new BasicContractNumber(), nonDigitOnly: '/', input: '987', expected: '98/7' },
  { name: 'BeEnterpriseNumber', mask: new BeEnterpriseNumber(), nonDigitOnly: '.', input: '1234', expected: '1234' },
  { name: 'BeIBAN', mask: new BeIBAN(), nonDigitOnly: 'BE', input: '1234', expected: 'BE12 34' },
  { name: 'ClaimNumber', mask: new ClaimNumber(), nonDigitOnly: ' ', input: '730', expected: '73/0' },
  { name: 'ContractNumber', mask: new ContractNumber(), nonDigitOnly: '/', input: '987', expected: '98/7' },
  { name: 'OfferNumber', mask: new OfferNumber(), nonDigitOnly: '/', input: '987', expected: '98/7' },
  {
    name: 'VehicleRegistrationNumber',
    mask: new VehicleRegistrationNumber(),
    nonDigitOnly: '.',
    input: '1234',
    expected: '123.4',
  },
])('$name empty and non-digit input', ({ mask, nonDigitOnly, input, expected }) => {
  test('empty value', () => {
    const { ev, target } = inputEvent('')
    mask.onInput(ev)
    expect(target.value).toStrictEqual('')
  })
  test('non-digit only value', () => {
    const { ev, target } = inputEvent(nonDigitOnly)
    mask.onInput(ev)
    expect(target.value).toStrictEqual('')
  })
  test('format with non-digit only value', () => {
    expect(mask.format(nonDigitOnly)).toStrictEqual('')
  })
  test('non-empty value', () => {
    const { ev, target } = inputEvent(input)
    mask.onInput(ev)
    expect(target.value).toStrictEqual(expected)
  })
})

describe.each([
  { name: 'BasicContractNumber', mask: new BasicContractNumber(), long: '98/7.654.321' },
  { name: 'ContractNumber', mask: new ContractNumber(), long: '98/7.654.321-9' },
])('$name onInput leading zero', ({ mask, long }) => {
  test('single zero', () => {
    const { ev, target } = inputEvent('0')
    mask.onInput(ev)
    expect(target.value).toStrictEqual('')
  })
  test('strips the zero before the digits that follow', () => {
    const { ev, target } = inputEvent('0987')
    mask.onInput(ev)
    expect(target.value).toStrictEqual('98/7')
  })
  test('strips the zero before cutting at the max length', () => {
    const { ev, target } = inputEvent('098765432198')
    mask.onInput(ev)
    expect(target.value).toStrictEqual(long)
  })
})

describe('ClaimNumber onInput', () => {
  test('keeps a trailing x and uppercases it', () => {
    const { ev, target } = inputEvent('7300121716x')
    new ClaimNumber().onInput(ev)
    expect(target.value).toStrictEqual('73/001217/16.X')
  })
  test('strips other letters', () => {
    const { ev, target } = inputEvent('73a0')
    new ClaimNumber().onInput(ev)
    expect(target.value).toStrictEqual('73/0')
  })
})

const keydown = (mask: { onKeydown(ev: KeyboardEvent): void }, init: KeyboardEventInit, value = '') => {
  const target = document.createElement('input')
  target.value = value
  const ev = new KeyboardEvent('keydown', { cancelable: true, ...init })
  const stopPropagation = vi.spyOn(ev, 'stopPropagation')
  target.addEventListener('keydown', mask.onKeydown.bind(mask))
  target.dispatchEvent(ev)
  return { ev, stopPropagation }
}

describe('DigitMask onKeydown', () => {
  const mask = new OfferNumber()

  test('stops a letter key', () => {
    const { ev, stopPropagation } = keydown(mask, { key: 'a' })
    expect(stopPropagation).toHaveBeenCalled()
    expect(ev.defaultPrevented).toBe(true)
  })
  test.each(['1', 'Backspace'])('lets %s through', key => {
    const { ev, stopPropagation } = keydown(mask, { key })
    expect(stopPropagation).not.toHaveBeenCalled()
    expect(ev.defaultPrevented).toBe(false)
  })
  test('lets Ctrl+V through', () => {
    const { ev, stopPropagation } = keydown(mask, { key: 'v', ctrlKey: true })
    expect(stopPropagation).not.toHaveBeenCalled()
    expect(ev.defaultPrevented).toBe(false)
  })
})

describe('ClaimNumber onKeydown', () => {
  const mask = new ClaimNumber()

  test('accepts X as the last character', () => {
    expect(keydown(mask, { key: 'X' }, '7300772816').stopPropagation).not.toHaveBeenCalled()
    expect(keydown(mask, { key: 'x' }, '7300772816').stopPropagation).not.toHaveBeenCalled()
  })
  test('rejects X before the last position', () => {
    expect(keydown(mask, { key: 'X' }, '73').stopPropagation).toHaveBeenCalled()
    expect(keydown(mask, { key: 'X' }, '730077281').stopPropagation).toHaveBeenCalled()
  })
  test('rejects other letters', () => {
    expect(keydown(mask, { key: 'a' }, '7300772816').stopPropagation).toHaveBeenCalled()
  })
})

describe('DigitMask onInput cursor', () => {
  test('keeps the cursor when editing in the middle of the value', () => {
    const { ev, target } = inputEvent('123456789')
    target.setSelectionRange(2, 2)
    new OfferNumber().onInput(ev)
    expect(target.value).toStrictEqual('12/3.456.789')
    expect(target.selectionStart).toBe(2)
  })
})

describe.each([
  { name: 'BasicContractNumber', mask: new BasicContractNumber() },
  { name: 'BeEnterpriseNumber', mask: new BeEnterpriseNumber() },
  { name: 'BeIBAN', mask: new BeIBAN() },
  { name: 'ClaimNumber', mask: new ClaimNumber() },
  { name: 'ContractNumber', mask: new ContractNumber() },
  { name: 'OfferNumber', mask: new OfferNumber() },
  { name: 'VehicleRegistrationNumber', mask: new VehicleRegistrationNumber() },
])('$name onKeydown', ({ mask }) => {
  const keydown = (key: string) => {
    const target = document.createElement('input')
    const ev = new KeyboardEvent('keydown', { key, cancelable: true, bubbles: true })
    Object.defineProperty(ev, 'target', { value: target })
    mask.onKeydown(ev)
    return ev
  }

  test('blocks a letter', () => {
    expect(keydown('a').defaultPrevented).toBe(true)
  })
  test('allows a digit', () => {
    expect(keydown('1').defaultPrevented).toBe(false)
  })
  test('allows Backspace', () => {
    expect(keydown('Backspace').defaultPrevented).toBe(false)
  })
})

describe('InputMaskUtil', () => {
  test('stops formatting after the formatter is removed', () => {
    const util = new InputMaskUtil({})
    util.setFormatter(new ContractNumber())
    util.setFormatter(undefined)
    const { ev, target } = inputEvent('123')
    util.onInput(ev)
    expect(target.value).toStrictEqual('123')
    expect(util.format('123')).toBeUndefined()
  })
})
