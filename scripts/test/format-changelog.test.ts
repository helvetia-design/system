import { describe, expect, it } from 'vitest'

const { formatVersionBlock } = await import('../format-changelog.mjs')

const block = `## 1.2.0

### Minor Changes

- **card**: ⭐ New \`href\` prop (see docs). ( [#1](https://x/1))<!-- author:a -->
  **button**: New \`foo\` prop.

- **card**: New wide layout. ( [#2](https://x/2))

- ⭐ ⚠️ **popup**: \`role\` is renamed to \`panelRole\`. ( [#4](https://x/4))

### Patch Changes

- **card**: No longer clips. ( null)

- **logo**: ⚠️ The default color is now \`primary\`. ( [#7](https://x/7))

- **core**: Internal improvements. ( [#5](https://x/5))

- **core**: Internal improvements. ( [#6](https://x/6))

- **deps**: dependency updates ( [#3](https://x/3))
  - a: 1 → 2
`

describe('formatVersionBlock', () => {
  it('groups lines by scope, lifts ⭐ lines into Highlights and ⚠️ lines into Migration, lists a repeated line once', () => {
    expect(formatVersionBlock(block)).toBe(`## 1.2.0

### 🌟 Highlights

- **card**: New \`href\` prop (see docs).
- **popup**: \`role\` is renamed to \`panelRole\`.

### ⚠️ Migration

- **logo**: The default color is now \`primary\`. ([#7](https://x/7))
- **popup**: \`role\` is renamed to \`panelRole\`. ([#4](https://x/4))

### ✨ Features

- **button**: New \`foo\` prop. ([#1](https://x/1))
- **card**
  - New \`href\` prop (see docs). ([#1](https://x/1))
  - New wide layout. ([#2](https://x/2))
- **popup**: \`role\` is renamed to \`panelRole\`. ([#4](https://x/4))

### 🩹 Fixes

- **card**: No longer clips.
- **core**: Internal improvements. ([#5](https://x/5))
- **logo**: The default color is now \`primary\`. ([#7](https://x/7))

### 🧱 Updated Dependencies

- **deps**: dependency updates ( [#3](https://x/3))
  - a: 1 → 2

### ❤️ Thank You

- [@a](https://github.com/a)

`)
  })

  it('puts the release intro under the version heading, above Highlights', () => {
    const intro =
      '**Bottom drawers for select and datepicker**\n\nSelect and datepicker open in a drawer on small screens.\n'
    expect(formatVersionBlock('## 1.3.0\n\n### Patch Changes\n\n- ⭐ **card**: No longer clips. ( null)\n', intro))
      .toBe(`## 1.3.0

**Bottom drawers for select and datepicker**

Select and datepicker open in a drawer on small screens.

### 🌟 Highlights

- **card**: No longer clips.

### 🩹 Fixes

- **card**: No longer clips.

`)
  })
})
