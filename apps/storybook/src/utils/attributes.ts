import kebabCase from 'lodash/kebabCase'
import { components } from '../assets/data/components.json'

const findProp = (tag: string, propName: string) =>
  components.find(c => c.tag === tag)?.props?.find(p => p.name === propName)

const isDefaultTrue = (tag: string, propName: string): boolean => {
  const prop = findProp(tag, propName)
  return prop !== undefined && 'default' in prop && prop.default === 'true'
}

export const props = (args: any, tag?: string): string => {
  return Object.keys(args)
    .filter(key => !key.startsWith('on'))
    .filter(
      key =>
        (args[key] !== false || (tag !== undefined && isDefaultTrue(tag, key))) &&
        args[key] !== undefined &&
        args[key] !== null &&
        args[key] !== '',
    )
    .map(key => {
      const attr = (tag && findProp(tag, key)?.attr) || kebabCase(key)
      return args[key] === true ? `${attr}="true"` : `${attr}="${args[key]}"`
    })
    .join(' ')
}

/** Like `props`, and writes object and array args as JSON attributes. */
export const propsWithJson = (args: object, tag?: string): string => {
  const plain: Record<string, unknown> = {}
  const json: string[] = []
  Object.entries(args).forEach(([key, value]) => {
    if (key.startsWith('on') || typeof value === 'function') return
    if (value !== null && typeof value === 'object') {
      json.push(`${kebabCase(key)}='${JSON.stringify(value).replace(/'/g, '&#39;')}'`)
      return
    }
    plain[key] = value
  })
  return [props(plain, tag), ...json].filter(Boolean).join(' ')
}

export type CssClassArgs = Record<string, boolean | string | undefined | null>
export type CssClassMapping = Record<string, string>

/**
 * Parses a union type string into an array of values.
 * @param unionType - The union type string (e.g., "'primary' | 'secondary' | 'grey'")
 * @returns An array of string values
 */
const parseUnionType = (unionType: string): string[] =>
  unionType
    .split('|')
    .map(t => t.trim())
    .map(t => t.replace(/^["'](.*)["']$/, '$1'))
    .filter(t => t.length > 0 && t !== '""')

/**
 * Gets the prop type values from a component's property definition.
 * @param tag - The component tag name (e.g., 'ds-divider')
 * @param propName - The property name (e.g., 'color')
 * @returns An array of possible values for the prop
 */
export const getPropValues = (tag: string, propName: string): string[] => {
  const prop = findProp(tag, propName)
  if (!prop) return []

  return parseUnionType(prop.type)
}

/**
 * Creates CSS class mappings from a component's prop type.
 * @param tag - The component tag name (e.g., 'ds-divider')
 * @param propName - The property name to use in the mapping key (e.g., 'color')
 * @param classMapper - A function that maps each value to a CSS class (e.g., (v) => `is-${v}`)
 * @returns A CssClassMapping object
 *
 * @example
 * createCssMappings('ds-divider', 'color', (v) => `is-${v}`)
 * // Returns: { 'color.primary': 'is-primary', 'color.secondary': 'is-secondary', ... }
 */
export const createCssMappings =
  (tag: string) =>
  (propName: string, classMapper: (value: string) => string): CssClassMapping => {
    const values = getPropValues(tag, propName)

    // If the prop is a boolean, we can just return a single mapping for the "true" value
    if (values.length === 1 && values[0] === 'boolean') {
      return {
        [propName]: classMapper('true'),
      }
    }

    // For non-boolean props, we create a mapping for each possible value
    return values.reduce((acc, value) => {
      acc[`${propName}.${value}`] = classMapper(value)
      return acc
    }, {} as CssClassMapping)
  }

export const cssClasses = (mapping: CssClassMapping, args: CssClassArgs, baseClass = ''): string => {
  const classes = Object.keys(args)
    .filter(key => args[key] === true || (typeof args[key] === 'string' && args[key]?.length > 0))
    .map(key => (args[key] === true ? mapping[key] : mapping[`${key}.${args[key]}`]))
    .join(' ')

  if (classes.length === 0) {
    return baseClass ? `class="${baseClass}"` : ''
  }

  return `class="${baseClass}${baseClass && classes ? ' ' : ''}${classes}"`
}
