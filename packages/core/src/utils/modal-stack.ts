const STACK_KEY = Symbol.for('helvetia-design.ds-modal.open-stack')

// The dist and dist-custom-elements bundles each carry a copy of this module, so the stack lives on globalThis.
const openModals = (): HTMLDsModalElement[] => {
  const scope = globalThis as unknown as Record<symbol, HTMLDsModalElement[] | undefined>
  return (scope[STACK_KEY] ??= [])
}

export const pushOpenModal = (modal: HTMLDsModalElement): void => {
  const stack = openModals()
  if (!stack.includes(modal)) stack.push(modal)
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
