import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { toFileArray } from './file-list.util'
import { formatFileSize } from './file-size.util'
import { isFileAccepted, validateFileArray } from './file-validation.util'

const deCH = new Intl.NumberFormat('de-CH', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

describe('File List Utils', () => {
  describe('toFileArray', () => {
    it('should handle undefined FileList', () => {
      const result = toFileArray(undefined)
      expect(result).toEqual([])
    })

    it('should handle FileList array conversion', () => {
      const file1 = new File(['content1'], 'file1.txt', { type: 'text/plain' })
      const file2 = new File(['content2'], 'file2.txt', { type: 'text/plain' })
      // toFileArray uses Array.from which works with any iterable
      const mockFileList = Object.assign([file1, file2], { item: (index: number) => [file1, file2][index] ?? null })
      const result = toFileArray(mockFileList as unknown as FileList)

      expect(result).toHaveLength(2)
      expect(result[0].name).toBe('file1.txt')
    })
  })

  // toFileList uses DataTransfer which requires browser environment
  // Core validation tests below ensure the component works correctly
})

describe('File Size Utils', () => {
  describe('formatFileSize', () => {
    it('should format bytes', () => {
      expect(formatFileSize(100)).toBe('100 B')
      expect(formatFileSize(512)).toBe('512 B')
    })

    it('should format kilobytes', () => {
      expect(formatFileSize(1024)).toBe('1.0 KB')
      expect(formatFileSize(1024 * 1.5)).toBe('1.5 KB')
      expect(formatFileSize(1024 * 500)).toBe('500.0 KB')
    })

    it('should format megabytes', () => {
      expect(formatFileSize(1024 * 1024)).toBe('1.0 MB')
      expect(formatFileSize(1024 * 1024 * 2.5)).toBe('2.5 MB')
      expect(formatFileSize(1024 * 1024 * 100)).toBe('100.0 MB')
    })

    it('should format zero bytes', () => {
      expect(formatFileSize(0)).toBe('0 B')
    })

    it('should format boundary values', () => {
      expect(formatFileSize(1023)).toBe('1023 B')
      expect(formatFileSize(1024 * 1024 - 1)).toBe(`${deCH.format((1024 * 1024 - 1) / 1024)} KB`)
    })

    it('should group thousands with the default de-CH locale', () => {
      expect(formatFileSize(1024 * 1024 * 1500)).toBe(`${deCH.format(1500)} MB`)
    })

    describe('with a configured locale', () => {
      afterEach(() => {
        delete (window as unknown as { DesignSystem?: unknown }).DesignSystem
      })

      it('should use the comma decimal separator of the configured locale', () => {
        ;(window as unknown as { DesignSystem: unknown }).DesignSystem = { config: { locale: 'de-DE' } }
        expect(formatFileSize(1024 * 1.5)).toBe('1,5 KB')
        expect(formatFileSize(1024 * 1024 * 2.5)).toBe('2,5 MB')
        expect(formatFileSize(100)).toBe('100 B')
      })
    })
  })
})

describe('File Validation Utils', () => {
  let testFile: File

  beforeEach(() => {
    testFile = new File(['test'], 'test.pdf', { type: 'application/pdf' })
  })

  describe('validateFileArray', () => {
    it('should validate file without constraints', () => {
      const result = validateFileArray([], [testFile], {})

      expect(result.validFiles).toHaveLength(1)
      expect(result.validFiles[0]).toBe(testFile)
      expect(result.invalidFiles).toHaveLength(0)
    })

    it('should reject file with bad extension', () => {
      const file = new File(['test'], 'test.pdf', { type: 'application/pdf' })
      const result = validateFileArray([], [file], {
        accept: 'image/png,image/jpeg',
      })

      expect(result.validFiles).toHaveLength(0)
      expect(result.invalidFiles).toHaveLength(1)
      expect(result.invalidFiles[0].reasons).toEqual(['BAD_EXTENSION'])
    })

    it('should accept file with correct extension', () => {
      const file = new File(['test'], 'test.png', { type: 'image/png' })
      const result = validateFileArray([], [file], {
        accept: 'image/png,image/jpeg',
      })

      expect(result.validFiles).toHaveLength(1)
      expect(result.invalidFiles).toHaveLength(0)
    })

    it('should reject file that exceeds maxFileSize', () => {
      const result = validateFileArray([], [testFile], {
        maxFileSize: 1,
      })

      expect(result.validFiles).toHaveLength(0)
      expect(result.invalidFiles).toHaveLength(1)
      expect(result.invalidFiles[0].reasons).toEqual(['FILE_TOO_BIG'])
    })

    it('should accept file within maxFileSize', () => {
      const result = validateFileArray([], [testFile], {
        maxFileSize: 1000,
      })

      expect(result.validFiles).toHaveLength(1)
      expect(result.invalidFiles).toHaveLength(0)
    })

    it('should reject bundle that exceeds maxBundleSize', () => {
      const stateFile = new File(['state'], 'state.txt', { type: 'text/plain' })
      const result = validateFileArray([stateFile], [testFile], {
        maxBundleSize: stateFile.size + testFile.size - 1,
      })

      expect(result.validFiles).toHaveLength(0)
      expect(result.invalidFiles).toHaveLength(1)
      expect(result.invalidFiles[0].reasons).toEqual(['FILE_SIZE_SUM_TOO_BIG'])
    })

    it('should accept a bundle that exactly reaches maxBundleSize', () => {
      const stateFile = new File(['state'], 'state.txt', { type: 'text/plain' })
      const result = validateFileArray([stateFile], [testFile], {
        maxBundleSize: stateFile.size + testFile.size,
      })

      expect(result.validFiles).toEqual([testFile])
      expect(result.invalidFiles).toHaveLength(0)
    })

    it('should reject when exceeding maxFiles', () => {
      const stateFile = new File(['state'], 'state.txt', { type: 'text/plain' })
      const result = validateFileArray([stateFile], [testFile], {
        maxFiles: 1,
      })

      expect(result.validFiles).toHaveLength(0)
      expect(result.invalidFiles).toHaveLength(1)
      expect(result.invalidFiles[0].reasons).toEqual(['TOO_MANY_FILES'])
    })

    it('should accept a file that exactly reaches maxFiles', () => {
      const stateFile = new File(['state'], 'state.txt', { type: 'text/plain' })
      const result = validateFileArray([stateFile], [testFile], {
        maxFiles: 2,
      })

      expect(result.validFiles).toEqual([testFile])
      expect(result.invalidFiles).toHaveLength(0)
    })

    it('should reject duplicate files', () => {
      const result = validateFileArray([testFile], [testFile], {})

      expect(result.validFiles).toHaveLength(0)
      expect(result.invalidFiles).toHaveLength(1)
      expect(result.invalidFiles[0].reasons).toEqual(['DUPLICATED_FILE'])
    })

    it('should handle multiple validation failures', () => {
      const result = validateFileArray([testFile], [testFile], {
        maxFileSize: 1,
        maxFiles: 1,
      })

      expect(result.validFiles).toHaveLength(0)
      expect(result.invalidFiles).toHaveLength(1)
      expect(result.invalidFiles[0].reasons).toHaveLength(3)
      expect(result.invalidFiles[0].reasons).toEqual(
        expect.arrayContaining(['FILE_TOO_BIG', 'TOO_MANY_FILES', 'DUPLICATED_FILE']),
      )
    })

    it('should handle multiple files with mixed validity', () => {
      const validFile = new File(['test'], 'valid.png', { type: 'image/png' })
      const invalidFile = new File(['test'], 'invalid.pdf', { type: 'application/pdf' })

      const result = validateFileArray([], [validFile, invalidFile], {
        accept: 'image/png,image/jpeg',
      })

      expect(result.validFiles).toHaveLength(1)
      expect(result.invalidFiles).toHaveLength(1)
    })

    it('should accept files when constraints are undefined', () => {
      const result = validateFileArray([], [testFile], {
        accept: undefined,
        maxFileSize: undefined,
        maxBundleSize: undefined,
        maxFiles: undefined,
      })

      expect(result.validFiles).toHaveLength(1)
      expect(result.invalidFiles).toHaveLength(0)
    })

    it('should handle empty file array', () => {
      const result = validateFileArray([], [], {})

      expect(result.validFiles).toHaveLength(0)
      expect(result.invalidFiles).toHaveLength(0)
    })

    it('should preserve state when validating', () => {
      const stateFile = new File(['state'], 'state.txt', { type: 'text/plain' })
      const state = [stateFile]
      const result = validateFileArray(state, [testFile], {})

      expect(result.validFiles).toHaveLength(1)
      expect(result.validFiles[0]).toBe(testFile)
      expect(state).toEqual([stateFile])
    })
  })
})

describe('isFileAccepted', () => {
  const pdf = new File(['test'], 'Report.PDF', { type: 'application/pdf' })
  const png = new File(['test'], 'image.png', { type: 'image/png' })

  it('should match an extension entry against the file name suffix case-insensitive', () => {
    expect(isFileAccepted(pdf, '.pdf')).toBe(true)
    expect(isFileAccepted(png, '.PNG')).toBe(true)
    expect(isFileAccepted(png, '.pdf')).toBe(false)
  })

  it('should match a wildcard entry as a MIME type prefix', () => {
    expect(isFileAccepted(png, 'image/*')).toBe(true)
    expect(isFileAccepted(pdf, 'image/*')).toBe(false)
  })

  it('should match an exact MIME type', () => {
    expect(isFileAccepted(pdf, 'application/pdf')).toBe(true)
    expect(isFileAccepted(png, 'image/jpeg')).toBe(false)
  })

  it('should handle comma and space separated lists', () => {
    expect(isFileAccepted(pdf, 'image/*, .pdf')).toBe(true)
    expect(isFileAccepted(pdf, 'image/png .pdf')).toBe(true)
    expect(isFileAccepted(png, '.pdf,image/png')).toBe(true)
    expect(isFileAccepted(png, '.pdf, , application/pdf')).toBe(false)
  })

  it('should not accept a file without type for a wildcard entry', () => {
    const untyped = new File(['test'], 'file', { type: '' })
    expect(isFileAccepted(untyped, 'image/*')).toBe(false)
  })
})
