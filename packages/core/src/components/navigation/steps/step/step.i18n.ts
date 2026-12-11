import { I18n } from '../../../../interfaces'

interface I18nDsStep {
  done: string
  invalid: string
  stepFallback: string
  steps: string
}

export const i18nDsStep: I18n<I18nDsStep> = {
  de: {
    done: 'abgeschlossen',
    invalid: 'Fehler',
    stepFallback: 'Schritt {n}',
    steps: 'Schritte',
  },
  en: {
    done: 'completed',
    invalid: 'error',
    stepFallback: 'Step {n}',
    steps: 'Steps',
  },
  fr: {
    done: 'terminé',
    invalid: 'erreur',
    stepFallback: 'Étape {n}',
    steps: 'Étapes',
  },
  it: {
    done: 'completato',
    invalid: 'errore',
    stepFallback: 'Passo {n}',
    steps: 'Passi',
  },
  nl: {
    done: 'voltooid',
    invalid: 'fout',
    stepFallback: 'Stap {n}',
    steps: 'Stappen',
  },
  es: {
    done: 'completado',
    invalid: 'error',
    stepFallback: 'Paso {n}',
    steps: 'Pasos',
  },
  pl: {
    done: 'ukończono',
    invalid: 'błąd',
    stepFallback: 'Krok {n}',
    steps: 'Kroki',
  },
  pt: {
    done: 'concluído',
    invalid: 'erro',
    stepFallback: 'Passo {n}',
    steps: 'Passos',
  },
  sv: {
    done: 'slutfört',
    invalid: 'fel',
    stepFallback: 'Steg {n}',
    steps: 'Steg',
  },
  fi: {
    done: 'valmis',
    invalid: 'virhe',
    stepFallback: 'Vaihe {n}',
    steps: 'Vaiheet',
  },
}
