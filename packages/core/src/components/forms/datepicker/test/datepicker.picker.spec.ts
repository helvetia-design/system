import { describe, test, expect, afterEach, vi } from 'vitest'
import { checkIsWithinRange, DatepickerController } from '../datepicker.picker'

describe('dsDate', () => {
  describe('checkIsWithinRange', () => {
    test('accepts a historical date (before June 1894) with no min/max configured', () => {
      expect(checkIsWithinRange('1800-02-01', undefined, undefined, undefined, undefined, undefined)).toBe(true)
    })
  })

  describe('DatepickerController', () => {
    let host: HTMLDivElement
    let controller: DatepickerController

    afterEach(() => {
      controller?.destroy()
      host?.remove()
    })

    function setup(
      initialValue: string | null = null,
      prefillHost?: (popupHostEl: HTMLDivElement) => void,
      defaultDate?: string,
    ) {
      host = document.createElement('div')
      document.body.appendChild(host)
      const shadowRoot = host.attachShadow({ mode: 'open' })
      const popupHostEl = document.createElement('div')
      shadowRoot.appendChild(popupHostEl)
      prefillHost?.(popupHostEl)

      let selected: string | null | undefined
      controller = new DatepickerController({
        popupHostEl,
        shadowRoot,
        language: 'de',
        region: 'CH',
        min: undefined,
        max: undefined,
        minYear: undefined,
        maxYear: undefined,
        defaultDate,
        allowedDates: undefined,
        initialValue,
        onSelect: iso => {
          selected = iso
        },
        onClose: () => {},
      })

      return {
        popupHostEl,
        getSelected: () => selected,
        clickDay: (year: number, monthIndex: number, day: number) => {
          const cell = popupHostEl.querySelector<HTMLElement>(
            `.air-datepicker-cell.-day-[data-year="${year}"][data-month="${monthIndex}"][data-date="${day}"]`,
          )
          if (!cell) throw new Error(`No day cell for ${year}-${monthIndex + 1}-${day}`)
          cell.click()
          return vi.waitFor(() => expect(selected).toBeDefined())
        },
        shownMonth: () => {
          const cell = popupHostEl.querySelector<HTMLElement>('.air-datepicker-cell.-day-:not(.-other-month-)')
          return { year: Number(cell?.dataset['year']), monthIndex: Number(cell?.dataset['month']) }
        },
      }
    }

    // Bug: https://github.com/helvetia-design/system/issues/2209
    test('selecting a date before June 1894 does not shift it by a day', async () => {
      const { getSelected, clickDay } = setup(null, undefined, '1800-02-01')

      await clickDay(1800, 1, 1)

      expect(getSelected()).toBe('1800-02-01')
    })

    test('selecting a modern date resolves to the correct ISO value', async () => {
      const { getSelected, clickDay } = setup(null, undefined, '2024-01-01')

      await clickDay(2024, 0, 15)

      expect(getSelected()).toBe('2024-01-15')
    })

    // Bug: https://github.com/helvetia-design/system/issues/328
    test('replaces server-rendered calendar markup in the host instead of appending a second calendar', () => {
      const stale = document.createElement('div')
      stale.className = 'air-datepicker'
      const { popupHostEl } = setup(null, el => el.append(stale, document.createElement('div'), 'text'))

      expect(popupHostEl.childNodes).toHaveLength(1)
      expect(popupHostEl.firstElementChild).not.toBe(stale)
      expect(popupHostEl.firstElementChild?.classList.contains('air-datepicker')).toBe(true)
    })

    test('labels day cells in the language set by updateLocale', () => {
      const { popupHostEl } = setup('2024-01-15')
      const dayLabel = () =>
        popupHostEl
          .querySelector('.air-datepicker-cell.-day-[data-year="2024"][data-month="0"][data-date="15"]')
          ?.getAttribute('aria-label')

      expect(dayLabel()).toBe('Montag, 15. Januar 2024')

      controller.updateLocale('fr', 'CH')

      expect(dayLabel()).toBe('lundi 15 janvier 2024')
    })

    // Bug: https://github.com/helvetia-design/system/issues/2209
    test('syncFromValue navigates the calendar view to the new value, even across a year boundary', () => {
      const { shownMonth } = setup('2024-01-01')

      controller.syncFromValue('2025-01-01')

      expect(shownMonth()).toEqual({ year: 2025, monthIndex: 0 })
    })
  })
})
