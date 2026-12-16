// The panel <-> worker contract. The panel is plain HTML (src/panel.html), so this types the worker.
import type { Action, Script } from './actions'
import type { GraphStats, Usage } from './graph'
import type { Check } from './setup'
import type { Todo, Worktree } from './worktree'

/** One worktree's to-dos in the All worktrees view. */
export type WorktreeGroup = {
  workspaceId: string
  name: string
  branch: string | null
  current: boolean
  todos: Todo[]
  previews: Record<string, string>
}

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
  /** `phase`: the `### <Phase>` heading the step sits under in the playbook, if any. */
  steps: { phase?: string; items: Item[] }[]
  updatedAt: number
}

/** A launched session whose board file does not exist yet: shown as "starting". */
export type Pending = { terminalId: string; action: string; label: string; component: string; startedAt: number }
/** What the panel sends to `action.launch`; `images` are data URLs. */
export type LaunchInput = {
  action: string
  /** The sub-choice of a tile with `variants`. */
  variant?: string
  /** The subject: a component, package, foundation or URL. */
  name?: string
  issue?: string
  notes?: string
  images?: string[]
}

declare module 'orca' {
  interface PluginRequests {
    /** The focused workspace's boards, most recently updated first. */
    'board.get': { output: { boards: Board[] } }
    /** Deletes one board (its session's file); answers the boards left. */
    'board.clear': { input: { id: string }; output: { boards: Board[] } }
    /** The Playbooks tab's tiles and the focused workspace's component names (`ds-*`). */
    'action.catalog': { output: { actions: Action[]; components: string[] } }
    /** Starts a Claude session in the focused workspace with the playbook's prompt; rejects an unknown action or missing required field. */
    'action.launch': { input: LaunchInput; output: { terminalId: string } }
    /** Reveals the terminal of a board's session (its id); `focused` is false when none is known. */
    /** Resumes a board's Claude session (the board id) in a new terminal of the focused workspace. */
    'session.resume': { input: { id: string }; output: { terminalId: string } }
    'session.focus': { input: { id: string }; output: { focused: boolean } }
    /** The Tools tab's catalog and the scripts whose terminal is still open (script id -> terminal). */
    'script.list': { output: { scripts: Script[]; running: Record<string, string> } }
    /** Runs a catalog entry: its command in a new terminal, or its skill in a new Claude session (`arg` and
     *  `run` are the skill's inputs); either way the answer maps script id -> terminal. A GitHub comment is
     *  posted with `gh`, without a terminal; `posted` maps its script id -> the new comment's URL. */
    'script.run': {
      input: { id: string; arg?: string }
      output: { running: Record<string, string>; posted?: Record<string, string> }
    }
    /** Reveals a running script's terminal. */
    'script.focus': { input: { id: string }; output: { focused: boolean } }
    /** Closes a running script's terminal, stopping it. */
    'script.stop': { input: { id: string }; output: { running: Record<string, string> } }
    /** The installed plugin version and the setup checklist for the focused workspace. */
    'setup.status': { output: { version: string | null; checks: Check[] } }
    /** Runs the fixes of the named failing checks in one terminal. */
    'setup.fix': { input: { ids: string[] }; output: { terminals: string[] } }
    /** Updates the Claude Code plugins, graphify and dependencies, then reinstalls this panel, in one terminal. */
    'setup.update': { output: { terminals: string[] } }
    /** The Graph tab: graphify-out/graph.json's numbers (null: not built), commits since its build, and tool-call usage. */
    'graph.stats': { output: { graph: GraphStats | null; behind: number | null; usage: Usage } }
    /** Runs `pnpm graph` in a new terminal. */
    'graph.update': { output: { terminalId: string } }
    /** Opens graphify-out/graph.html, the interactive graph, in an Orca browser tab. */
    'graph.open': { output: { opened: boolean } }
    /** The Worktree tab: its summary and to-dos, and commits made since the summary (null: no summary). */
    // `have`: screenshot paths the panel already holds; their previews are not sent again.
    'worktree.get': {
      input: { have?: string[] }
      output: { worktree: Worktree; behind: number | null; previews: Record<string, string> }
    }
    /** Writes a new summary with headless Claude (Haiku) from the git log and diff against main. */
    'worktree.summarize': { output: { worktree: Worktree; behind: number | null } }
    /** Adds a to-do with an optional description and screenshots (data URLs, saved under .playbook/inbox/). */
    // Every todo.* request works on the focused worktree, or on `workspaceId`: another worktree of the same project.
    'todo.add': {
      input: { text: string; notes?: string; images?: string[]; kind?: string; prio?: string; workspaceId?: string }
      output: { worktree: Worktree }
    }
    /** The to-dos of every worktree of the focused one's project, focused first. */
    'worktree.all': { input: { have?: string[] }; output: { groups: WorktreeGroup[] } }
    /** Marks a to-do open or done. */
    'todo.set': { input: { id: number; status: 'todo' | 'done'; workspaceId?: string }; output: { worktree: Worktree } }
    'todo.remove': { input: { id: number; workspaceId?: string }; output: { worktree: Worktree } }
    /** Starts a new Claude session of the workspace with the to-do; marks it doing. */
    /** `as: 'issue'` starts the session to turn the to-do into a GitHub issue (ds-github-issue) instead of doing it. */
    'todo.start': {
      input: { id: number; as?: 'issue'; workspaceId?: string }
      output: { worktree: Worktree; terminalId: string }
    }
  }
  interface PluginPanelEvents {
    /** Posted when a board file changes or the focused workspace moves. */
    'board.changed': { boards: Board[] }
    /** Posted when a launch starts or an agent reports its session: board id -> terminal, and launches without a board yet. */
    'session.changed': { terminals: Record<string, string>; pending: Pending[] }
    /** Posted when .playbook/worktree.json changes (board.mjs `todo`, or another panel). */
    'worktree.changed': { worktree: Worktree }
    /** Posted when focus moves to another worktree: every tab that reads the worktree's files or terminals reloads. */
    'focus.changed': Record<string, never>
  }
}
