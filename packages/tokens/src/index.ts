import StyleDictionary from 'style-dictionary'
import { copy, ensureDir, pathExists } from 'fs-extra'
import { readFile } from 'fs/promises'
import { resolve } from 'path'

import { validateTypographyDeviceSize } from './validate-typography.js'
import { validateFluid } from './validate-fluid.js'

console.log(`
\x1b[35m┃\x1b[0m
\x1b[35m┃\x1b[0m  \x1b[1;37m🧩 Helvetia Design System\x1b[0m
\x1b[35m┃\x1b[0m  \x1b[90m🎨 Building Tokens Package\x1b[0m
\x1b[35m┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\x1b[0m
`)

import { registerCustomTransformers } from './transformers.js'
import { registerCustomFormatters } from './formatter.js'

registerCustomTransformers(StyleDictionary)
registerCustomFormatters(StyleDictionary)

import ConfigBase from './config.base.js'
import { createBrandConfig } from './config.brand.js'

// ADR-0037 decision 6 — every typography token's fontSize must resolve to a Device.Text.Size.*
// token. Runs against the raw source before Style Dictionary resolves references away.
const baseTokens = JSON.parse(await readFile('tokens/Base.tokens.json', 'utf-8'))
const typographyViolations = validateTypographyDeviceSize(baseTokens)
if (typographyViolations.length > 0) {
  console.error('\x1b[31m✖ Typography fontSize must resolve to a Device.Text.Size.* token:\x1b[0m')
  for (const { tokenPath, fontSize } of typographyViolations) {
    console.error(`  - ${tokenPath}.fontSize: ${JSON.stringify(fontSize)}`)
  }
  process.exit(1)
}

// CONTEXT.md "Fluid tokens": fluid min/max must match mobile/desktop, stay ≤ 2.5× (WCAG 1.4.4), snap to step.
const fluidViolations = validateFluid(baseTokens)
if (fluidViolations.length > 0) {
  console.error('\x1b[31m✖ Invalid com.helvetia.fluid tokens:\x1b[0m')
  for (const message of fluidViolations) console.error(`  - ${message}`)
  process.exit(1)
}

// Base build
const StyleDictionaryBase = new StyleDictionary(ConfigBase)
await StyleDictionaryBase.buildAllPlatforms()

// Brand builds — add new brand names here (must match tokens/<Name>.tokens.json)
const brands = ['OrangeVacations']
for (const brand of brands) {
  const { config, cleanup } = createBrandConfig(brand)
  try {
    const sd = new StyleDictionary(config, { verbosity: 'verbose' })
    await sd.buildAllPlatforms()
  } finally {
    cleanup()
  }
}

// copy generated files to css folder in core assets
const projectRoot = process.cwd()
const sourceDir = resolve(projectRoot, 'dist', 'css')
const targetDir = resolve(projectRoot, '..', 'core', 'www', 'assets', 'tokens')
const storybookTargetDir = resolve(projectRoot, '..', '..', 'apps', 'storybook', 'public', 'assets', 'css')

await ensureDir(targetDir)
await ensureDir(storybookTargetDir)
if (await pathExists(sourceDir)) {
  await copy(sourceDir, targetDir, { overwrite: true })
  await copy(sourceDir, storybookTargetDir, { overwrite: true })
} else {
  console.warn(`Tokens CSS directory not found at: ${sourceDir}`)
}
