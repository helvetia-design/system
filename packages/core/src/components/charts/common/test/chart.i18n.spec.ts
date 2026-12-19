import { describe, expect, it } from 'vitest'
import {
  fillTemplate,
  getAreaSummaryTemplate,
  getBarSummaryTemplate,
  getSummaryTemplate,
  i18nChart,
} from '../chart.i18n'

const LANGUAGES = Object.keys(i18nChart) as (keyof typeof i18nChart)[]
const KEYS = Object.keys(i18nChart.en)

describe('chart i18n', () => {
  it('covers the ten languages', () => {
    expect(LANGUAGES.sort()).toEqual(['de', 'en', 'es', 'fi', 'fr', 'it', 'nl', 'pl', 'pt', 'sv'])
  })

  it('has every string in every language', () => {
    for (const language of LANGUAGES) {
      expect(Object.keys(i18nChart[language]).sort(), language).toEqual([...KEYS].sort())
      for (const key of KEYS) {
        expect((i18nChart[language] as unknown as Record<string, string>)[key], `${language}.${key}`).toMatch(/\S/)
      }
    }
  })

  it('keeps the placeholders of the English text in every language', () => {
    const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort()
    for (const language of LANGUAGES) {
      for (const key of KEYS) {
        const english = (i18nChart.en as unknown as Record<string, string>)[key]
        const text = (i18nChart[language] as unknown as Record<string, string>)[key]
        expect(placeholders(text), `${language}.${key}`).toEqual(placeholders(english))
      }
    }
  })

  it('fills a template and drops unknown placeholders', () => {
    expect(fillTemplate('{a} and {b}', { a: 1 })).toBe('1 and ')
  })

  it('picks the singular summary for one series and the plural for the others', () => {
    expect(getSummaryTemplate('de', 1)).toBe(i18nChart.de.summaryOne)
    expect(getSummaryTemplate('de', 2)).toBe(i18nChart.de.summary)
    expect(getSummaryTemplate('fr', 0)).toBe(i18nChart.fr.summaryOne)
    expect(getSummaryTemplate('en', 5)).toBe(i18nChart.en.summary)
  })

  const NO_SINGULAR_FORM: Partial<Record<keyof typeof i18nChart, string>> = {
    en: '"series" is singular and plural',
    it: '"serie" is singular and plural',
    pl: 'the count follows the fixed phrase "Liczba serii:"',
  }

  it.each(LANGUAGES.filter(language => !(language in NO_SINGULAR_FORM)))(
    'uses a singular noun for one series in %s',
    language => {
      const one = getSummaryTemplate(language, 1)
      const many = getSummaryTemplate(language, 2)
      const word = (template: string) => template.match(/\{count\}\s+(\p{L}+)/u)?.[1]
      expect(one).not.toBe(many)
      expect(word(one)).not.toBe(word(many))
    },
  )

  it('reads "1 Reihe" for one series in German', () => {
    expect(fillTemplate(getSummaryTemplate('de', 1), { count: 1 })).toMatch(/^1 Reihe\b(?!n)/)
  })

  it('picks the singular bar summary for one bar', () => {
    expect(getBarSummaryTemplate('fr', 1)).toBe(i18nChart.fr.barSummaryOne)
    expect(getBarSummaryTemplate('fr', 3)).toBe(i18nChart.fr.barSummary)
  })

  const NO_BAR_SINGULAR_FORM: Partial<Record<keyof typeof i18nChart, string>> = {
    de: '"Balken" is singular and plural',
    pl: 'the count follows the fixed phrase "Liczba słupków:"',
  }

  it.each(LANGUAGES.filter(language => !(language in NO_BAR_SINGULAR_FORM)))(
    'uses a singular noun for one bar in %s',
    language => {
      const one = getBarSummaryTemplate(language, 1)
      const many = getBarSummaryTemplate(language, 2)
      const word = (template: string) => template.match(/\{count\}\s+(\p{L}+)/u)?.[1]
      expect(one).toBe(i18nChart[language].barSummaryOne)
      expect(many).toBe(i18nChart[language].barSummary)
      expect(word(one)).not.toBe(word(many))
    },
  )

  it('picks the singular area summary for one series and the plural for the others', () => {
    expect(getAreaSummaryTemplate('de', 1)).toBe(i18nChart.de.areaSummaryOne)
    expect(getAreaSummaryTemplate('de', 2)).toBe(i18nChart.de.areaSummary)
    expect(getAreaSummaryTemplate('fr', 0)).toBe(i18nChart.fr.areaSummaryOne)
    expect(getAreaSummaryTemplate('en', 5)).toBe(i18nChart.en.areaSummary)
  })

  it.each(LANGUAGES.filter(language => !(language in NO_SINGULAR_FORM)))(
    'uses a singular noun for one series in the area summary in %s',
    language => {
      const one = getAreaSummaryTemplate(language, 1)
      const many = getAreaSummaryTemplate(language, 2)
      const word = (template: string) => template.match(/\{count\}\s+(\p{L}+)/u)?.[1]
      expect(one).toBe(i18nChart[language].areaSummaryOne)
      expect(many).toBe(i18nChart[language].areaSummary)
      expect(word(one)).not.toBe(word(many))
    },
  )

  it.each(LANGUAGES)('has the area chart texts with the placeholders of the series summary in %s', language => {
    const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort()
    const strings = i18nChart[language]
    expect(strings.areaChartFallbackName, 'areaChartFallbackName').toMatch(/\S/)
    expect(strings.areaSummary, 'areaSummary').toMatch(/\S/)
    expect(strings.areaSummaryOne, 'areaSummaryOne').toMatch(/\S/)
    expect(placeholders(strings.areaSummary)).toEqual(placeholders(strings.summary))
    expect(placeholders(strings.areaSummaryOne)).toEqual(placeholders(strings.summary))
  })
})
