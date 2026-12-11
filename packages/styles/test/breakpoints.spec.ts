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
    ['from-xl', '(width >= 90em)'],
    ['until-md', '(width < 48em)'],
    ['until-lg', '(width < 64em)'],
    ['until-xl', '(width < 90em)'],
    ['md-only', '(width >= 48em) and (width < 64em)'],
    ['lg-only', '(width >= 64em) and (width < 90em)'],
    // deprecated mixins keep working, now em (tablet starts at 768, was 769)
    ['tablet', '(width >= 48em)'],
    ['mobile', '(width < 48em)'],
    ['touch', '(width < 64em)'],
    ['desktop', '(width >= 64em)'],
    ['tablet-only', '(width >= 48em) and (width < 64em)'],
    ['desktop-xl', '(width >= 90em)'],
    ['high-definition', '(width >= 80em)'],
  ])('@include %s -> %s', (mixin, query) => {
    expect(scss(`a { @include ${mixin} { color: red; } }`)).toContain(`@media screen and ${query}`)
  })

  it('from/until/between/bp() convert px to em', () => {
    expect(scss(`a { @include from(768px) { b: c } }`)).toContain('(width >= 48em)')
    expect(scss(`a { @include until(1024px) { b: c } }`)).toContain('(width < 64em)')
    expect(scss(`a { @include between(768px, 1024px) { b: c } }`)).toContain('(width >= 48em) and (width < 64em)')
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
    ['xl:hidden', '(width >= 90em)'],
    ['mobile:hidden', '(width < 48em)'],
    ['tablet:hidden', '(width >= 48em)'],
    ['tablet-only:hidden', '(width >= 48em) and (width < 64em)'],
    ['touch:hidden', '(width < 64em)'],
    ['desktop:hidden', '(width >= 64em)'],
    ['desktop-lg:hidden', '(width >= 80em)'],
    ['desktop-2xl:hidden', '(width >= 120em)'],
  ])('%s -> %s', async (cls, query) => {
    const out = await css(cls)
    expect(out).toContain(`@media screen and ${query}`)
    expect(out).not.toMatch(/\d+px\)/)
  })
})
