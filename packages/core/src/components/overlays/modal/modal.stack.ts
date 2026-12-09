const openModals: HTMLDsModalElement[] = []

export const pushOpenModal = (modal: HTMLDsModalElement): void => {
  if (!openModals.includes(modal)) openModals.push(modal)
}

export const removeOpenModal = (modal: HTMLDsModalElement): void => {
  const index = openModals.indexOf(modal)
  if (index !== -1) openModals.splice(index, 1)
}

export const topmostOpenModal = (): HTMLDsModalElement | undefined => openModals[openModals.length - 1]
