const STACK_KEY = Symbol.for('helvetia-design.ds-modal.open-stack')

// The dist and dist-custom-elements bundles each carry a copy of this module, so the stack lives on globalThis.
const openModals = (): HTMLDsModalElement[] => {
  const scope = globalThis as unknown as Record<symbol, HTMLDsModalElement[] | undefined>
  return (scope[STACK_KEY] ??= [])
}

// Declarative modals connect in an arbitrary order, so `byDocumentOrder` slots them in before the first open modal that follows them in the DOM.
export const pushOpenModal = (modal: HTMLDsModalElement, byDocumentOrder = false): void => {
  const stack = openModals()
  if (stack.includes(modal)) return
  const index = byDocumentOrder
    ? stack.findIndex(other => modal.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING)
    : -1
  if (index === -1) stack.push(modal)
  else stack.splice(index, 0, modal)
}

export const removeOpenModal = (modal: HTMLDsModalElement): void => {
  const stack = openModals()
  const index = stack.indexOf(modal)
  if (index !== -1) stack.splice(index, 1)
}

export const topmostOpenModal = (): HTMLDsModalElement | undefined => {
  const stack = openModals()
  return stack[stack.length - 1]
}
