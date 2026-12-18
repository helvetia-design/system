import tokens from '@helvetia-design/tokens/dist/docs/base.tokens.json'
import React from 'react'
import { CssPropertyTable } from './helpers/CssPropertyTable'

export const CssResponsiveTable = ({ all = false }): React.ReactElement => {
  const obj = tokens['🔗 Alias']['📐 Breakpoint']

  const list = [
    {
      key: 'md:',
      value: `from ${obj.MD.$value}`,
    },
    {
      key: 'lg:',
      value: `from ${obj.LG.$value}`,
    },
    {
      key: 'xl:',
      value: `from ${obj.XL.$value}`,
    },
    ...(all
      ? [
          {
            key: 'until-md:',
            value: `below ${obj.MD.$value}`,
          },
          {
            key: 'until-lg:',
            value: `below ${obj.LG.$value}`,
          },
          {
            key: 'until-xl:',
            value: `below ${obj.XL.$value}`,
          },
        ]
      : []),
  ]

  return <CssPropertyTable keyValue={list} property={'width'} prefix={''} withoutProperty={true} />
}
