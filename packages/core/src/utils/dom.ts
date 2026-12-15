/**
 * The slotted children of `el` filtered by `predicate` — the `:scope > selector` pattern without `:scope`, which
 * Stencil's mock-doc query engine (used during SSR) doesn't support.
 * Scoped SSR has no shadow root: Stencil moves slotted nodes into the component's own markup, so they are
 * no longer `el.children`; accept descendants whose ancestors up to `el` are all `el`'s rendered elements
 * (scope class `sc-<tag>`), so content nested inside a slotted element does not count.
 */
export const directChildren = <T extends Element = Element>(el: Element, predicate: (child: Element) => boolean): T[] =>
  (el.shadowRoot ? Array.from(el.children) : Array.from(el.querySelectorAll('*')).filter(isSlottedInto(el))).filter(
    predicate,
  ) as T[]

const isSlottedInto = (el: Element) => {
  const scopeId = `sc-${el.tagName.toLowerCase()}`
  return (child: Element): boolean => {
    let parent = child.parentElement
    while (parent && parent !== el) {
      if (parent.tagName === el.tagName || !parent.classList.contains(scopeId)) return false
      parent = parent.parentElement
    }
    return parent === el
  }
}

/**
 * Copies the Stencil scope classes (`sc-ds-x`) of `root` to every descendant. Scoped SSR styles only elements that
 * carry them, which markup injected through `innerHTML` or a library lacks. With shadow DOM `root` has none.
 */
export const copyScopeClasses = (root: Element | null | undefined) => {
  const scope = root?.className.split(' ').filter(c => /^sc-.*[^-]$/.test(c) && !/-[hs]$/.test(c)) ?? []
  if (scope.length) root?.querySelectorAll('*').forEach(el => el.classList.add(...scope))
}

export const byTagName =
  (tagName: string) =>
  (child: Element): boolean =>
    child.tagName === tagName

export const getHeadingText = (el: Element): string =>
  el.querySelector('h1, h2, h3, h4, h5, h6')?.textContent?.trim() ?? ''

/**
 * Accessible name of a dialog: `label`, else the first slotted heading. Warns when both are missing.
 */
export const resolveDialogName = (el: Element, label: string | undefined, tag: string): string => {
  const name = label || getHeadingText(el)
  if (!name) {
    console.warn(`[${tag}] The dialog has no accessible name. Set \`label\` or slot a heading.`)
  }
  return name
}

/**
 * Whether the default slot receives content other than whitespace text.
 */
export const hasDefaultSlotContent = (el: Element): boolean =>
  Array.from(el.childNodes).some(node =>
    node.nodeType === Node.TEXT_NODE
      ? (node.textContent?.trim().length ?? 0) > 0
      : node.nodeType === Node.ELEMENT_NODE && !(node as Element).hasAttribute('slot'),
  )

// light-DOM text without aria-hidden/hidden subtrees and `exclude`; not a full accessible-name computation
export const getSlottedText = (node: Node, exclude?: Node): string =>
  Array.from(node.childNodes)
    .map(child => {
      if (child.nodeType === Node.TEXT_NODE) return child.textContent ?? ''
      const el = child as Element
      if (
        el === exclude ||
        el.nodeType !== Node.ELEMENT_NODE ||
        el.getAttribute('aria-hidden') === 'true' ||
        el.hasAttribute('hidden')
      ) {
        return ''
      }
      return getSlottedText(el, exclude)
    })
    .join('')
    .replace(/\s+/g, ' ')

/**
 * Wires each named tab-like item to the panel whose `for` matches its `name` via `aria-controls` /
 * `aria-labelledby`, generating `<idPrefix>-<n>` and `<idPrefix>-panel-<n>` ids where missing.
 */
export const linkItemsToPanels = (
  items: Array<HTMLElement & { name?: string }>,
  panels: Array<HTMLElement & { for?: string }>,
  idPrefix: string,
  nextId: () => number,
): void => {
  items.forEach(item => {
    if (!item.name) return
    if (!item.id) item.id = `${idPrefix}-${nextId()}`
    const panel = panels.find(p => p.for === item.name)
    if (panel) {
      if (!panel.id) panel.id = `${idPrefix}-panel-${nextId()}`
      item.setAttribute('aria-controls', panel.id)
      panel.setAttribute('aria-labelledby', item.id)
    }
  })
}

const INTERACTIVE_CONTENT_SELECTOR =
  'a[href], area[href], button, input, select, textarea, summary, iframe, audio[controls], video[controls], [contenteditable]:not([contenteditable="false"])'

/**
 * Whether the click landed on interactive content slotted into `host`, ignoring ancestors outside it.
 */
export const isSlottedInteractiveClick = (ev: Event, host: Element): boolean => {
  const match = (ev.target as Element | null)?.closest?.(INTERACTIVE_CONTENT_SELECTOR)
  return !!match && match !== host && host.contains(match)
}
