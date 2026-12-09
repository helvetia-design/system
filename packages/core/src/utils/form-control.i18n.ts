import { I18n } from '../interfaces'

interface I18nFormControl {
  valueMissing: string
}

export const i18nFormControl: I18n<I18nFormControl> = {
  en: { valueMissing: 'This field is required.' },
  de: { valueMissing: 'Dieses Feld ist erforderlich.' },
  fr: { valueMissing: 'Ce champ est obligatoire.' },
  it: { valueMissing: 'Questo campo è obbligatorio.' },
  nl: { valueMissing: 'Dit veld is verplicht.' },
  es: { valueMissing: 'Este campo es obligatorio.' },
  pl: { valueMissing: 'To pole jest wymagane.' },
  pt: { valueMissing: 'Este campo é obrigatório.' },
  sv: { valueMissing: 'Det här fältet är obligatoriskt.' },
  fi: { valueMissing: 'Tämä kenttä on pakollinen.' },
}
