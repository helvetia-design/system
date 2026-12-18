/** Container variants shared by ds-container, app-navbar, app-footer, drawer and sheet. `default`, `compact`, `fluid` are deprecated. */
export const CONTAINER_VARIANTS = ['page', 'narrow', 'full', 'default', 'fluid', 'compact'] as const
export type ContainerVariant = (typeof CONTAINER_VARIANTS)[number]

const DEPRECATED_CONTAINERS = { default: 'page', compact: 'narrow', fluid: 'full' } as const

/** Maps a deprecated container value (`default`, `compact`, `fluid`) to its replacement. */
export const resolveContainer = (value?: string): string | undefined =>
  DEPRECATED_CONTAINERS[value as keyof typeof DEPRECATED_CONTAINERS] ?? value

const warned = new WeakSet<HTMLElement>()

/** Warns once per instance when a deprecated container value is used. */
export const warnDeprecatedContainer = (host: HTMLElement, tag: string, value?: string): void => {
  const next = DEPRECATED_CONTAINERS[value as keyof typeof DEPRECATED_CONTAINERS]
  if (!next || warned.has(host)) return
  warned.add(host)
  console.warn(`[${tag}] container="${value}" is deprecated. Use "${next}". Removed in next major.`)
}
