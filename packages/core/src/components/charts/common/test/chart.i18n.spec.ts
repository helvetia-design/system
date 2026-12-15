import { describe, expect, it } from 'vitest'
import { fillTemplate, getBarSummaryTemplate, getSummaryTemplate, i18nChart } from '../chart.i18n'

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

  it('reads as a singular in each language that has one', () => {
    for (const language of LANGUAGES) {
      const text = fillTemplate(getSummaryTemplate(language, 1), {
        count: 1,
        xAxis: 'X',
        yAxis: 'Y',
        xMin: 'a',
        xMax: 'b',
        yMin: 'c',
        yMax: 'd',
      })
      const one = getSummaryTemplate(language, 1)
      const many = getSummaryTemplate(language, 2)
      expect(one, language).toBe(i18nChart[language].summaryOne)
      expect(many, language).toBe(i18nChart[language].summary)
      if (language !== 'en' && language !== 'it' && language !== 'pl') {
        expect(one, language).not.toBe(many)
        const word = (template: string) => template.match(/\{count\}\s+(\p{L}+)/u)?.[1]
        expect(word(one), language).not.toBe(word(many))
      }
      expect(text, language).toContain('1')
    }
    expect(fillTemplate(getSummaryTemplate('de', 1), { count: 1 })).toMatch(/^1 Reihe\b(?!n)/)
  })

  it('picks the singular bar summary for one bar', () => {
    expect(getBarSummaryTemplate('fr', 1)).toBe(i18nChart.fr.barSummaryOne)
    expect(getBarSummaryTemplate('fr', 3)).toBe(i18nChart.fr.barSummary)
  })
})
