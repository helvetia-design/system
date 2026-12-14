import { I18n } from '../../../interfaces'

interface I18nDsAlertState {
  info: string
  success: string
  warning: string
  danger: string
}

export const i18nDsAlertState: I18n<I18nDsAlertState> = {
  de: { info: 'Information', success: 'Erfolg', warning: 'Warnung', danger: 'Fehler' },
  en: { info: 'Information', success: 'Success', warning: 'Warning', danger: 'Error' },
  fr: { info: 'Information', success: 'Succès', warning: 'Avertissement', danger: 'Erreur' },
  it: { info: 'Informazione', success: 'Successo', warning: 'Avviso', danger: 'Errore' },
  nl: { info: 'Informatie', success: 'Gelukt', warning: 'Waarschuwing', danger: 'Fout' },
  es: { info: 'Información', success: 'Éxito', warning: 'Advertencia', danger: 'Error' },
  pl: { info: 'Informacja', success: 'Sukces', warning: 'Ostrzeżenie', danger: 'Błąd' },
  pt: { info: 'Informação', success: 'Sucesso', warning: 'Aviso', danger: 'Erro' },
  sv: { info: 'Information', success: 'Lyckades', warning: 'Varning', danger: 'Fel' },
  fi: { info: 'Tiedote', success: 'Onnistui', warning: 'Varoitus', danger: 'Virhe' },
}
