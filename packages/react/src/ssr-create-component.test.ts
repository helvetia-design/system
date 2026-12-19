import { createElement, isValidElement, type ReactElement } from 'react'
import { describe, expect, test, vi } from 'vitest'
import { asOpaqueSsrMarkup, createComponent, serializeJsonProps } from './ssr-create-component'

vi.mock('@stencil/react-output-target/ssr', () => ({
  createComponent: (options: { tagName: string }) => (props: Record<string, unknown>) =>
    createElement(options.tagName, { 'data-props': JSON.stringify(props) }),
}))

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

describe('createComponent', () => {
  test('passes the props to the Stencil component as JSON attributes', async () => {
    type Options = Parameters<typeof createComponent>[0]
    const LineChart = createComponent({ tagName: 'ds-line-chart' } as Options)

    const element = (await LineChart({ data: [{ name: 'Revenue', series: [] }] })) as ReactElement<{
      dangerouslySetInnerHTML: { __html: string }
    }>
    const attribute = /data-props="([^"]*)"/.exec(element.props.dangerouslySetInnerHTML.__html)?.[1] ?? ''

    expect(JSON.parse(attribute.replaceAll('&quot;', '"'))).toEqual({ data: '[{"name":"Revenue","series":[]}]' })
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

  test('sets the time scale type when every x value of ds-line-chart or ds-area-chart is a Date', () => {
    const dates = [{ name: 'Revenue', series: [{ name: new Date('2026-01-01T00:00:00.000Z'), value: 120 }] }]

    expect(serializeJsonProps('ds-line-chart', { data: dates })['xScaleType']).toBe('time')
    expect(serializeJsonProps('ds-line-chart', { data: dates, xScaleType: 'auto' })['xScaleType']).toBe('time')
    expect(serializeJsonProps('ds-line-chart', { data: dates, xScaleType: 'ordinal' })['xScaleType']).toBe('ordinal')
    expect(serializeJsonProps('ds-line-chart', { data })).not.toHaveProperty('xScaleType')
    expect(serializeJsonProps('ds-area-chart', { data: dates })['xScaleType']).toBe('time')
  })

  test('leaves the scale type unset for mixed x values and for empty series', () => {
    const mixed = [
      {
        name: 'Revenue',
        series: [
          { name: new Date('2026-01-01T00:00:00.000Z'), value: 120 },
          { name: 'Q2', value: 140 },
        ],
      },
    ]

    expect(serializeJsonProps('ds-line-chart', { data: mixed })).not.toHaveProperty('xScaleType')
    expect(serializeJsonProps('ds-line-chart', { data: [{ name: 'Revenue', series: [] }] })).not.toHaveProperty(
      'xScaleType',
    )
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

  test.each(['data', 'view', 'scheme', 'customColors', 'activeEntries', 'referenceLines', 'xAxisTicks', 'yAxisTicks'])(
    'serializes the %s prop of ds-area-chart',
    name => {
      expect(serializeJsonProps('ds-area-chart', { [name]: [1] })[name]).toBe('[1]')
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
