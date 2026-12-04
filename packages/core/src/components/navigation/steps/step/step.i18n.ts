import { I18n } from '../../../../interfaces'

interface I18nDsStep {
  completed: string
  error: string
}

export const i18nDsStep: I18n<I18nDsStep> = {
  de: {
    completed: 'abgeschlossen',
    error: 'hat einen Fehler',
  },
  en: {
    completed: 'completed',
    error: 'has error',
  },
  fr: {
    completed: 'terminé',
    error: 'a une erreur',
  },
  it: {
    completed: 'completato',
    error: 'ha un errore',
  },
  nl: {
    completed: 'voltooid',
    error: 'heeft een fout',
  },
  es: {
    completed: 'completado',
    error: 'tiene un error',
  },
  pl: {
    completed: 'ukończono',
    error: 'zawiera błąd',
  },
  pt: {
    completed: 'concluído',
    error: 'tem erro',
  },
  sv: {
    completed: 'slutfört',
    error: 'har fel',
  },
  fi: {
    completed: 'valmis',
    error: 'sisältää virheen',
  },
}
