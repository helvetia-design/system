import { I18n } from '../../../interfaces'

interface I18nDsClose {
  close: string
  remove: string
}

export const i18nDsClose: I18n<I18nDsClose> = {
  de: {
    close: 'Schliessen',
    remove: 'Entfernen',
  },
  en: {
    close: 'close',
    remove: 'Remove',
  },
  fr: {
    close: 'Fermer',
    remove: 'Supprimer',
  },
  it: {
    close: 'Chiudi',
    remove: 'Rimuovi',
  },
  nl: {
    close: 'Sluiten',
    remove: 'Verwijderen',
  },
  es: {
    close: 'Cerrar',
    remove: 'Eliminar',
  },
  pl: {
    close: 'Zamknij',
    remove: 'Usuń',
  },
  pt: {
    close: 'Fechar',
    remove: 'Remover',
  },
  sv: {
    close: 'Stäng',
    remove: 'Ta bort',
  },
  fi: {
    close: 'Sulje',
    remove: 'Poista',
  },
}
