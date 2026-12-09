import { I18n } from '../../../interfaces'

interface I18nDsHint {
  triggerLabel: string
  closeLabel: string
}

export const i18nDsHint: I18n<I18nDsHint> = {
  de: {
    triggerLabel: 'Weitere Informationen',
    closeLabel: 'Schliessen',
  },
  en: {
    triggerLabel: 'More information',
    closeLabel: 'Close',
  },
  fr: {
    triggerLabel: "Plus d'informations",
    closeLabel: 'Fermer',
  },
  it: {
    triggerLabel: 'Ulteriori informazioni',
    closeLabel: 'Chiudi',
  },
  nl: {
    triggerLabel: 'Meer informatie',
    closeLabel: 'Sluiten',
  },
  es: {
    triggerLabel: 'Más información',
    closeLabel: 'Cerrar',
  },
  pl: {
    triggerLabel: 'Więcej informacji',
    closeLabel: 'Zamknij',
  },
  pt: {
    triggerLabel: 'Mais informações',
    closeLabel: 'Fechar',
  },
  sv: {
    triggerLabel: 'Mer information',
    closeLabel: 'Stäng',
  },
  fi: {
    triggerLabel: 'Lisätiedot',
    closeLabel: 'Sulje',
  },
}
