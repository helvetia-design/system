import { isValidElement, type ReactElement } from 'react'
import { describe, expect, test } from 'vitest'
import { asOpaqueSsrMarkup, serializeJsonProps } from './ssr-create-component'

describe('asOpaqueSsrMarkup', () => {
  test('wraps host markup so React does not reconcile declarative shadow DOM', () => {
    const html =
      '<ds-button suppresshydrationwarning="true"><template shadowrootmode="open"><button>Click me</button></template>Click me</ds-button>'

    const element = asOpaqueSsrMarkup(html) as ReactElement<{
      suppressHydrationWarning?: boolean
      style?: { display?: string }
      dangerouslySetInnerHTML?: { __html: string }
      children?: unknown
    }>

    expect(isValidElement(element)).toBe(true)
    expect(element.type).toBe('div')
    expect(element.props.suppressHydrationWarning).toBe(true)
    expect(element.props.style).toEqual({ display: 'contents' })
    expect(element.props.dangerouslySetInnerHTML).toEqual({ __html: html })
    expect(element.props.children).toBeUndefined()
  })
})

describe('serializeJsonProps', () => {
  const data = [{ name: 'Revenue', series: [{ name: '2026-01-01', value: 120 }] }]

  test('turns array and object props of a JSON-capable component into JSON strings', () => {
    const props = serializeJsonProps('ds-line-chart', {
      data,
      view: [480, 280],
      referenceLines: [{ name: 'Goal', value: 150 }],
      heading: 'Revenue',
      legend: true,
    })

    expect(props).toEqual({
      data: JSON.stringify(data),
      view: '[480,280]',
      referenceLines: '[{"name":"Goal","value":150}]',
      heading: 'Revenue',
      legend: true,
    })
  })

  test('keeps strings and functions as they are', () => {
    const customColors = (name: string) => (name === 'Revenue' ? 'red' : 'blue')
    const props = serializeJsonProps('ds-line-chart', { data: '[]', customColors })

    expect(props.data).toBe('[]')
    expect(props.customColors).toBe(customColors)
  })

  test.each(['data', 'view', 'scheme', 'customColors', 'activeEntries', 'referenceLines', 'xAxisTicks', 'yAxisTicks'])(
    'serializes the %s prop of ds-line-chart',
    name => {
      expect(serializeJsonProps('ds-line-chart', { [name]: [1] })[name]).toBe('[1]')
    },
  )

  test.each(['data', 'view', 'scheme', 'customColors', 'activeEntries'])(
    'serializes the %s prop of ds-bar-chart',
    name => {
      expect(serializeJsonProps('ds-bar-chart', { [name]: [1] })[name]).toBe('[1]')
    },
  )

  test('leaves null and undefined props as they are', () => {
    expect(serializeJsonProps('ds-line-chart', { data: null, referenceLines: undefined })).toEqual({
      data: null,
      referenceLines: undefined,
    })
  })

  test('leaves props of other components untouched', () => {
    const options = [{ key: 'a', value: 'A' }]

    expect(serializeJsonProps('ds-select', { options })).toEqual({ options })
  })
})
