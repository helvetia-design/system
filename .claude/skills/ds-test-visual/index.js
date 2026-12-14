#!/usr/bin/env node

const { testComponent } = require('./implementation')

const USAGE = 'Usage: node .claude/skills/ds-test-visual/index.js <component-name> [--dry-run] [--force]'

async function main() {
  const args = process.argv.slice(2)
  const flags = new Set(args.filter(a => a.startsWith('--')))
  const names = args.filter(a => !a.startsWith('--'))
  const unknown = [...flags].filter(f => f !== '--dry-run' && f !== '--force')

  if (names.length !== 1 || unknown.length > 0) {
    console.log(USAGE)
    console.log('  --dry-run  print the plan and the file contents, write nothing')
    console.log('  --force    overwrite existing files')
    process.exit(1)
  }

  try {
    await testComponent(names[0], { dryRun: flags.has('--dry-run'), force: flags.has('--force') })
  } catch (error) {
    console.error('Error:', error.message)
    process.exit(1)
  }
}

main()
