import tokens from '@helvetia-design/tokens/dist/docs/base.tokens.json'
import React from 'react'
import { Clipboard } from '../Clipboard'

type MotionToken = {
  name: string
  $value: string
  $description?: string
  $extensions?: Record<string, string>
}

const motion = tokens['🔗 Alias']['🎞️ Motion'] as Record<'Duration' | 'Easing', Record<string, MotionToken>>

/** Alias motion tokens from the docs JSON: durations (with their reduced-motion value) or easings. */
export const TokensMotion = ({ group }: { group: 'Duration' | 'Easing' }): React.ReactElement => {
  const list = motion[group]
  const isDuration = group === 'Duration'
  return (
    <table className="sb-unstyled my-xl ds-table tokens" style={{ width: '100%' }}>
      <thead>
        <tr>
          <th style={{ width: '100%' }}>Token & Description</th>
          <th style={{ minWidth: '220px' }}>Value</th>
          {isDuration && <th style={{ minWidth: '140px' }}>Reduced motion</th>}
        </tr>
      </thead>
      {Object.keys(list).map(key => {
        const item = list[key]
        const reduced = item.$extensions?.['com.helvetia.reducedMotion'] ?? item.$value
        return (
          <tbody key={key}>
            <tr>
              <td style={{ verticalAlign: 'top' }} className="border-none">
                <Clipboard label={item.name} value={`var(--${item.name})`} />
              </td>
              <td style={{ verticalAlign: 'top' }} className="border-none">
                <p className="mt-none mb-xs text-sm font-weight-bold py-2xs">{item.$value}</p>
              </td>
              {isDuration && (
                <td style={{ verticalAlign: 'top' }} className="border-none">
                  <p className="mt-none mb-xs text-sm py-2xs">{reduced}</p>
                </td>
              )}
            </tr>
            <tr>
              <td colSpan={isDuration ? 3 : 2} className="border-bottom-grey">
                <p className="m-none text-sm mb-sm">{item.$description}</p>
              </td>
            </tr>
          </tbody>
        )
      })}
    </table>
  )
}
