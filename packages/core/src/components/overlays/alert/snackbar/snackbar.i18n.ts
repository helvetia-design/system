import { I18n } from '../../../../interfaces'

interface I18nDsSnackbar {
  showNotification: string
  headingSeparator: string
}

export const i18nDsSnackbar: I18n<I18nDsSnackbar> = {
  de: {
    showNotification: 'Benachrichtigung anzeigen',
    headingSeparator: ': ',
  },
  en: {
    showNotification: 'Show notification',
    headingSeparator: ': ',
  },
  fr: {
    showNotification: 'Afficher la notification',
    headingSeparator: ' : ',
  },
  it: {
    showNotification: 'Mostra notifica',
    headingSeparator: ': ',
  },
  nl: {
    showNotification: 'Melding tonen',
    headingSeparator: ': ',
  },
  es: {
    showNotification: 'Mostrar notificación',
    headingSeparator: ': ',
  },
  pl: {
    showNotification: 'Pokaż powiadomienie',
    headingSeparator: ': ',
  },
  pt: {
    showNotification: 'Mostrar notificação',
    headingSeparator: ': ',
  },
  sv: {
    showNotification: 'Visa avisering',
    headingSeparator: ': ',
  },
  fi: {
    showNotification: 'Näytä ilmoitus',
    headingSeparator: ': ',
  },
}
