/**
 * Picks workers, reporter, web server and enabled projects for a Playwright run from the environment.
 *
 * @template {{ name?: string }} P
 * @param {Record<string, string | undefined>} env
 * @param {P[]} projects
 */
export function playwrightRunProfile(env, projects) {
  const runner = !!env.GITHUB_ACTIONS
  const ci = runner || !!env.CI
  const visual = runner || env.DS_PLAY_VISUAL === '1'
  return {
    workers: runner ? 4 : '100%',
    reporter: runner ? [['blob'], ['github']] : [['list'], ['html']],
    forbidOnly: ci,
    webServerCommand: ci ? 'node ./web-server.js' : 'cross-env DS_SILENT=true DS_SSR_TESTING=true pnpm start',
    projects: visual ? projects : projects.filter(project => !project.name?.startsWith('🖼️ Visual')),
  }
}
