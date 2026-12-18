const warned = new WeakMap<HTMLElement, Set<string>>()

/** Console-warns `message` once per host instance. */
export const warnOnce = (host: HTMLElement, message: string): void => {
  const seen = warned.get(host) ?? warned.set(host, new Set()).get(host)!
  if (seen.has(message)) return
  seen.add(message)
  console.warn(message)
}
