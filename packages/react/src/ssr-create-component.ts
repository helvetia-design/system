import { createElement, type CSSProperties, type ReactNode } from 'react'
import { createComponent as createStencilSsrComponent } from '@stencil/react-output-target/ssr'

const opaqueSsrStyle: CSSProperties = { display: 'contents' }

/**
 * Browser parsing consumes `<template shadowrootmode>` into a real shadow root
 * before React hydrates. Keep that markup as an opaque HTML blob so the
 * reconciler does not look for the template node and throw error 418.
 */
export function asOpaqueSsrMarkup(html: string): ReactNode {
  return createElement('div', {
    suppressHydrationWarning: true,
    style: opaqueSsrStyle,
    dangerouslySetInnerHTML: { __html: html },
  })
}

const JSON_ATTRIBUTE_PROPS: Record<string, readonly string[]> = {
  'ds-area-chart': [
    'data',
    'view',
    'scheme',
    'customColors',
    'activeEntries',
    'referenceLines',
    'xAxisTicks',
    'yAxisTicks',
  ],
  'ds-bar-chart': ['data', 'view', 'scheme', 'customColors', 'activeEntries'],
  'ds-line-chart': [
    'data',
    'view',
    'scheme',
    'customColors',
    'activeEntries',
    'referenceLines',
    'xAxisTicks',
    'yAxisTicks',
  ],
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

function hasOnlyDateXValues(data: unknown): boolean {
  if (!Array.isArray(data)) return false
  const items: unknown[] = data.flatMap((entry: unknown) =>
    isRecord(entry) && Array.isArray(entry['series']) ? entry['series'] : [],
  )
  return items.length > 0 && items.every(item => isRecord(item) && item['name'] instanceof Date)
}

/**
 * Stencil sets array and object props only on the server, so a Server Component loses them on hydration.
 * Props the component also accepts as JSON are written into the markup as JSON attributes instead.
 */
export function serializeJsonProps(tagName: string, props: Record<string, unknown>): Record<string, unknown> {
  const jsonProps = JSON_ATTRIBUTE_PROPS[tagName]
  if (!jsonProps) return props

  const serialized = { ...props }
  // JSON turns Date x values into ISO strings, which the `auto` scale type reads as ordinal.
  const autoScaleType = props['xScaleType'] === undefined || props['xScaleType'] === 'auto'
  if (
    (tagName === 'ds-line-chart' || tagName === 'ds-area-chart') &&
    autoScaleType &&
    hasOnlyDateXValues(props['data'])
  ) {
    serialized['xScaleType'] = 'time'
  }
  for (const name of jsonProps) {
    const value = serialized[name]
    if (value !== null && typeof value === 'object') {
      serialized[name] = JSON.stringify(value)
    }
  }
  return serialized
}

export function createComponent(options: Parameters<typeof createStencilSsrComponent>[0]) {
  const StencilComponent = createStencilSsrComponent(options) as (
    props: Record<string, unknown>,
  ) => Promise<ReactNode> | ReactNode

  return async function OpaqueSsrComponent(props: Record<string, unknown>) {
    const vnode = await StencilComponent(serializeJsonProps(options.tagName, props))
    const { renderToStaticMarkup } = await import('react-dom/server')
    return asOpaqueSsrMarkup(renderToStaticMarkup(vnode))
  }
}
