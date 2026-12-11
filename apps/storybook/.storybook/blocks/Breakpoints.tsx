import React from 'react'
import { DsAliasBreakpointLg, DsAliasBreakpointMd, DsAliasBreakpointXl } from '@helvetia-design/tokens'

export const Pixel = ({ children }): React.ReactElement => (
  <pre>
    <code>{children}</code>
  </pre>
)

export const Block = ({ label = '' }) => (
  <div className={`p-sm radius bg-${label ? 'green' : 'grey'}-2`}>
    <span className="font-weight-bold">{label || '-'}</span>
  </div>
)

// Columns: sm, md, lg, xl. `start` is the first column, `span` the column span.
const rows: { label: string; start: number; span: number }[] = [
  { label: 'from-md', start: 1, span: 3 },
  { label: 'from-lg', start: 2, span: 2 },
  { label: 'from-xl', start: 3, span: 1 },
  { label: 'until-md', start: 0, span: 1 },
  { label: 'until-lg', start: 0, span: 2 },
  { label: 'until-xl', start: 0, span: 3 },
  { label: 'md-only', start: 1, span: 1 },
  { label: 'lg-only', start: 2, span: 1 },
]

export const Breakpoints = () => (
  <table className="sb-unstyled ds-table w-full is-bordered my-lg">
    <thead>
      <tr>
        <th style={{ width: '25%' }}>
          sm
          <br /> up to <Pixel>{DsAliasBreakpointMd - 1}px</Pixel>
        </th>
        <th style={{ width: '25%' }}>
          md
          <br /> from <Pixel>{DsAliasBreakpointMd}px</Pixel>
        </th>
        <th style={{ width: '25%' }}>
          lg
          <br /> from <Pixel>{DsAliasBreakpointLg}px</Pixel>
        </th>
        <th>
          xl
          <br /> from <Pixel>{DsAliasBreakpointXl}px</Pixel>
        </th>
      </tr>
    </thead>
    <tbody>
      {rows.map(({ label, start, span }) => (
        <tr key={label}>
          {start > 0 && (
            <td colSpan={start}>
              <Block />
            </td>
          )}
          <td colSpan={span}>
            <Block label={label} />
          </td>
          {start + span < 4 && (
            <td colSpan={4 - start - span}>
              <Block />
            </td>
          )}
        </tr>
      ))}
    </tbody>
  </table>
)
