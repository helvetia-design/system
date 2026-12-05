const warned = new WeakSet<HTMLElement>()

/** Warns once per instance when the deprecated `colsTablet` is used. */
export const warnDeprecatedColsTablet = (host: HTMLElement, tag: string, colsTablet?: number): void => {
  if (!colsTablet || colsTablet === 1 || warned.has(host)) return
  warned.add(host)
  console.warn(`[${tag}] colsTablet is deprecated. Use colsMd. Removed in next major.`)
}

/** Effective `md` column count: `colsMd` wins over the deprecated `colsTablet`. */
export const resolveColsMd = (md?: number, tablet?: number): number => md ?? tablet ?? 1
