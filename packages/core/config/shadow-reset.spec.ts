import { readFileSync, existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { globSync } from 'glob'
import { describe, expect, it } from 'vitest'

const root = resolve(__dirname, '../src')
const shadowComponents = globSync('components/**/*.tsx', { cwd: root }).filter(file =>
  /@Component\(\{[^}]*shadow: true/s.test(readFileSync(resolve(root, file), 'utf8')),
)

describe('shadow reset', () => {
  it('finds the shadow components', () => {
    expect(shadowComponents.length).toBeGreaterThan(60)
  })

  // The reset ships inside each shadow root's component style, not as a global style (ADR 0044).
  it.each(shadowComponents)('%s styles use the reset first', file => {
    const source = readFileSync(resolve(root, file), 'utf8')
    const styleUrl = /styleUrl:\s*'([^']+)'/.exec(source)?.[1]
    expect(styleUrl, 'styleUrl').toBeTruthy()
    const styleFile = resolve(root, dirname(file), styleUrl!)
    expect(existsSync(styleFile), styleFile).toBe(true)
    const firstUse = /^@use\s+'([^']+)'/m.exec(readFileSync(styleFile, 'utf8'))?.[1]
    expect(resolve(dirname(styleFile), firstUse ?? ''), 'first @use').toBe(resolve(root, 'reset'))
  })
})
