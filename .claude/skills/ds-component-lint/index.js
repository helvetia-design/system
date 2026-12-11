#!/usr/bin/env node

const { lintComponent } = require('./implementation')

async function main() {
  const args = process.argv.slice(2)

  if (args.length === 0) {
    console.log('Usage: ds-component-lint <component-name> [--fix]')
    console.log('Example: ds-component-lint button')
    console.log('         ds-component-lint button --fix')
    process.exit(1)
  }

  const componentName = args[0]
  const shouldFix = args.includes('--fix')

  try {
    await lintComponent(componentName, shouldFix)
  } catch (error) {
    console.error('Error:', error.message)
    process.exit(1)
  }
}

main()
