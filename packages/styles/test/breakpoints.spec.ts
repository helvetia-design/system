import { resolve } from 'node:path'
import { createGenerator } from 'unocss'
import { compileString } from 'sass'
import { describe, expect, it } from 'vitest'
import { presetDsUtilities } from '../src/preset'

const scss = (body: string) =>
  compileString(`@use 'mixins/breakpoint.mixin.scss' as *;\n${body}`, {
    loadPaths: [resolve(__dirname, '../src/scss'), resolve(__dirname, '../node_modules')],
  }).css.replace(/\s+/g, ' ')

describe('S1 · SCSS mixins emit em range syntax', () => {
  it.each([
    ['from-md', '(width >= 48em)'],
    ['from-lg', '(width >= 64em)'],
    ['from-xl', '(width >= 100em)'],
    ['until-md', '(width < 48em)'],
    ['until-lg', '(width < 64em)'],
    ['until-xl', '(width < 100em)'],
    ['md-only', '(width >= 48em) and (width < 64em)'],
    ['lg-only', '(width >= 64em) and (width < 100em)'],
  ])('@include %s -> %s', (mixin, query) => {
    expect(scss(`a { @include ${mixin} { color: red; } }`)).toContain(`@media screen and ${query}`)
  })

  it.each(['mobile', 'tablet', 'touch', 'desktop', 'widescreen', 'fullhd'])(
    'removed mixin @include %s no longer compiles',
    mixin => {
      expect(() => scss(`a { @include ${mixin} { color: red; } }`)).toThrow()
    },
  )

  it('bp() converts px to em', () => {
    expect(scss(`a { width: bp(1440px) }`)).toContain('width: 90em')
  })
})

describe('S1 · UnoCSS responsive variants emit em range syntax', () => {
  const css = async (...classes: string[]) =>
    (await (await createGenerator({ presets: [presetDsUtilities()] })).generate(classes.join(' '))).css.replace(
      /\s+/g,
      ' ',
    )

  it.each([
    ['md:hidden', '(width >= 48em)'],
    ['lg:hidden', '(width >= 64em)'],
    ['xl:hidden', '(width >= 100em)'],
    ['until-md:hidden', '(width < 48em)'],
    ['until-lg:hidden', '(width < 64em)'],
    ['until-xl:hidden', '(width < 100em)'],
  ])('%s -> %s', async (cls, query) => {
    const out = await css(cls)
    expect(out).toContain(`@media screen and ${query}`)
    expect(out).not.toMatch(/\d+px\)/)
  })

  it.each([
    'mobile:hidden',
    'tablet:hidden',
    'touch:hidden',
    'desktop:hidden',
    'tablet-only:hidden',
    'desktop-2xl:hidden',
  ])('removed variant %s emits no media query', async cls => {
    expect(await css(cls)).not.toContain('@media')
  })
})
