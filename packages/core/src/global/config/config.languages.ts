import type { DsLanguage } from './config.types'

const LANGUAGE_FLAGS: Record<DsLanguage, true> = {
  de: true,
  fr: true,
  it: true,
  en: true,
  es: true,
  nl: true,
  pl: true,
  pt: true,
  sv: true,
  fi: true,
}

export const DS_LANGUAGES = Object.keys(LANGUAGE_FLAGS) as DsLanguage[]

export const isDsLanguage = (value: string): value is DsLanguage =>
  Object.prototype.hasOwnProperty.call(LANGUAGE_FLAGS, value)
