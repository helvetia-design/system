import { formatLocaleNumber } from '@utils'

export const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${formatLocaleNumber(bytes / 1024, 1)} KB`
  return `${formatLocaleNumber(bytes / (1024 * 1024), 1)} MB`
}
