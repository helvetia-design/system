import tokens from '@helvetia-design/tokens/dist/docs/base.tokens.json'
import React from 'react'
import { Clipboard } from '../Clipboard'

const ROOT_FONT_SIZE_PX = 16

type SpaceToken = {
  name: string
  $value: string
  $description?: string
  $extensions?: { 'com.helvetia.fluid'?: { min: string; max: string } }
}

const px = (rem: string) => `${parseFloat(rem) * ROOT_FONT_SIZE_PX}px`

const visibleSorted = (list: SpaceToken[]) =>
  list
    .filter(item => item.$value !== 'auto' && parseFloat(item.$value) > 0)
    .sort((a, b) => parseFloat(a.$value) - parseFloat(b.$value))

export const TokensSpacing = (): React.ReactElement => {
  const device = tokens['📱 Device']['↔️ Space'] as unknown as Record<string, SpaceToken>
  // Alias spacing is grouped one level deeper: Gap / Padding / Margin
  const alias = tokens['🔗 Alias']['↔️ Space'] as unknown as Record<string, Record<string, SpaceToken>>
  const items = [
    ...visibleSorted(Object.values(device)),
    ...visibleSorted(Object.values(alias).flatMap(group => Object.values(group))),
  ]

  return (
    <table className="sb-unstyled my-xl ds-table tokens" style={{ width: '100%' }}>
      <thead>
        <tr>
          <th style={{ width: '100%' }}>Token & Description</th>
          <th style={{ minWidth: '280px' }}>Value (360px → 1440px)</th>
          <th style={{ minWidth: '100px' }}></th>
        </tr>
      </thead>

      {items.map(item => {
        const fluid = item.$extensions?.['com.helvetia.fluid']
        return (
          <tbody key={item.name}>
            <tr className="border-bottom-grey">
              <td>
                <Clipboard label={item.name} value={`var(--${item.name})`} />
                {item.$description && <p className="mt-none mb-none text-sm">{item.$description}</p>}
              </td>
              <td>
                <p className="mt-none mb-none text-sm font-weight-bold py-2xs">
                  {fluid ? `${px(fluid.min)} → ${px(fluid.max)}` : px(item.$value)}
                </p>
              </td>
              <td className="flex justify-content-center">
                <div
                  className="radius bg-yellow-4"
                  style={{ width: `var(--${item.name})`, height: `var(--${item.name})` }}
                ></div>
              </td>
            </tr>
          </tbody>
        )
      })}
    </table>
  )
}
