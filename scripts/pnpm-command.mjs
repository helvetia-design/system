// pnpm is pnpm.cmd on Windows, which spawn cannot start without a shell, and a shell would split
// arguments with spaces (a test name). There, run pnpm's own script with node; elsewhere spawn finds pnpm.
// npm_execpath is set when the caller runs as a pnpm script (`pnpm play:component`).
const execPath = process.env.npm_execpath ?? ''
const pnpmJs = process.platform === 'win32' && /\.[cm]?js$/.test(execPath) ? execPath : undefined

/** `[command, args]` for spawn / spawnSync that starts pnpm with `args`. */
export const pnpm = args => (pnpmJs ? [process.execPath, [pnpmJs, ...args]] : ['pnpm', args])
