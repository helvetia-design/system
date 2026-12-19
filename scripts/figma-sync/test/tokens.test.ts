import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  brandFilePath,
  computeTokenDiff,
  flattenTokens,
  listBrandNames,
  loadTokenFile,
  mergeBrandTree,
} from '../lib/tokens.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const TOKENS_DIR = resolve(__dirname, '../../../packages/tokens/tokens')

const base = {
  '🌐 Global': {
    '🌈 Color': {
      White: {
        $type: 'color',
        $value: { hex: '#FFFFFF' },
        $extensions: { 'com.figma.variableId': 'VariableID:1:1', 'com.figma.scopes': ['ALL_SCOPES'] },
      },
      Black: {
        $type: 'color',
        $value: { hex: '#000000' },
      },
    },
  },
  '🔗 Alias': {
    Background: {
      $type: 'color',
      $value: '{🌐 Global.🌈 Color.White}',
      $extensions: { 'com.figma.variableId': 'VariableID:1:2' },
    },
  },
}

const brandOverride = {
  '🌐 Global': {
    '🌈 Color': {
      White: { $type: 'color', $value: { hex: '#EEEEEE' } },
    },
  },
}

/**
 * mergeBrandTree deliberately carries $extensions forward from Base onto an
 * overridden leaf (variableId is reused, never minted — see the
 * "keeping the base $extensions" test below), but a brand override *file*
 * on disk never has $extensions of its own. Stripped comparison is what
 * makes "diff the merge, get back the override" a meaningful round-trip
 * property instead of an apples-to-oranges one.
 */
function stripExtensions(node) {
  if (Array.isArray(node)) return node.map(stripExtensions)
  if (typeof node !== 'object' || node === null) return node
  const result: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(node)) {
    if (key === '$extensions') continue
    result[key] = stripExtensions(value)
  }
  return result
}

describe('flattenTokens', () => {
  it('emits one Token per $value leaf, skipping group nodes', () => {
    const tokens = flattenTokens(base)

    expect(tokens).toHaveLength(3)
    expect(tokens.map(t => t.path)).toEqual([
      ['🌐 Global', '🌈 Color', 'White'],
      ['🌐 Global', '🌈 Color', 'Black'],
      ['🔗 Alias', 'Background'],
    ])
  })

  it('skips motion tokens (duration, cubicBezier, transition) — motion is code-only', () => {
    const tokens = flattenTokens({
      Motion: { $type: 'duration', $value: { value: 100, unit: 'ms' } },
      Easing: { $type: 'cubicBezier', $value: [0, 0, 1, 1] },
      Brand: { $type: 'color', $value: '#000d6e' },
    })
    expect(tokens.map(t => t.path)).toEqual([['Brand']])
  })

  it('carries variableId and scopes from the flat-keyed $extensions', () => {
    const [white] = flattenTokens(base)
    expect(white.variableId).toBe('VariableID:1:1')
    expect(white.figmaScopes).toEqual(['ALL_SCOPES'])
  })

  it('leaves variableId/figmaScopes undefined when never synced', () => {
    const [, black] = flattenTokens(base)
    expect(black.variableId).toBeUndefined()
    expect(black.figmaScopes).toBeUndefined()
  })

  it('parses a {Reference} string as a reference value, not a literal', () => {
    const [, , background] = flattenTokens(base)
    expect(background.value).toEqual({ kind: 'reference', path: ['🌐 Global', '🌈 Color', 'White'] })
  })

  it('parses a non-reference $value as a literal', () => {
    const [white] = flattenTokens(base)
    expect(white.value).toEqual({ kind: 'literal', value: { hex: '#FFFFFF' } })
  })

  it('carries com.helvetia.responsive from $extensions, undefined for a plain dimension token', () => {
    const withResponsive = {
      '🔗 Alias': {
        SpaceLg: {
          $type: 'dimension',
          $value: { value: 16, unit: 'px' },
          $extensions: {
            'com.helvetia.responsive': {
              mobile: { value: 16, unit: 'px' },
              tablet: { value: 24, unit: 'px' },
              desktop: { value: 32, unit: 'px' },
            },
          },
        },
        SpaceSm: { $type: 'dimension', $value: { value: 8, unit: 'px' } },
      },
    }
    const [spaceLg, spaceSm] = flattenTokens(withResponsive)
    expect(spaceLg.responsive).toEqual({
      mobile: { value: 16, unit: 'px' },
      tablet: { value: 24, unit: 'px' },
      desktop: { value: 32, unit: 'px' },
    })
    expect(spaceSm.responsive).toBeUndefined()
  })
})

