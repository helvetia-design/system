import { CONTAINER_VARIANTS } from '@utils'
export interface DrawerCustomEvent<T> extends CustomEvent<T> {
  detail: T
  target: HTMLDsDrawerElement
}

export const DRAWER_CONTAINERS = [...CONTAINER_VARIANTS] as const
export type DrawerContainer = (typeof DRAWER_CONTAINERS)[number]

export type DrawerPresentDetail = void
export type DrawerDismissDetail = void
