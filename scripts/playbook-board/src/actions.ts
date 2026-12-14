// The Playbooks and Scripts tabs' catalogs. Playbooks: one entry per tile, the playbook skill it starts and the form fields it shows.
// The subject (`name`) is free text; the panel only suggests component names the worker reads from packages/core/src/components.

/** `name` is the free-text subject: a component, package, foundation or URL (also a component that does not exist yet); `issue` a number, `notes` free text (url + selector for ds-recreate), `images` pasted screenshots. */
export type Field = 'name' | 'issue' | 'notes' | 'images'

/** One skill behind a tile that offers a choice (review / rescue / CI, deprecate / remove). */
export type Variant = { id: string; label: string; skill: string }

export type Action = {
  id: string
  label: string
  /** Key into the panel's icon set. */
  icon: string
  /** One line under the title on the Playbooks tab. */
  description: string
  /** The playbook skill, `/<skill> <arg>`. Tiles with `variants` have none. */
  skill?: string
  variants?: Variant[]
  fields: Field[]
  /** Fields that must be filled; the rest may stay empty. */
  required: Field[]
  /** The field the skill takes as its argument (`/ds-fix ds-card`, `/ds-review-pr 123`). */
  arg?: 'name' | 'issue'
  /** The `name` field's label and placeholder. */
  nameLabel?: string
  namePlaceholder?: string
}

export const ACTIONS: Action[] = [
  {
    id: 'new',
    label: 'New component',
    icon: 'puzzle',
    description: 'Plan, build and test a new component, or a breaking change.',
    skill: 'ds-new',
    fields: ['name', 'notes', 'images'],
    required: ['name'],
    arg: 'name',
    nameLabel: 'Component name or URL',
    namePlaceholder: 'ds-chip, or https://material.angular.io/components/chips',
  },
  {
    id: 'feature',
    label: 'Feature',
    icon: 'sparkles',
    description: 'Add a variant or additive change to a shipped component.',
    skill: 'ds-feature',
    fields: ['name', 'issue', 'notes', 'images'],
    required: ['name'],
    arg: 'name',
    nameLabel: 'Component, package or area',
    namePlaceholder: 'ds-card, ag-grid, tokens…',
  },
  {
    id: 'fix',
    label: 'Bug fix',
    icon: 'bug',
    description: 'Red test, root-cause fix and changeset for a shipped component.',
    skill: 'ds-fix',
    fields: ['name', 'issue', 'notes', 'images'],
    required: ['name'],
    arg: 'name',
    nameLabel: 'Component, package or area',
    namePlaceholder: 'ds-card, ag-grid, tokens…',
  },
  {
    id: 'figma',
    label: 'Figma',
    icon: 'palette',
    description: 'Mirror a shipped component into the Figma library.',
    skill: 'ds-figma',
    fields: ['name', 'notes'],
    required: ['name'],
    arg: 'name',
    nameLabel: 'Component',
    namePlaceholder: 'ds-card',
  },
  {
    id: 'design-research',
    label: 'Design research',
    icon: 'search',
    description: 'Research a design problem and publish options as a deck.',
    skill: 'ds-design-research',
    fields: ['name', 'notes', 'images'],
    required: ['name'],
    arg: 'name',
    nameLabel: 'Subject',
    namePlaceholder: 'A component, a foundation like animation, a page…',
  },
  {
    id: 'recreate',
    label: 'Recreate from another site',
    icon: 'copy',
    description: 'Scout an element from another site and plan its recreation.',
    skill: 'ds-recreate',
    fields: ['notes', 'images'],
    required: ['notes'],
  },
  {
    id: 'review-pr',
    label: 'Review PR',
    icon: 'pr',
    description: 'Review a PR, resolve its conflicts, or fix its CI.',
    variants: [
      { id: 'review', label: 'Review', skill: 'ds-review-pr' },
      { id: 'rescue', label: 'Rescue (conflicts)', skill: 'ds-rescue-pr' },
      { id: 'ci', label: 'Fix CI', skill: 'ds-ci-triage' },
    ],
    fields: ['issue', 'notes'],
    required: ['issue'],
    arg: 'issue',
  },
  {
    id: 'audit-sweep',
    label: 'Audit sweep',
    icon: 'shield',
    description: 'Audit components for a11y, tokens, lint, polish and docs.',
    skill: 'ds-audit-sweep',
    fields: ['name', 'notes'],
    required: [],
    arg: 'name',
    nameLabel: 'Components or family (empty: all)',
    namePlaceholder: 'ds-button, forms, all',
  },
]

