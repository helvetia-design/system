import { createGenerator } from 'unocss'
import { describe, expect, it } from 'vitest'
import { responsiveVariants } from './responsive'

const css = async (cls: string) =>
  (
    await (
      await createGenerator({ variants: responsiveVariants, rules: [['p-lg', { padding: '1rem' }]] })
    ).generate(cls)
  ).css

describe('t-shirt viewport variants', () => {
  it.each([
    ['@sm', '0em'],
    ['@md', '48em'],
    ['@lg', '64em'],
    ['@xl', '100em'],
  ])('%s starts at %s', async (prefix, min) => {
    expect(await css(`${prefix}:p-lg`)).toContain(`@media screen and (min-width: ${min})`)
  })

  it('keeps the device prefixes', async () => {
    expect(await css('tablet:p-lg')).toContain('(min-width: 768px)')
  })
})
