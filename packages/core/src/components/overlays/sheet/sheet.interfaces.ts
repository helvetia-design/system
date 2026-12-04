import { CONTAINER_VARIANTS, ContainerVariant } from '@utils'

export type SheetContainerSize = Exclude<ContainerVariant, 'default'>
// Sheet never accepted `default`; keep its existing subset.
export const SHEET_CONTAINER_SIZES = CONTAINER_VARIANTS.filter(v => v !== 'default') as SheetContainerSize[]
