import { describe, expect, it } from 'vitest'

const { formatVersionBlock } = await import('../format-changelog.mjs')

const block = `## 1.2.0

### Minor Changes

- **card**: ⭐ New \`href\` prop (see docs). ( [#1](https://x/1))<!-- author:a -->
  **button**: New \`foo\` prop.

- **card**: New wide layout. ( [#2](https://x/2))

### Patch Changes

- **card**: No longer clips. ( null)

- **deps**: dependency updates ( [#3](https://x/3))
  - a: 1 → 2
`

describe('formatVersionBlock', () => {
  it('groups lines by scope across changesets and lifts ⭐ lines into Highlights', () => {
    expect(formatVersionBlock(block)).toBe(`## 1.2.0

### 🌟 Highlights

- **card**: New \`href\` prop (see docs).

### ✨ Features

- **button**: New \`foo\` prop. ([#1](https://x/1))
- **card**
  - New \`href\` prop (see docs). ([#1](https://x/1))
  - New wide layout. ([#2](https://x/2))

### 🩹 Fixes

- **card**: No longer clips.

### 🧱 Updated Dependencies

- **deps**: dependency updates ( [#3](https://x/3))
  - a: 1 → 2

### ❤️ Thank You

- [@a](https://github.com/a)

`)
  })
})
