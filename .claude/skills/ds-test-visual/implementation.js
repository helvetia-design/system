const fs = require('fs')
const path = require('path')
const { globSync } = require('glob')
const { resolveComponentPath, resolveSubComponentPath } = require('../_shared/component-categories')

/** A family folder, or a sub-component folder inside one (`tab`). */
const componentDir = (repoRoot, name) => resolveComponentPath(repoRoot, name) || resolveSubComponentPath(repoRoot, name)

const REPO_ROOT = path.resolve(__dirname, '../../..')

async function testComponent(componentName, { dryRun = false, force = false, repoRoot = REPO_ROOT } = {}) {
  const componentPath = componentDir(repoRoot, componentName)

  if (!componentPath || !fs.existsSync(componentPath)) {
    throw new Error(`Component not found: ${componentName}`)
  }

  const tsxFiles = globSync(`${componentPath}/*.tsx`)

  if (tsxFiles.length === 0) {
    throw new Error(`No .tsx files found in ${componentName}`)
  }

  const componentInfo = parseComponent(tsxFiles[0])
  const files = generateTestFiles(repoRoot, componentName)
  const sections = new Set(files.sections)

  console.log(`\nds-test-visual: ${componentName}${dryRun ? ' (dry run)' : ''}\n`)
  console.log(`Fixture sections: ${files.sections.join(', ')}`)
  if (files.styleSections) console.log(`Style sections:   ${files.styleSections.join(', ')}`)
  console.log(
    `Detected: ${componentInfo.props.length} props, ${componentInfo.events.length} events, ` +
      `${componentInfo.slots.length} slots, ${componentInfo.parts.length} parts`,
  )

  const unshown = [...componentInfo.enumProps, ...componentInfo.stateProps]
    .map(p => p.name)
    .concat(componentInfo.slots.filter(s => s.name !== 'default').map(s => `slot ${s.name}`))
    .filter(name => ![...sections].some(id => id.includes(name.replace(/^slot /, ''))))
  if (unshown.length > 0) {
    console.log(`No section named after: ${[...new Set(unshown)].join(', ')} — check the fixture covers them`)
  }

  await formatAll(files.list, repoRoot)
  writeFiles(files.list, { dryRun, force, repoRoot })
}

function parseComponent(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8')
  const props = extractProps(content)

  return {
    path: filePath,
    props,
    enumProps: props.filter(p => p.decorators.includes('@OneOf')),
    stateProps: props.filter(p => STATE_NAMES.includes(p.name)),
    events: extractEvents(content),
    slots: extractSlots(content),
    parts: extractParts(content),
  }
}

const STATE_NAMES = ['disabled', 'loading', 'invalid', 'checked', 'selected', 'open', 'readonly', 'required']

function extractProps(content) {
  const propPattern = /@Prop\([^)]*\)((?:\s*@\w+\([^)]*\))*)\s*(?:readonly\s+)?(\w+)\??\s*[:=]/g
  return [...content.matchAll(propPattern)].map(m => ({ name: m[2], decorators: m[1] }))
}

function extractEvents(content) {
  return [...content.matchAll(/@Event\([^)]*\)\s*(?:readonly\s+)?(\w+)/g)].map(m => m[1])
}

function extractSlots(content) {
  const slots = []
  const seen = new Set()
  for (const m of content.matchAll(/<slot\b([^>]*)\/?>/g)) {
    const name = /name="([^"]+)"/.exec(m[1])?.[1] ?? 'default'
    if (!seen.has(name)) {
      slots.push({ name })
      seen.add(name)
    }
  }
  return slots
}

function extractParts(content) {
  return [...content.matchAll(/@part\s+([\w-]+)/g)].map(m => m[1])
}

function generateTestFiles(repoRoot, componentName) {
  const componentPath = componentDir(repoRoot, componentName)
  const testDir = path.join(componentPath, 'test')
  const urlDir = componentUrlDir(componentPath)

  const sections = readVariantsFromFixture(path.join(testDir, `${componentName}.visual.html`))
  const stylePath = path.join(testDir, `${componentName}.style.html`)
  const styleSections = fs.existsSync(stylePath) ? readVariantsFromFixture(stylePath) : null
  const split = styleSections !== null && styleSections.join() !== sections.join()
  const hostList = split ? 'HOST_VARIANTS' : 'VARIANTS'

  const list = [
    {
      path: path.join(testDir, `${componentName}.variants.ts`),
      type: 'variants',
      content: generateVariantsTs(componentName, split ? styleSections : sections, split ? sections : null),
    },
    {
      path: path.join(testDir, `${componentName}.visual.play.ts`),
      type: 'visual',
      content: generateVisualPlayTs(componentName, urlDir, styleSections !== null, hostList),
    },
  ]

  if (hasShadowRoot(componentPath)) {
    list.push({
      path: path.join(testDir, `${componentName}.ssr.play.ts`),
      type: 'ssr',
      content: generateSsrPlayTs(componentName, urlDir, hostList),
    })
  }

  return { list, sections, styleSections }
}

