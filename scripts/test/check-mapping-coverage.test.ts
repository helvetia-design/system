import { spawnSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const scripts = resolve(dirname(fileURLToPath(import.meta.url)), '../../.claude/skills/ds-figma-build/scripts')
const { compareValues, goneProps, parseSource, resolveEnum } = await import(resolve(scripts, 'lib/mapping.mjs'))
const run = (...args: string[]) =>
  spawnSync('node', [resolve(scripts, 'check-mapping-coverage.mjs'), ...args], { encoding: 'utf8' })

describe('compareValues', () => {
  it('names a code value the mapping lacks and an option code no longer has', () => {
    expect(compareValues(['sm', 'lg', 'xl'], ['sm', 'lg', 'md'])).toEqual({ absent: ['xl'], stale: ['md'] })
  })

  it('counts a value Figma names in figmaOptions as covered (the implicit default `base`)', () => {
    expect(compareValues(['base', 'sm'], ['sm'], ['base', 'sm'])).toEqual({ absent: [], stale: [] })
  })

  it('passes a removed value that already left figmaOptions, and fails one Figma still shows', () => {
    expect(compareValues(['sm'], ['sm', 'md'], ['sm']).stale).toEqual([])
    expect(compareValues(['sm'], ['sm', 'md'], ['sm', 'md']).stale).toEqual(['md'])
  })
})

describe('goneProps', () => {
  const rows = [
    { name: 'size', figmaPropertyType: 'variant' },
    { name: 'svg / src', figmaPropertyType: 'instance swap' },
    { name: 'position', figmaPropertyType: 'variant' },
    { name: 'label', figmaPropertyType: 'text' },
    { name: 'counterText', figmaPropertyType: 'excluded' },
    { name: '[excluded]', props: ['a'] },
  ]

  it('names a mapped prop that code no longer has, and skips text, excluded and group rows', () => {
    expect(goneProps(rows, ['size', 'svg'])).toEqual(['src', 'position'])
  })

  it('expects a deprecated row to outlive its prop', () => {
    expect(goneProps([{ name: 'big', figmaPropertyType: 'deprecated' }], [])).toEqual([])
  })
})

describe('parseSource', () => {
  const source = `
    /**
     * @part inner - The wrapper.
     * @part arrow - The arrow.
     */
    export class Demo {
      /** The size. */
      @Prop({ reflect: true })
      @OneOf(DEMO_SIZES)
      readonly size?: DemoSize

      @Prop() readonly i18n: { slide: string; of: string } = { slide: '', of: '' }
      @Prop() readonly mode: 'a' | 'b' = 'a'
      @Prop() readonly filter?: (value: string) => boolean
      @Prop() readonly items: string[] = []
      @Prop() readonly open = false
      @Prop() readonly ref: Demo.Ref

      /**
       * @deprecated Use size instead. Removed in 3.0.
       */
      @Prop() readonly big?: boolean

      // @Prop() readonly commentedOut?: string
      @State() hidden = false
    }`

  it('finds every @Prop, whatever its type looks like, and no commented-out or @State field', () => {
    expect(parseSource(source).props).toEqual(['size', 'i18n', 'mode', 'filter', 'items', 'open', 'ref', 'big'])
  })

  it('captures the type name only when the type is one word', () => {
    expect(parseSource(source).types).toEqual({
      size: 'DemoSize',
      i18n: undefined,
      mode: undefined,
      filter: undefined,
      items: undefined,
      open: undefined,
      ref: undefined,
      big: 'boolean',
    })
  })

  it('reads the @deprecated props and the @part tags', () => {
    expect(parseSource(source).deprecated).toEqual(['big'])
    expect(parseSource(source).parts).toEqual(['inner', 'arrow'])
  })
})

describe('resolveEnum', () => {
  const sources = [
    `export type DemoSize = (typeof DEMO_SIZES)[number] | undefined
     export type DemoMode = 'a' | 'b'
     export type DemoColor = (typeof DEMO_COLORS)[number]`,
    `export const DEMO_SIZES = ['sm', "lg"] as const
     export const DEMO_COLORS = [...BASE_COLORS, 'red'] as const`,
  ]

  it('reads the `as const` array behind the type, from any of the sources', () => {
    expect(resolveEnum('DemoSize', sources)).toEqual(['sm', 'lg'])
  })

  it('does not resolve a literal union, a spread array, an unknown type or no type', () => {
    expect(resolveEnum('DemoMode', sources)).toBeNull()
    expect(resolveEnum('DemoColor', sources)).toBeNull()
    expect(resolveEnum('Nope', sources)).toBeNull()
    expect(resolveEnum(undefined, sources)).toBeNull()
  })
})

describe('check-mapping-coverage CLI', () => {
  it('--drift drops the build-quality rows and keeps the coverage rows', () => {
    const full = run('accordion').stdout
    const drift = run('ds-accordion', '--drift').stdout
    expect(full).toMatch(/no focus state/)
    expect(drift).not.toMatch(/no focus state|text default/)
    expect(drift).toMatch(/ds-accordion: props/)
    expect(drift).toMatch(/ds-accordion: mapped props exist/)
  })

  it('exits 2 without a stack trace for an unknown component', () => {
    const { status, stderr } = run('no-such-component')
    expect(status).toBe(2)
    expect(stderr.trim()).toBe('No component folder found for "no-such-component"')
  })
})
