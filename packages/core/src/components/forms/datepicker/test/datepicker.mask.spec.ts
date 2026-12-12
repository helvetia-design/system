import { describe, test, expect, afterEach } from 'vitest'
import { createDatepickerMask, DatepickerMask, DateDisplayFormat, isoToDisplay } from '../datepicker.mask'

function typeInto(inputEl: HTMLInputElement, text: string) {
  inputEl.value = text
  inputEl.setSelectionRange(text.length, text.length)
  inputEl.dispatchEvent(new Event('input', { bubbles: true }))
}

describe('dsDate', () => {
  describe('isoToDisplay', () => {
    test('formats a historical date (before the June 1894 timezone standardization) unchanged', () => {
      expect(isoToDisplay('1800-02-01', 'dd.MM.yyyy')).toBe('01.02.1800')
    })

    test('formats a modern date unchanged', () => {
      expect(isoToDisplay('2024-01-01', 'dd.MM.yyyy')).toBe('01.01.2024')
    })
  })

  describe('DatepickerMask', () => {
    let inputEl: HTMLInputElement
    let mask: DatepickerMask

    afterEach(() => {
      mask?.destroy()
      inputEl?.remove()
    })

    function setup(format: DateDisplayFormat = 'dd.MM.yyyy') {
      inputEl = document.createElement('input')
      document.body.appendChild(inputEl)
      mask = createDatepickerMask({
        inputEl,
        format,
        initialValue: null,
        onAccept: () => {},
        onComplete: () => {},
      })
      return mask
    }

    test('round-trips a historical date (before June 1894) through syncFromISO without shifting it', () => {
      setup()
      mask.syncFromISO('1800-02-01')
      expect(inputEl.value).toBe('01.02.1800')
    })

    test('round-trips a modern date through syncFromISO', () => {
      setup()
      mask.syncFromISO('2024-01-01')
      expect(inputEl.value).toBe('01.01.2024')
    })

    test('rejects a calendar-invalid date (30 February) instead of rolling it over to March', () => {
      setup()
      // IMask's own round-trip validation (format(parse(str)) === str) rejects this,
      // even though our custom `parse` performs no calendar validation itself.
      typeInto(inputEl, '30.02.2026')

      expect(mask.getISO()).toBeNull()
    })

    test('does not fire onComplete for a calendar-invalid date', () => {
      const completed: string[] = []
      inputEl = document.createElement('input')
      document.body.appendChild(inputEl)
      mask = createDatepickerMask({
        inputEl,
        format: 'dd.MM.yyyy',
        initialValue: null,
        onAccept: () => {},
        onComplete: iso => completed.push(iso),
      })

      typeInto(inputEl, '30.02.2026')

      expect(completed).toEqual([])
    })

    describe('divider key', () => {
      function pressDivider(value: string, key = '.') {
        inputEl.value = value
        inputEl.dispatchEvent(new Event('input', { bubbles: true }))
        inputEl.setSelectionRange(value.length, value.length)
        const ev = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
        inputEl.dispatchEvent(ev)
        return ev
      }

      describe.each([
        { format: 'dd.MM.yyyy' as const, d: '.' },
        { format: 'dd/MM/yyyy' as const, d: '/' },
      ])('$format', ({ format, d }) => {
        test('pads a single-digit day and moves the caret behind the divider', () => {
          setup(format)

          const ev = pressDivider('3', d)

          expect(ev.defaultPrevented).toBe(true)
          expect(inputEl.value).toBe(`03${d}`)
          expect(inputEl.selectionStart).toBe(3)
        })

        test('pads a single-digit month and moves the caret behind the divider', () => {
          setup(format)

          const ev = pressDivider(`03${d}1`, d)

          expect(ev.defaultPrevented).toBe(true)
          expect(inputEl.value).toBe(`03${d}01${d}`)
          expect(inputEl.selectionStart).toBe(6)
        })
      })

      test('leaves the value alone for a key that is not the divider', () => {
        setup()

        const ev = pressDivider('3', ',')

        expect(ev.defaultPrevented).toBe(false)
        expect(inputEl.value).toBe('3')
      })

      test('leaves a complete day alone when the divider is typed', () => {
        setup()

        const ev = pressDivider('13')

        expect(ev.defaultPrevented).toBe(false)
        expect(inputEl.value).toBe('13')
      })
    })

    describe('clearIfIncomplete', () => {
      test('clears a partial date', () => {
        setup()
        inputEl.value = '13.07.'
        inputEl.dispatchEvent(new Event('input', { bubbles: true }))

        mask.clearIfIncomplete()

        expect(inputEl.value).toBe('')
      })

      test('keeps a complete date', () => {
        setup()
        mask.syncFromISO('2026-07-13')

        mask.clearIfIncomplete()

        expect(inputEl.value).toBe('13.07.2026')
      })

      test('expands a short year instead of clearing it', () => {
        setup()
        inputEl.value = '13.07.26'
        inputEl.dispatchEvent(new Event('input', { bubbles: true }))

        mask.clearIfIncomplete()

        expect(inputEl.value).toBe('13.07.2026')
      })
    })

    describe('onComplete', () => {
      let completed: string[]

      function setupWithInitialValue(initialValue: string | null) {
        completed = []
        inputEl = document.createElement('input')
        document.body.appendChild(inputEl)
        mask = createDatepickerMask({
          inputEl,
          format: 'dd.MM.yyyy',
          initialValue,
          onAccept: () => {},
          onComplete: iso => completed.push(iso),
        })
      }

      test('does not fire for an initial value', () => {
        setupWithInitialValue('2024-01-01')
        expect(inputEl.value).toBe('01.01.2024')
        expect(completed).toEqual([])
      })

      test('does not fire for syncFromISO', () => {
        setupWithInitialValue(null)
        mask.syncFromISO('2024-01-01')
        expect(inputEl.value).toBe('01.01.2024')
        expect(completed).toEqual([])
      })

      test('does not fire for a format change', () => {
        setupWithInitialValue('2024-01-01')
        mask.updateFormat('dd/MM/yyyy')
        expect(inputEl.value).toBe('01/01/2024')
        expect(completed).toEqual([])
      })

      test('fires once for a typed complete date', () => {
        setupWithInitialValue(null)
        typeInto(inputEl, '01.01.2024')
        expect(completed).toEqual(['2024-01-01'])
      })

      test('fires once when a short date is expanded', () => {
        setupWithInitialValue(null)
        typeInto(inputEl, '01.01.24')
        expect(mask.expandShortInput()).toBe(true)
        expect(completed).toEqual(['2024-01-01'])
      })
    })
  })

  describe('short year shorthand', () => {
    let inputEl: HTMLInputElement
    let mask: DatepickerMask

    afterEach(() => {
      mask?.destroy()
      inputEl?.remove()
    })

    function setup() {
      inputEl = document.createElement('input')
      document.body.appendChild(inputEl)
      mask = createDatepickerMask({
        inputEl,
        format: 'dd.MM.yyyy',
        initialValue: null,
        onAccept: () => {},
        onComplete: () => {},
      })
      return mask
    }

    // 00–49 is deliberately expanded to 2000–2049, so "26" is a valid shorthand for 2026.
    test('expandShortInput expands a two-digit year 00–49 to 20xx', () => {
      setup()
      inputEl.value = '01.01.26'

      expect(mask.expandShortInput()).toBe(true)
      expect(inputEl.value).toBe('01.01.2026')
    })

    // 50–99 is deliberately expanded to 1950–1999, so "76" resolves to 1976, not 2076.
    test('expandShortInput expands a two-digit year 50–99 to 19xx', () => {
      setup()
      inputEl.value = '01.01.76'

      expect(mask.expandShortInput()).toBe(true)
      expect(inputEl.value).toBe('01.01.1976')
    })

    test.each([
      ['01.01.49', '01.01.2049'],
      ['01.01.50', '01.01.1950'],
      ['01.01.00', '01.01.2000'],
    ])('expandShortInput expands %s at the year pivot to %s', (input, expected) => {
      setup()
      inputEl.value = input

      expect(mask.expandShortInput()).toBe(true)
      expect(inputEl.value).toBe(expected)
    })

    test.each(['31.02.26', '01.01.202'])('expandShortInput rejects %s and leaves the input untouched', input => {
      setup()
      inputEl.value = input

      expect(mask.expandShortInput()).toBe(false)
      expect(inputEl.value).toBe(input)
    })

    test('expandShortInput leaves a full four-digit year untouched', () => {
      setup()
      inputEl.value = '01.01.2026'

      expect(mask.expandShortInput()).toBe(true)
      expect(inputEl.value).toBe('01.01.2026')
    })
  })
})
