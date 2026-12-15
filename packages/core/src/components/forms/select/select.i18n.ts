import { I18n } from '../../../interfaces'

interface I18nDsSelect {
  searchPlaceholder: string
  noResults: string
  deselectText: string
  removeText: string
  resultsText: string
  maxValuesMessage: string
}

export const i18nDsSelect: I18n<I18nDsSelect> = {
  de: {
    searchPlaceholder: 'Suchen…',
    noResults: 'Keine Ergebnisse',
    deselectText: 'Auswahl löschen',
    removeText: 'Entfernen',
    resultsText: '{count} Ergebnisse verfügbar',
    maxValuesMessage: '{number} ausgewählt',
  },
  en: {
    searchPlaceholder: 'Search…',
    noResults: 'No results',
    deselectText: 'Clear',
    removeText: 'Remove',
    resultsText: '{count} results available',
    maxValuesMessage: '{number} selected',
  },
  fr: {
    searchPlaceholder: 'Rechercher…',
    noResults: 'Aucun résultat',
    deselectText: 'Effacer',
    removeText: 'Supprimer',
    resultsText: '{count} résultats disponibles',
    maxValuesMessage: '{number} sélectionnés',
  },
  it: {
    searchPlaceholder: 'Cerca…',
    noResults: 'Nessun risultato',
    deselectText: 'Cancella',
    removeText: 'Rimuovi',
    resultsText: '{count} risultati disponibili',
    maxValuesMessage: '{number} selezionati',
  },
  nl: {
    searchPlaceholder: 'Zoeken…',
    noResults: 'Geen resultaten',
    deselectText: 'Wissen',
    removeText: 'Verwijderen',
    resultsText: '{count} resultaten beschikbaar',
    maxValuesMessage: '{number} geselecteerd',
  },
  es: {
    searchPlaceholder: 'Buscar…',
    noResults: 'Sin resultados',
    deselectText: 'Borrar',
    removeText: 'Quitar',
    resultsText: '{count} resultados disponibles',
    maxValuesMessage: '{number} seleccionados',
  },
  pl: {
    searchPlaceholder: 'Szukaj…',
    noResults: 'Brak wyników',
    deselectText: 'Wyczyść',
    removeText: 'Usuń',
    resultsText: 'Dostępne wyniki: {count}',
    maxValuesMessage: 'Wybrano: {number}',
  },
  pt: {
    searchPlaceholder: 'Pesquisar…',
    noResults: 'Sem resultados',
    deselectText: 'Limpar',
    removeText: 'Remover',
    resultsText: '{count} resultados disponíveis',
    maxValuesMessage: '{number} selecionados',
  },
  sv: {
    searchPlaceholder: 'Sök…',
    noResults: 'Inga resultat',
    deselectText: 'Rensa',
    removeText: 'Ta bort',
    resultsText: '{count} resultat tillgängliga',
    maxValuesMessage: '{number} valda',
  },
  fi: {
    searchPlaceholder: 'Hae…',
    noResults: 'Ei tuloksia',
    deselectText: 'Tyhjennä',
    removeText: 'Poista',
    resultsText: '{count} tulosta saatavilla',
    maxValuesMessage: '{number} valittu',
  },
}
