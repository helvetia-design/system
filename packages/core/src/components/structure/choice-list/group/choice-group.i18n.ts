import { I18n } from '../../../../interfaces'

export interface I18nDsChoiceGroup {
  selected: string
}

export const i18nDsChoiceGroup: I18n<I18nDsChoiceGroup> = {
  de: { selected: 'ausgewählt' },
  en: { selected: 'selected' },
  fr: { selected: 'sélectionné(s)' },
  it: { selected: 'selezionato/i' },
  nl: { selected: 'geselecteerd' },
  es: { selected: 'seleccionado(s)' },
  pl: { selected: 'wybrano' },
  pt: { selected: 'selecionado(s)' },
  sv: { selected: 'valda' },
  fi: { selected: 'valittu' },
}