// Fluid is a build-time flag (docs/adr/0059): Figma keeps Mobile and Desktop modes either way.
describe('com.helvetia.fluid', () => {
  const token = (extensions: Record<string, unknown>) => ({
    '🔗 Alias': {
      SpaceLg: { $type: 'dimension', $value: { value: 16, unit: 'px' }, $extensions: extensions },
    },
  })
  const responsive = {
    'com.helvetia.responsive': {
      mobile: { value: 16, unit: 'px' },
      tablet: { value: 24, unit: 'px' },
      desktop: { value: 32, unit: 'px' },
    },
  }

  it('flattens to the same entries as a stepped token', () => {
    expect(flattenTokens(token({ ...responsive, 'com.helvetia.fluid': true }))).toEqual(
      flattenTokens(token(responsive)),
    )
  })

  it('stays on the merged token when a brand overrides the responsive values', () => {
    const override = token({
      'com.helvetia.responsive': {
        mobile: { value: 8, unit: 'px' },
        tablet: { value: 12, unit: 'px' },
        desktop: { value: 16, unit: 'px' },
      },
    })
    const resolved = mergeBrandTree(token({ ...responsive, 'com.helvetia.fluid': true }), override)
    expect(resolved['🔗 Alias'].SpaceLg.$extensions['com.helvetia.fluid']).toBe(true)
  })
})

describe('mergeBrandTree', () => {
  it('overrides a leaf value while keeping the base $extensions (variableId reused, not minted)', () => {
    const resolved = mergeBrandTree(base, brandOverride)
    expect(resolved['🌐 Global']['🌈 Color'].White.$value).toEqual({ hex: '#EEEEEE' })
    expect(resolved['🌐 Global']['🌈 Color'].White.$extensions['com.figma.variableId']).toBe('VariableID:1:1')
  })

  it('copies through the base value for tokens the brand does not override', () => {
    const resolved = mergeBrandTree(base, brandOverride)
    expect(resolved['🌐 Global']['🌈 Color'].Black.$value).toEqual({ hex: '#000000' })
    expect(resolved['🔗 Alias'].Background.$value).toBe('{🌐 Global.🌈 Color.White}')
  })

  it('resolves identically to base when the brand file is empty (Zurich.tokens.json before any override)', () => {
    const resolved = mergeBrandTree(base, {})
    expect(resolved).toEqual(base)
  })

  it('round-trips through computeTokenDiff: diffing a merged tree against Base reproduces exactly the override that was merged in', () => {
    const resolved = mergeBrandTree(base, brandOverride)
    expect(stripExtensions(computeTokenDiff(base, resolved))).toEqual(brandOverride)
  })
})

