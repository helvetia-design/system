/**
 * Calls `onChange` whenever a descendant is added or removed, or one of `attributes` changes on any descendant.
 *
 * Returns a disconnect function to call from `disconnectedCallback`.
 */
export function watchSubtree(el: HTMLElement, attributes: string[], onChange: () => void): () => void {
  // Node's SSR mock-doc (used by `@helvetia-design/core/hydrate`) has no MutationObserver.
  if (typeof MutationObserver === 'undefined') return () => {}
  const observer = new MutationObserver(onChange)
  observer.observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: attributes })
  return () => observer.disconnect()
}
