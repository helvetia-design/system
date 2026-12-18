import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { fluidValueToCss } from '../src/css-value'

const RANGE = { min: 360, max: 1440 }

describe('S3 · fluidValueToCss', () => {
  it('space LG 24→32, step 4px', () => {
    expect(fluidValueToCss(24, 32, RANGE, { value: 4, unit: 'px' })).toEqual({
      clamp: 'clamp(1.5rem, 1.3333rem + 0.7407vw, 2rem)',
      rounded: 'round(clamp(1.5rem, 1.3333rem + 0.7407vw, 2rem), 4px)',
    })
  })

  it('display 1 48→80, step 1px', () => {
    expect(fluidValueToCss(48, 80, RANGE, { value: 1, unit: 'px' })).toEqual({
      clamp: 'clamp(3rem, 2.3333rem + 2.963vw, 5rem)',
      rounded: 'round(clamp(3rem, 2.3333rem + 2.963vw, 5rem), 1px)',
    })
  })

  it('text MD 16→18 (gate decision 1)', () => {
    expect(fluidValueToCss(16, 18, RANGE, { value: 1, unit: 'px' }).clamp).toBe(
      'clamp(1rem, 0.9583rem + 0.1852vw, 1.125rem)',
    )
  })

  it('non-integer step is emitted verbatim', () => {
    expect(fluidValueToCss(24, 32, RANGE, { value: 0.5, unit: 'px' }).rounded).toMatch(/, 0\.5px\)$/)
  })

  it('non-px step keeps its unit', () => {
    expect(fluidValueToCss(24, 32, RANGE, { value: 0.25, unit: 'rem' }).rounded).toMatch(/, 0\.25rem\)$/)
  })
})

// Reads the generated dist/. turbo's `test` only builds dependencies, so rebuild here: a missing or
// stale dist must fail or refresh, never pass silently.
const dist = (file: string) => readFileSync(resolve(__dirname, '../dist', file), 'utf-8')
const CSS_FILES = [
  'css/base.tokens.css',
  'css/base.override.css',
  'css/orange-vacations.tokens.css',
  'css/orange-vacations.override.css',
]
const FLUID_VARS = [
  'text-size-5xl',
  'text-size-4xl',
  'text-size-3xl',
  'text-size-2xl',
  'text-size-xl',
  'text-size-md',
  'space-md',
  'space-lg',
  'space-xl',
  'space-2xl',
  'space-3xl',
  'space-4xl',
  'container-gutter-page',
  'container-gutter-narrow',
  'container-gutter-full',
].map(name => `--ds-device-${name}`)

describe('S4 · fluid emit in built CSS', () => {
  beforeAll(() => {
    execSync('pnpm run build', { cwd: resolve(__dirname, '..'), stdio: 'pipe' })
  }, 60_000)

  it.each(CSS_FILES)('%s: clamp at base, round() under @supports, never in @media', file => {
    const css = dist(file)
    const media = [...css.matchAll(/@media [^{]+\{([\s\S]*?)\n\}\n/g)].map(m => m[1]).join('\n')
    const supports = /@supports \(width: round\(1px, 1px\)\) \{([\s\S]*?)\n\}\n/.exec(css)?.[1] ?? ''
    for (const name of FLUID_VARS) {
      expect(css, name).toMatch(new RegExp(`^\\s*${name}: clamp\\(`, 'm'))
      expect(supports, name).toMatch(new RegExp(`^\\s*${name}: round\\(clamp\\(.+\\), \\dpx\\);`, 'm'))
      expect(media, name).not.toMatch(new RegExp(`^\\s*${name}:`, 'm'))
      for (const bp of ['mobile', 'tablet', 'desktop']) expect(css, `${name}-${bp}`).toContain(`${name}-${bp}:`)
    }
    expect(css).toContain('--ds-device-space-lg: clamp(1.5rem, 1.3333rem + 0.7407vw, 2rem);')
    expect(css).toContain('--ds-device-text-size-md: clamp(1rem, 0.9583rem + 0.1852vw, 1.125rem);')
    expect(css).toContain('--ds-device-container-gutter-page: clamp(1rem, -0.6667rem + 7.4074vw, 6rem);')
  })

  it.each(CSS_FILES)('%s: S3 container widths page/narrow/full', file => {
    const css = dist(file)
    expect(css).toContain('--ds-alias-container-width-page: var(--ds-global-dimension-container-7);')
    expect(css).toContain('--ds-alias-container-width-narrow: var(--ds-global-dimension-container-6);')
    expect(css).toContain('--ds-alias-container-width-full: var(--ds-global-dimension-container-full);')
    expect(css).toContain('--ds-alias-container-width-fluid: var(--ds-alias-container-width-full);')
    expect(css).toContain('--ds-alias-container-width-modal:')
  })

  it('stepped (non-fluid) device tokens still switch in @media', () => {
    expect(dist('css/base.tokens.css')).toMatch(/@media \(width >= 48em\)[\s\S]*--ds-device-container-space:/)
  })
})
