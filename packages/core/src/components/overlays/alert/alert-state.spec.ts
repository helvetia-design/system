import { describe, expect, it } from 'vitest'
import { alertState, alertStateIcon } from './alert-state'
import { i18nDsAlertState } from './alert-state.i18n'

describe('alertState', () => {
  it('maps primary to info and leaves unset undefined', () => {
    expect(alertState('primary')).toBe('info')
    expect(alertState('danger')).toBe('danger')
    expect(alertState(undefined)).toBeUndefined()
  })

  it('maps each state to its shape icon, defaulting to info-circle', () => {
    expect(alertStateIcon('info')).toBe('info-circle')
    expect(alertStateIcon('success')).toBe('check-circle')
    expect(alertStateIcon('warning')).toBe('alert-triangle')
    expect(alertStateIcon('danger')).toBe('alert-octagon')
    expect(alertStateIcon(undefined)).toBe('info-circle')
    expect(alertStateIcon('primary')).toBe('info-circle')
  })
})

describe('i18nDsAlertState', () => {
  const languages = ['de', 'en', 'fr', 'it', 'nl', 'es', 'pl', 'pt', 'sv', 'fi'] as const
  it('has the four state words in every language', () => {
    for (const lang of languages) {
      for (const state of ['info', 'success', 'warning', 'danger'] as const) {
        expect(i18nDsAlertState[lang][state], `${lang}.${state}`).toBeTruthy()
      }
    }
    expect(i18nDsAlertState.de.danger).toBe('Fehler')
    expect(i18nDsAlertState.fr.success).toBe('Succès')
  })
})