/** One row of the Tools tab: a shell command run in a new terminal, or a Claude skill started in a new session. */
export type Script = {
  id: string
  label: string
  icon: string
  description: string
  group: 'Run' | 'Review' | 'Build' | 'Audit' | 'Check'
  /** Shell command run in a new terminal. Fixed here: the panel never sends a command. */
  command?: string
  /** Claude skill or command started in a new session as `/<skill> <arg>`. */
  skill?: string
  /** The skill's argument field. */
  arg?: { label: string; placeholder: string; required?: boolean }
  /** The skill works on one past run (a board): the row shows a picker. */
  run?: { required?: boolean }
}

export const SCRIPTS: Script[] = [
  {
    id: 'start',
    label: 'Dev server',
    command: 'pnpm run start',
    icon: 'play',
    group: 'Run',
    description: 'Build styles and serve the core components.',
  },
  {
    id: 'docs',
    label: 'Storybook',
    command: 'pnpm run docs',
    icon: 'book',
    group: 'Run',
    description: 'Build core and serve the docs on the first free port from 6006.',
  },
  {
    id: 'toky',
    label: 'Toky',
    command: 'pnpm run toky',
    icon: 'flask',
    group: 'Run',
    description: 'Run Toky, the token change app, locally.',
  },
  {
    id: 'ci-visual-review',
    label: 'CI visual review',
    skill: 'ds-ci-visual-review',
    icon: 'eye',
    group: 'Review',
    description: 'Walk the failing visual tests of the latest CI run: approve the new screenshot or fix the component.',
    arg: { label: 'PR number (empty: current branch)', placeholder: '571' },
  },
  {
    id: 'retro',
    label: 'Retro',
    skill: 'ds-retro',
    icon: 'history',
    group: 'Review',
    description: 'Learn from a past run: time and tokens of one step, with the edits that would speed it up.',
    arg: { label: 'Step', placeholder: '4 or 11.2', required: true },
    run: { required: true },
  },
  {
    id: 'build',
    label: 'Build all',
    command: 'pnpm run build',
    icon: 'hammer',
    group: 'Build',
    description: 'Build core, React, Angular, AG Grid and docs.',
  },
  {
    id: 'tokens',
    label: 'Tokens',
    command: 'pnpm run tokens',
    icon: 'droplet',
    group: 'Build',
    description: 'Rebuild the design tokens.',
  },
  {
    id: 'styles',
    label: 'Styles',
    command: 'pnpm run styles',
    icon: 'brush',
    group: 'Build',
    description: 'Rebuild the global styles.',
  },
  {
    id: 'a11y-audit',
    label: 'Accessibility audit',
    skill: 'ds-a11y-audit',
    icon: 'accessibility',
    group: 'Audit',
    description: 'Audit a component against WCAG 2.2 AA. Reports only, fixes nothing.',
    arg: { label: 'Component', placeholder: 'ds-button', required: true },
  },
  {
    id: 'tokens-audit',
    label: 'Token audit',
    skill: 'ds-tokens-audit',
    icon: 'droplet',
    group: 'Audit',
    description: 'Find wrong-layer, borrowed, missing and hardcoded tokens. Reports only.',
    arg: { label: 'Component or family', placeholder: 'ds-button', required: true },
  },
  {
    id: 'ponytail-audit',
    label: 'Ponytail audit',
    skill: 'ponytail:ponytail-audit',
    icon: 'scan',
    group: 'Audit',
    description: 'Quality audit of the repo: bugs, security holes and what breaks under load.',
    arg: { label: 'Folder or package (empty: whole repo)', placeholder: 'packages/core' },
  },
  {
    id: 'check',
    label: 'Check',
    // format:check, not format: a check must not rewrite files.
    command: 'pnpm lint && pnpm test && pnpm format:check && pnpm spell',
    icon: 'check',
    group: 'Check',
    description: 'Lint, unit tests, format check and spell check in one run, as the commit hook expects.',
  },
]
