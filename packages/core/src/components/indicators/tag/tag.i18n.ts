import { I18n } from '../../../interfaces'

interface I18nTag {
  remove: string
}

export const i18nTag: I18n<I18nTag> = {
  de: { remove: '{text} entfernen' },
  en: { remove: 'Remove {text}' },
  fr: { remove: 'Supprimer {text}' },
  it: { remove: 'Rimuovi {text}' },
  nl: { remove: '{text} verwijderen' },
  es: { remove: 'Eliminar {text}' },
  pl: { remove: 'Usuń {text}' },
  pt: { remove: 'Remover {text}' },
  sv: { remove: 'Ta bort {text}' },
  fi: { remove: 'Poista {text}' },
}
