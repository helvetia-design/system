import tokens from '@helvetia-design/tokens/dist/docs/base.tokens.json'
import React from 'react'
import { CssPropertyTable } from './helpers/CssPropertyTable'

export const CssResponsiveTable = ({ all = false }): React.ReactElement => {
  const obj = tokens['🔗 Alias']['📐 Breakpoint']

  const list = [
    { key: '@sm:', value: `from ${obj.Sm.$value}` },
    { key: '@md:', value: `from ${obj.Md.$value}` },
    { key: '@lg:', value: `from ${obj.Lg.$value}` },
    { key: '@xl:', value: `from ${obj.Xl.$value}` },
    // Deprecated device prefixes, kept for existing code
    ...(all
      ? [
          { key: 'mobile:', value: `to ${obj.Tablet.$value} (deprecated)` },
          { key: 'tablet:', value: `from ${obj.Tablet.$value} (deprecated)` },
          { key: 'touch:', value: `to ${obj.Desktop.$value} (deprecated)` },
          { key: 'desktop:', value: `from ${obj.Desktop.$value} (deprecated)` },
          { key: 'desktop-lg:', value: `from ${obj.DesktopLG.$value} (deprecated)` },
          { key: 'desktop-xl:', value: `from ${obj.DesktopXL.$value} (deprecated)` },
          { key: 'desktop-2xl:', value: `from ${obj.Desktop2XL.$value} (deprecated)` },
        ]
      : []),
  ].filter(item => item)

  return <CssPropertyTable keyValue={list} property={'width'} prefix={''} withoutProperty={true} />
}
