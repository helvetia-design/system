export interface HintCustomEvent<T> extends CustomEvent<T> {
  detail: T
  target: HTMLDsHintElement
}

export const HINT_COLORS = ['info', 'success', 'warning', 'danger'] as const
export type HintColor = (typeof HINT_COLORS)[number]
