import { I18n } from '../../../interfaces'

interface I18nPaginationContolLabel {
  label: string
  left: string
  right: string
  counter: string
  page: string
}

export const i18nControlLabel: I18n<I18nPaginationContolLabel> = {
  de: {
    label: 'Seitennavigation',
    left: 'Vorherige Seite',
    right: 'Nächste Seite',
    counter: '{current} von {total}',
    page: 'Seite {n}',
  },
  en: {
    label: 'Page Navigation',
    left: 'Previous Page',
    right: 'Next Page',
    counter: '{current} of {total}',
    page: 'Page {n}',
  },
  fr: {
    label: 'Navigation des pages',
    left: 'Page précédente',
    right: 'Page suivante',
    counter: '{current} sur {total}',
    page: 'Page {n}',
  },
  it: {
    label: 'Navigazione pagina',
    left: 'Pagina precedente',
    right: 'Pagina successiva',
    counter: '{current} di {total}',
    page: 'Pagina {n}',
  },
  nl: {
    label: 'Paginanavigatie',
    left: 'Vorige pagina',
    right: 'Volgende pagina',
    counter: '{current} van {total}',
    page: 'Pagina {n}',
  },
  es: {
    label: 'Navegación de páginas',
    left: 'Página anterior',
    right: 'Página siguiente',
    counter: '{current} de {total}',
    page: 'Página {n}',
  },
  pl: {
    label: 'Nawigacja stron',
    left: 'Poprzednia strona',
    right: 'Następna strona',
    counter: '{current} z {total}',
    page: 'Strona {n}',
  },
  pt: {
    label: 'Navegação de página',
    left: 'Página anterior',
    right: 'Próxima página',
    counter: '{current} de {total}',
    page: 'Página {n}',
  },
  sv: {
    label: 'Sidnavigering',
    left: 'Föregående sida',
    right: 'Nästa sida',
    counter: '{current} av {total}',
    page: 'Sida {n}',
  },
  fi: {
    label: 'Sivujen navigointi',
    left: 'Edellinen sivu',
    right: 'Seuraava sivu',
    counter: 'sivu {current}, yhteensä {total}',
    page: 'Sivu {n}',
  },
}
