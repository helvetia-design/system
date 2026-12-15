import { I18n } from '../../../interfaces'

interface I18nDsFileUpload {
  label: string
  dragOverStatus: string
  dropZoneLabel: string
  selectedFilesLabel: string
  removeFileLabel: string
}

export const i18nDsFileUpload: I18n<I18nDsFileUpload> = {
  en: {
    label: 'Choose or drop a file...',
    dragOverStatus: 'Drop files here',
    dropZoneLabel: 'Drop files or browse',
    selectedFilesLabel: 'Selected files',
    removeFileLabel: 'Remove',
  },
  de: {
    label: 'Datei auswählen oder hierher ziehen...',
    dragOverStatus: 'Dateien hier ablegen',
    dropZoneLabel: 'Dateien ablegen oder durchsuchen',
    selectedFilesLabel: 'Ausgewählte Dateien',
    removeFileLabel: 'Entfernen',
  },
  fr: {
    label: 'Choisissez ou déposez un fichier...',
    dragOverStatus: 'Déposez les fichiers ici',
    dropZoneLabel: 'Déposez les fichiers ou parcourez',
    selectedFilesLabel: 'Fichiers sélectionnés',
    removeFileLabel: 'Supprimer',
  },
  it: {
    label: 'Scegli o trascina un file...',
    dragOverStatus: 'Rilascia i file qui',
    dropZoneLabel: 'Rilascia i file o sfoglia',
    selectedFilesLabel: 'File selezionati',
    removeFileLabel: 'Rimuovi',
  },
  nl: {
    label: 'Kies of sleep een bestand...',
    dragOverStatus: 'Zet bestanden hier neer',
    dropZoneLabel: 'Zet bestanden neer of blader',
    selectedFilesLabel: 'Geselecteerde bestanden',
    removeFileLabel: 'Verwijderen',
  },
  es: {
    label: 'Elige o suelta un archivo...',
    dragOverStatus: 'Suelta los archivos aquí',
    dropZoneLabel: 'Suelta archivos o busca',
    selectedFilesLabel: 'Archivos seleccionados',
    removeFileLabel: 'Eliminar',
  },
  pl: {
    label: 'Wybierz lub upuść plik...',
    dragOverStatus: 'Upuść pliki tutaj',
    dropZoneLabel: 'Upuść pliki lub przeglądaj',
    selectedFilesLabel: 'Wybrane pliki',
    removeFileLabel: 'Usuń',
  },
  pt: {
    label: 'Escolha ou solte um ficheiro...',
    dragOverStatus: 'Solte os ficheiros aqui',
    dropZoneLabel: 'Solte ficheiros ou procure',
    selectedFilesLabel: 'Ficheiros selecionados',
    removeFileLabel: 'Remover',
  },
  sv: {
    label: 'Välj eller släpp en fil...',
    dragOverStatus: 'Släpp filer här',
    dropZoneLabel: 'Släpp filer eller bläddra',
    selectedFilesLabel: 'Valda filer',
    removeFileLabel: 'Ta bort',
  },
  fi: {
    label: 'Valitse tai pudota tiedosto...',
    dragOverStatus: 'Pudota tiedostot tähän',
    dropZoneLabel: 'Pudota tiedostot tai selaa',
    selectedFilesLabel: 'Valitut tiedostot',
    removeFileLabel: 'Poista',
  },
}
