import { describe, test, expect, afterEach } from 'vitest'
import { checkIsWithinRange, DatepickerController } from '../datepicker.picker'

describe('dsDate', () => {
  describe('checkIsWithinRange', () => {
    test('accepts a historical date (before June 1894) with no min/max configured', () => {
      expect(checkIsWithinRange('1800-02-01', undefined, undefined, undefined, undefined, undefined)).toBe(true)
    })

    // Bug: https://github.com/helvetia-design/system/issues/381
    test('minYear takes precedence over min', () => {
      expect(checkIsWithinRange('2023-01-01', '2024-06-15', undefined, 2020, undefined, undefined)).toBe(true)
      expect(checkIsWithinRange('2019-12-31', '2024-06-15', undefined, 2020, undefined, undefined)).toBe(false)
    })

    test('ignores a malformed min or max', () => {
      expect(checkIsWithinRange('2000-01-01', '2024-06', '2024-07', undefined, undefined, undefined)).toBe(true)
    })

    test('minYear accepts its first day and rejects the day before', () => {
      expect(checkIsWithinRange('2020-01-01', undefined, undefined, 2020, undefined, undefined)).toBe(true)
      expect(checkIsWithinRange('2019-12-31', undefined, undefined, 2020, undefined, undefined)).toBe(false)
    })

    test('maxYear accepts its last day and rejects the day after', () => {
      expect(checkIsWithinRange('2030-12-31', undefined, undefined, undefined, 2030, undefined)).toBe(true)
      expect(checkIsWithinRange('2031-01-01', undefined, undefined, undefined, 2030, undefined)).toBe(false)
    })

    test('accepts a date equal to min and to max and rejects one outside', () => {
      expect(checkIsWithinRange('2024-06-15', '2024-06-15', '2024-06-20', undefined, undefined, undefined)).toBe(true)
      expect(checkIsWithinRange('2024-06-20', '2024-06-15', '2024-06-20', undefined, undefined, undefined)).toBe(true)
      expect(checkIsWithinRange('2024-06-14', '2024-06-15', '2024-06-20', undefined, undefined, undefined)).toBe(false)
      expect(checkIsWithinRange('2024-06-21', '2024-06-15', '2024-06-20', undefined, undefined, undefined)).toBe(false)
    })

    test('defers to allowedDates', () => {
      expect(checkIsWithinRange('2024-06-15', undefined, undefined, undefined, undefined, () => false)).toBe(false)
      expect(checkIsWithinRange('2024-06-15', undefined, undefined, undefined, undefined, () => true)).toBe(true)
    })

    test('passes the checked date to allowedDates', () => {
      const allowed = (iso: string) => iso !== '2024-06-15'
      expect(checkIsWithinRange('2024-06-15', undefined, undefined, undefined, undefined, allowed)).toBe(false)
      expect(checkIsWithinRange('2024-06-16', undefined, undefined, undefined, undefined, allowed)).toBe(true)
    })

    test('maxYear takes precedence over max', () => {
      expect(checkIsWithinRange('2026-01-01', undefined, '2024-06-15', undefined, 2030, undefined)).toBe(true)
      expect(checkIsWithinRange('2031-01-01', undefined, '2024-06-15', undefined, 2030, undefined)).toBe(false)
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
      overrides: Partial<ConstructorParameters<typeof DatepickerController>[0]> = {},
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
        defaultDate: undefined,
        allowedDates: undefined,
        initialValue,
        onSelect: iso => {
          selected = iso
        },
        onClose: () => {},
        ...overrides,
      })

      return {
        popupHostEl,
        getSelected: () => selected,
        airDatepicker: () => (controller as any).airDatepicker,
      }
    }

    // Bug: https://github.com/helvetia-design/system/issues/2209
    test('selecting a date before June 1894 does not shift it by a day', async () => {
      const { getSelected, airDatepicker } = setup()

      await airDatepicker().selectDate(new Date(1800, 1, 1))

      expect(getSelected()).toBe('1800-02-01')
    })

    test('selecting a modern date resolves to the correct ISO value', async () => {
      const { getSelected, airDatepicker } = setup()

      await airDatepicker().selectDate(new Date(2024, 0, 15))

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

    const frames = async (n = 4) => {
      for (let i = 0; i < n; i++) await new Promise(resolve => requestAnimationFrame(() => resolve(null)))
    }

    const activeCells = (popupHostEl: HTMLElement) =>
      Array.from(popupHostEl.querySelectorAll<HTMLElement>('.air-datepicker-cell.-day-')).filter(c => c.tabIndex === 0)

    const cellIso = (c: HTMLElement) =>
      `${c.dataset['year']}-${String(Number(c.dataset['month']) + 1).padStart(2, '0')}-${String(Number(c.dataset['date'])).padStart(2, '0')}`

    const focusedEl = (popupHostEl: HTMLElement) => (popupHostEl.getRootNode() as ShadowRoot).activeElement

    async function pressOnFocused(popupHostEl: HTMLElement, key: string) {
      const focused = activeCells(popupHostEl)[0]!
      focused.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
      await frames()
    }

    // Bug: https://github.com/helvetia-design/system/issues/381
    test('arrow keys across a month boundary keep focus and tabindex on the target date and continue from it', async () => {
      const { popupHostEl } = setup('2026-01-15')
      controller.open()
      await frames()
      expect(cellIso(activeCells(popupHostEl)[0]!)).toBe('2026-01-15')

      await pressOnFocused(popupHostEl, 'PageDown')
      let cells = activeCells(popupHostEl)
      expect(cells).toHaveLength(1)
      expect(cellIso(cells[0]!)).toBe('2026-02-15')
      expect(focusedEl(popupHostEl)).toBe(cells[0])

      await pressOnFocused(popupHostEl, 'ArrowRight')
      cells = activeCells(popupHostEl)
      expect(cellIso(cells[0]!)).toBe('2026-02-16')
      expect(focusedEl(popupHostEl)).toBe(cells[0])
    })

    test('ArrowLeft from the first of a month lands on the last day of the previous month', async () => {
      const { popupHostEl } = setup('2026-02-01')
      controller.open()
      await frames()
      await pressOnFocused(popupHostEl, 'ArrowLeft')
      const cells = activeCells(popupHostEl)
      expect(cellIso(cells[0]!)).toBe('2026-01-31')
      expect(focusedEl(popupHostEl)).toBe(cells[0])
    })

    test('ArrowDown across a month boundary lands on the date 7 days later', async () => {
      const { popupHostEl } = setup('2026-01-28')
      controller.open()
      await frames()
      await pressOnFocused(popupHostEl, 'ArrowDown')
      const cells = activeCells(popupHostEl)
      expect(cellIso(cells[0]!)).toBe('2026-02-04')
      expect(focusedEl(popupHostEl)).toBe(cells[0])
    })

    // Bug: https://github.com/helvetia-design/system/issues/381
    test.each([
      ['2026-01-31', 'PageDown', '2026-02-28'],
      ['2028-01-31', 'PageDown', '2028-02-29'],
      ['2026-03-31', 'PageUp', '2026-02-28'],
      ['2028-03-31', 'PageUp', '2028-02-29'],
    ])('%s + %s clamps to the last day of the neighbouring month (%s)', async (start, key, expected) => {
      const { popupHostEl } = setup(start)
      controller.open()
      await frames()
      await pressOnFocused(popupHostEl, key)
      expect(cellIso(activeCells(popupHostEl)[0]!)).toBe(expected)
    })

    // Bug: https://github.com/helvetia-design/system/issues/381
    test('a malformed min or max is ignored by the calendar', () => {
      const { airDatepicker } = setup(null, undefined, { min: '2024-06', max: '2024-07' })
      expect(airDatepicker().opts.minDate).toBeFalsy()
      expect(airDatepicker().opts.maxDate).toBeFalsy()
    })

    // Bug: https://github.com/helvetia-design/system/issues/381
    test('updateAllowedDates re-renders disabled cells', () => {
      const { popupHostEl } = setup('2026-01-15')
      const disabled = () => popupHostEl.querySelectorAll('.air-datepicker-cell.-day-.-disabled-').length
      expect(disabled()).toBe(0)

      controller.updateAllowedDates(iso => iso !== '2026-01-20')

      expect(disabled()).toBe(1)
    })

    test('updateAllowedDates does not move focus from outside into the calendar', async () => {
      setup('2026-01-15')
      const outside = document.createElement('input')
      document.body.appendChild(outside)
      outside.focus()

      controller.updateAllowedDates(iso => iso !== '2026-01-20')
      await frames()

      expect(document.activeElement).toBe(outside)
      outside.remove()
    })

    test('updateAllowedDates keeps focus on the active grid cell', async () => {
      const { popupHostEl } = setup('2026-01-15')
      controller.open()
      await frames()
      await pressOnFocused(popupHostEl, 'ArrowRight')

      controller.updateAllowedDates(iso => iso !== '2026-01-20')
      await frames()

      const cells = activeCells(popupHostEl)
      expect(cellIso(cells[0]!)).toBe('2026-01-16')
      expect(focusedEl(popupHostEl)).toBe(cells[0])
    })

    test('the next month button keeps focus after the nav was re-rendered by updateAllowedDates', async () => {
      const { popupHostEl } = setup('2026-01-15')
      controller.updateAllowedDates(() => true)
      await frames()
      const next = host.shadowRoot!.querySelector<HTMLButtonElement>('[data-action="next"] button')!
      next.focus()

      next.click()
      await frames()

      expect(focusedEl(popupHostEl)).toBe(host.shadowRoot!.querySelector('[data-action="next"] button'))
    })

    // Bug: https://github.com/helvetia-design/system/issues/381
    test('updateDefaultDate moves the view when no value is selected', () => {
      const { airDatepicker } = setup()
      controller.updateDefaultDate('2031-05-10')
      expect((airDatepicker().viewDate as Date).getFullYear()).toBe(2031)
      expect((airDatepicker().viewDate as Date).getMonth()).toBe(4)
    })

    test('updateDefaultDate keeps the view on the selected value', () => {
      const { airDatepicker } = setup('2026-01-15')
      controller.updateDefaultDate('2031-05-10')
      expect((airDatepicker().viewDate as Date).getFullYear()).toBe(2026)
    })

    test('updateDefaultDate(undefined) leaves the view unchanged', () => {
      const { airDatepicker } = setup(null, undefined, { defaultDate: '2031-05-10' })
      controller.updateDefaultDate(undefined)
      expect((airDatepicker().viewDate as Date).getFullYear()).toBe(2031)
    })

    // Bug: https://github.com/helvetia-design/system/issues/381
    test('updateLocale translates the calendar title screen reader text and nav labels', () => {
      const { popupHostEl } = setup('2026-01-15')
      controller.updateLocale('en', 'CH')
      expect(popupHostEl.querySelector('.air-datepicker-nav--title .sr-only')?.textContent).toBe('Switch to year view')
      expect(host.shadowRoot?.querySelector('[data-action="prev"] button')?.getAttribute('aria-label')).toBe(
        'Previous month',
      )
    })

    test('updateLocale translates the months view title screen reader text', () => {
      const { popupHostEl, airDatepicker } = setup('2026-01-15')
      controller.updateLocale('en', 'CH')
      airDatepicker().setCurrentView('months')
      expect(popupHostEl.querySelector('.air-datepicker-nav--title .sr-only')?.textContent).toBe('Switch to year view')
    })

    // Bug: https://github.com/helvetia-design/system/issues/2209
    test('syncFromValue navigates the calendar view to the new value, even across a year boundary', () => {
      const { airDatepicker } = setup('2024-01-01')

      controller.syncFromValue('2025-01-01')

      const viewDate = airDatepicker().viewDate as Date
      expect(viewDate.getFullYear()).toBe(2025)
      expect(viewDate.getMonth()).toBe(0)
    })
  })
})
