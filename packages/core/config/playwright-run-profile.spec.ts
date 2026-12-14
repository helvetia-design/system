import { describe, expect, it } from 'vitest'
import { playwrightRunProfile } from './playwright-run-profile.mjs'

const projects = [
  { name: '♿️ A11Y' },
  { name: '⚙️ Component' },
  { name: '🧬 SSR' },
  { name: '🖼️ Visual / 💻 Desktop Chrome' },
  { name: '🖼️ Visual / 📱 Mobile Chrome' },
]
const names = (profile: { projects: { name: string }[] }) => profile.projects.map(project => project.name)

describe('playwrightRunProfile', () => {
  it('runs locally with all workers, the dev server and no visual projects', () => {
    const profile = playwrightRunProfile({}, projects)

    expect(profile.workers).toBe('100%')
    expect(profile.reporter).toEqual([['list'], ['html']])
    expect(profile.forbidOnly).toBe(false)
    expect(profile.webServerCommand).toBe('cross-env DS_SILENT=true DS_SSR_TESTING=true pnpm start')
    expect(names(profile)).toEqual(['♿️ A11Y', '⚙️ Component', '🧬 SSR'])
  })

  it('keeps all workers on a local play:* run (CI=1) but serves the static build and forbids .only', () => {
    const profile = playwrightRunProfile({ CI: '1' }, projects)

    expect(profile.workers).toBe('100%')
    expect(profile.reporter).toEqual([['list'], ['html']])
    expect(profile.forbidOnly).toBe(true)
    expect(profile.webServerCommand).toBe('node ./web-server.js')
    expect(names(profile)).toEqual(['♿️ A11Y', '⚙️ Component', '🧬 SSR'])
  })

  it('limits the CI runner to 4 workers, blob and github reporters and all projects', () => {
    const profile = playwrightRunProfile({ CI: 'true', GITHUB_ACTIONS: 'true' }, projects)

    expect(profile.workers).toBe(4)
    expect(profile.reporter).toEqual([['blob'], ['github']])
    expect(profile.forbidOnly).toBe(true)
    expect(profile.webServerCommand).toBe('node ./web-server.js')
    expect(profile.projects).toEqual(projects)
  })

  it('enables the visual projects locally only behind DS_PLAY_VISUAL=1', () => {
    expect(names(playwrightRunProfile({ CI: '1', DS_PLAY_VISUAL: '1' }, projects))).toEqual(names({ projects }))
    expect(names(playwrightRunProfile({ CI: '1', DS_PLAY_VISUAL: '0' }, projects))).toEqual([
      '♿️ A11Y',
      '⚙️ Component',
      '🧬 SSR',
    ])
  })
})
