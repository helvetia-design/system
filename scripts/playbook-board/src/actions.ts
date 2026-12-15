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
    id: 'apl-transform',
    label: 'Transform from APL',
    icon: 'copy',
    description: 'Map an App Pattern Library component onto the DS and write the plan into its Jira ticket.',
    skill: 'ds-apl-transform',
    fields: ['name', 'notes'],
    required: ['name'],
    arg: 'name',
    nameLabel: 'APL demo page or component',
    namePlaceholder: 'https://www.helvetia.com/corp/app-patternlibrary/theme-demo/bottom-sheet',
  },
  {
    id: 'review-pr',
    label: 'Review PR',
    icon: 'pr',
    description: 'Review a PR or resolve its conflicts.',
    variants: [
      { id: 'review', label: 'Review', skill: 'ds-review-pr' },
      { id: 'rescue', label: 'Rescue (conflicts)', skill: 'ds-rescue-pr' },
    ],
    fields: ['issue', 'notes'],
    required: ['issue'],
    arg: 'issue',
  },
  {
    id: 'audit-component',
    label: 'Audit component',
    icon: 'shield',
    description: 'Check components against the DS guidelines: a11y, tokens, lint, polish and docs.',
    skill: 'ds-audit-component',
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
  group: 'Run' | 'Review' | 'GitHub' | 'Build' | 'Audit' | 'Check'
  /** Shell command run in a new terminal. Fixed here: the panel never sends a command. */
  command?: string
  /** Claude skill or command started in a new session as `/<skill> <arg>`. */
  skill?: string
  /** PR comment that triggers a workflow, posted on the current branch's PR as `<comment> <arg>`. */
  comment?: string
  /** The skill's or comment's argument field. */
  arg?: { label: string; placeholder: string; required?: boolean }
}

export const SCRIPTS: Script[] = [
  {
    id: 'start',
    label: 'Dev server',
    command: 'node scripts/playbook-board/serve.mjs pnpm run start',
    icon: 'play',
    group: 'Run',
    description: 'Build styles and serve the core components in an Orca browser tab.',
  },
  {
    id: 'docs',
    label: 'Storybook',
    command: 'node scripts/playbook-board/serve.mjs pnpm run docs',
    icon: 'book',
    group: 'Run',
    description: 'Build core and serve the docs on the first free port from 6006, in an Orca browser tab.',
  },
  {
    id: 'toky',
    label: 'Toky',
    command: 'node scripts/playbook-board/serve.mjs pnpm run toky',
    icon: 'flask',
    group: 'Run',
    description: 'Run Toky, the token change app, locally in an Orca browser tab.',
  },
  {
    id: 'ci-fix',
    label: 'Fix CI',
    skill: 'ds-ci-fix',
    icon: 'hammer',
    group: 'Review',
    description:
      "Fix the current PR's failing CI: lists every failure with its fix, fixes the branch's own, walks the visual diffs.",
  },
  {
    id: 'snapshot',
    label: 'Snapshot',
    comment: '/snapshot',
    icon: 'pr',
    group: 'GitHub',
    description: "Publish a snapshot release of the current branch's PR to npm.",
  },
  {
    id: 'preview',
    label: 'Preview',
    comment: '/preview',
    icon: 'pr',
    group: 'GitHub',
    description: "Deploy a Storybook preview of the current branch's PR (owners and members only).",
  },
  {
    id: 'update-screenshots',
    label: 'Update screenshots',
    comment: '/update-screenshots',
    icon: 'pr',
    group: 'GitHub',
    description: "Let CI rewrite the visual baselines of the current branch's PR and commit them.",
    arg: { label: 'Components without ds- (empty: all)', placeholder: 'button, popup --all' },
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
    id: 'ponytail-audit',
    label: 'Ponytail audit',
    skill: 'ponytail:ponytail-audit',
    icon: 'scan',
    group: 'Audit',
    description: 'Quality audit of the repo: bugs, security holes and what breaks under load.',
    arg: { label: 'Folder or package (empty: whole repo)', placeholder: 'packages/core' },
  },
  {
    id: 'material-gap',
    label: 'Material gap',
    skill: 'ds-component-material-gap',
    icon: 'scan',
    group: 'Audit',
    description: 'Compare a component with its Angular Material equivalent: what is missing, with a proposed verdict.',
    arg: { label: 'Component', placeholder: 'ds-badge', required: true },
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