// docs/plans/responsive-dimension-token-plan.md decision 7 — whole-token override only. Base's
// $extensions.com.helvetia.responsive would otherwise never reach mergeLeafExtensions's own
// override-file-carries-none case if there weren't a token to inherit *from* in the first place.
describe('mergeBrandTree — responsive dimension extension', () => {
  const baseWithResponsive = {
    '🔗 Alias': {
      SpaceLg: {
        $type: 'dimension',
        $value: { value: 16, unit: 'px' },
        $extensions: {
          'com.figma.variableId': { mobile: 'v1', tablet: 'v2', desktop: 'v3' },
          'com.helvetia.responsive': {
            mobile: { value: 16, unit: 'px' },
            tablet: { value: 24, unit: 'px' },
            desktop: { value: 32, unit: 'px' },
          },
        },
      },
    },
  }

  it('replaces com.helvetia.responsive wholesale when the override carries its own', () => {
    const override = {
      '🔗 Alias': {
        SpaceLg: {
          $type: 'dimension',
          $value: { value: 8, unit: 'px' },
          $extensions: {
            'com.helvetia.responsive': {
              mobile: { value: 8, unit: 'px' },
              tablet: { value: 12, unit: 'px' },
              desktop: { value: 16, unit: 'px' },
            },
          },
        },
      },
    }
    const resolved = mergeBrandTree(baseWithResponsive, override)
    expect(resolved['🔗 Alias'].SpaceLg.$extensions['com.helvetia.responsive']).toEqual({
      mobile: { value: 8, unit: 'px' },
      tablet: { value: 12, unit: 'px' },
      desktop: { value: 16, unit: 'px' },
    })
    // Base's variableId is still reused, never minted — same as the plain-color test above.
    expect(resolved['🔗 Alias'].SpaceLg.$extensions['com.figma.variableId']).toEqual({
      mobile: 'v1',
      tablet: 'v2',
      desktop: 'v3',
    })
  })

  it('drops com.helvetia.responsive when the override replaces $value without one of its own', () => {
    const override = {
      '🔗 Alias': {
        SpaceLg: { $type: 'dimension', $value: { value: 8, unit: 'px' } },
      },
    }
    const resolved = mergeBrandTree(baseWithResponsive, override)
    expect(resolved['🔗 Alias'].SpaceLg.$extensions['com.helvetia.responsive']).toBeUndefined()
  })

  it('keeps com.helvetia.responsive untouched for a token the brand does not override at all', () => {
    const resolved = mergeBrandTree(baseWithResponsive, {})
    expect(resolved['🔗 Alias'].SpaceLg.$extensions['com.helvetia.responsive']).toEqual(
      baseWithResponsive['🔗 Alias'].SpaceLg.$extensions['com.helvetia.responsive'],
    )
  })
})

describe('mergeBrandTree round-trips on the real Base + brand token files', () => {
  it('resolving then diffing a real brand file against Base reproduces the same sparse diff the raw file itself produces', () => {
    // Not "reproduces the raw override file" — a real brand file can contain
    // an entry whose $value happens to equal Base's (e.g. Zurich.tokens.json's
    // White, which is byte-identical to Base's White today), and
    // computeTokenDiff correctly treats that as no override at all. The
    // real round-trip invariant is against the *diffed* override, not the
    // raw file on disk.
    const realBase = loadTokenFile(resolve(TOKENS_DIR, 'Base.tokens.json'))

    for (const brandName of listBrandNames(TOKENS_DIR)) {
      const override = loadTokenFile(brandFilePath(TOKENS_DIR, brandName))
      const resolved = mergeBrandTree(realBase, override)
      const expected = stripExtensions(computeTokenDiff(realBase, override))
      const received = stripExtensions(computeTokenDiff(realBase, resolved))
      expect(received, `round-trip mismatch for brand ${brandName}`).toEqual(expected)
    }
  })

  it('flattening a resolved real brand tree yields one token per Base leaf, all with an explicit value', () => {
    const realBase = loadTokenFile(resolve(TOKENS_DIR, 'Base.tokens.json'))
    const baseTokenCount = flattenTokens(realBase).length

    for (const brandName of listBrandNames(TOKENS_DIR)) {
      const override = loadTokenFile(brandFilePath(TOKENS_DIR, brandName))
      const resolved = mergeBrandTree(realBase, override)
      expect(flattenTokens(resolved), `token count mismatch for brand ${brandName}`).toHaveLength(baseTokenCount)
    }
  })
})
