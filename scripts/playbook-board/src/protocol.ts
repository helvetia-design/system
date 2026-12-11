// The panel <-> worker contract. The panel is plain HTML (src/panel.html), so this types the worker.
export type Status = 'todo' | 'working' | 'waiting' | 'human' | 'done' | 'blocked' | 'skipped'
export type Kind = 'main' | 'review' | 'isolate' | 'gate'
export type Item = {
  /** Playbook step: what it does, how it runs, the skill it loads, its `if:` condition. */
  label: string
  kind: Kind
  skill: string
  cond: string
  status: Status
  info: string
  at: number
  /** When the item last turned `working`; older boards and never-worked items have none. */
  startedAt?: number
  /** Context size when the item finished: the main session's, or the subagent's for review/isolate. */
  tokens?: number
}
/** What board.mjs writes to <workspace>/.playbook/boards/<session>.json: one entry per playbook step. */
export type Board = {
  /** The file name without .json: the Claude session id. */
  id: string
  /** The playbook skill's name (`fix`). */
  playbook: string
  /** The playbook's emoji (board.mjs PLAYBOOK_ICONS); older boards have none. */
  icon?: string
  /** The main session's latest context size. */
  tokens?: number
  name: string
  component: string
  steps: { items: Item[] }[]
  updatedAt: number
}

declare module 'orca' {
  interface PluginRequests {
    /** The focused workspace's boards, most recently updated first. */
    'board.get': { output: { boards: Board[] } }
    /** Deletes one board (its session's file); answers the boards left. */
    'board.clear': { input: { id: string }; output: { boards: Board[] } }
  }
  interface PluginPanelEvents {
    /** Posted when a board file changes or the focused workspace moves. */
    'board.changed': { boards: Board[] }
  }
}
