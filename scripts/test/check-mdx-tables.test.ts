// @ts-expect-error plain .mjs script, no types
import { fix, rawTables } from '../check-mdx-tables.mjs'

const table = '| A | B |\n| - | - |\n| `x` | ${y} |'

describe('check-mdx-tables', () => {
  it('finds a raw table, not one in <Markdown> or a code fence', () => {
    expect(rawTables(`# T\n\n${table}\n`)).toEqual([{ start: 2, end: 5 }])
    expect(rawTables(`<Markdown>\n  {\`\n${table}\n\`}\n</Markdown>`)).toEqual([])
    expect(rawTables(`\`\`\`md\n${table}\n\`\`\``)).toEqual([])
  })

  it('wraps the table, escapes the template literal and adds the import', () => {
    const out = fix(`import { Meta } from '@storybook/addon-docs/blocks'\n\n${table}\n`)
    expect(out).toBe(
      "import { Markdown, Meta } from '@storybook/addon-docs/blocks'\n\n<Markdown>\n  {`\n| A | B |\n| - | - |\n| \\`x\\` | \\${y} |\n`}\n</Markdown>\n",
    )
    expect(rawTables(out)).toEqual([])
  })
})