/** CSS-only components (no `.host.scss`) have no shadow root to hydrate, so no SSR test. */
function hasShadowRoot(componentPath) {
  return globSync(`${componentPath}/*.host.scss`).length > 0
}

/** The dev server mirrors the source tree, so the URL carries the category folder. */
function componentUrlDir(componentPath) {
  const idx = componentPath.indexOf(`${path.sep}components${path.sep}`)
  return componentPath
    .slice(idx)
    .split(path.sep)
    .join('/')
    .replace(/\/[^/]+$/, '')
}

function readVariantsFromFixture(fixturePath) {
  if (!fs.existsSync(fixturePath)) {
    throw new Error(
      `Missing visual fixture: ${fixturePath}\n` +
        'The build step writes test/<name>.visual.html (ds-component-implement).\n' +
        'Ask for it before generating visual tests; do not author it here.',
    )
  }
  const html = fs.readFileSync(fixturePath, 'utf-8')
  const ids = [...new Set([...html.matchAll(/data-testid="([^"]+)"/g)].map(m => m[1]))]
  if (ids.length === 0) {
    throw new Error(`No <section data-testid="..."> found in ${fixturePath}: nothing to screenshot.`)
  }
  return ids
}

const list = values => `[${values.map(v => `'${v}'`).join(', ')}] as const`

function generateVariantsTs(componentName, variants, hostVariants) {
  const host = hostVariants ? `\nexport const HOST_VARIANTS = ${list(hostVariants)}\n` : ''
  return `export const TAG = '${componentName}'\n\nexport const VARIANTS = ${list(variants)}\n${host}`
}

function generateVisualPlayTs(componentName, urlDir, hasStyle, hostList) {
  const imports = hostList === 'HOST_VARIANTS' ? 'HOST_VARIANTS, TAG, VARIANTS' : 'TAG, VARIANTS'
  const style = hasStyle
    ? `test.describe('style', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.setupVisualTest(\`${urlDir}/\${TAG}/test/\${TAG}.style.html\`)
  })

  VARIANTS.forEach(variant => {
    test(variant, async ({ page }) => {
      const el = page.getByTestId(variant)
      await expectScreenshot(el, image(\`style-\${variant}\`))
    })
  })
})

`
    : ''

  return `import { expectScreenshot, screenshot, test } from '@helvetia-design/playwright'
import { ${imports} } from './${componentName}.variants'

const image = screenshot(TAG)

${style}test.describe('host', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.setupVisualTest(\`${urlDir}/\${TAG}/test/\${TAG}.visual.html\`)
  })

  ${hostList}.forEach(variant => {
    test(variant, async ({ page }) => {
      const el = page.getByTestId(variant)
      await expectScreenshot(el, image(variant))
    })
  })
})
`
}

function generateSsrPlayTs(componentName, urlDir, hostList) {
  return `import { expectScreenshot, setupSsrVisualTest, test, visualBaseline } from '@helvetia-design/playwright'
import { renderToString } from '@helvetia-design/core/hydrate'
import { ${[hostList, 'TAG'].sort().join(', ')} } from './${componentName}.variants'

const baseline = visualBaseline(TAG)
const PAGE_URL = \`${urlDir}/\${TAG}/test/\${TAG}.visual.html\`

test.describe('ssr', () => {
  ${hostList}.forEach(variant => {
    test(variant, async ({ page }) => {
      const ssr = await setupSsrVisualTest(page, PAGE_URL, renderToString)
      const el = page.getByTestId(variant)

      await expectScreenshot(el, baseline(variant))
      await ssr.hydrate()
      await expectScreenshot(el, baseline(variant))
    })
  })
})
`
}

async function formatAll(files, repoRoot) {
  const prettier = require('prettier')
  for (const file of files) {
    const options = (await prettier.resolveConfig(path.join(repoRoot, 'package.json'))) ?? {}
    file.content = await prettier.format(file.content, { ...options, filepath: file.path })
  }
}

function writeFiles(files, { dryRun, force, repoRoot }) {
  const rel = p => path.relative(repoRoot, p)
  let written = 0
  console.log('')
  for (const file of files) {
    const exists = fs.existsSync(file.path)
    const lines = file.content.trimEnd().split('\n').length
    if (exists && !force) {
      console.log(`  skip   ${rel(file.path)} (exists; --force overwrites)`)
      continue
    }
    const verb = dryRun ? (exists ? 'would overwrite' : 'would write') : exists ? 'overwrite' : 'write'
    console.log(`  ${verb} ${rel(file.path)} (${lines} lines, ${file.type})`)
    if (dryRun) {
      console.log(file.content.replace(/^/gm, '    | '))
      continue
    }
    fs.writeFileSync(file.path, file.content)
    written++
  }
  if (!dryRun) console.log(`\n${written} file(s) written. Visual snapshots compare in CI only.`)
}

module.exports = {
  testComponent,
}
