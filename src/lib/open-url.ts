/**
 * Open a URL in the user's browser — or say plainly that we could not.
 *
 * ⛔ 2026-12-11: `solid auth login` crashed on a server with no browser
 * (`spawn xdg-open ENOENT`). `spawn()` does not throw when the program is
 * missing; it emits an 'error' event later, and with no listener Node turns
 * that into an uncaught exception. A try/catch around spawn never sees it.
 * Every opener in the CLI goes through here so that can never happen again.
 *
 * Returns false (never throws) when there is no browser to open: a Linux box
 * with no display (SSH, a server, a container), SOLID_NO_BROWSER=1, or the
 * opener program is missing or fails to start. Callers print the URL either way.
 */

import { spawn } from 'child_process';

/** True when this machine has no screen to open a browser on. */
export function isHeadless(env: NodeJS.ProcessEnv = process.env, platform: NodeJS.Platform = process.platform): boolean {
  if (env.SOLID_NO_BROWSER === '1') return true;
  if (platform === 'darwin' || platform === 'win32') return false;
  // Linux and the rest: a browser needs a display. BROWSER set means the user
  // chose an opener on purpose (e.g. a text browser), so honour it.
  if (env.BROWSER) return false;
  return !env.DISPLAY && !env.WAYLAND_DISPLAY;
}

function opener(url: string, platform: NodeJS.Platform, env: NodeJS.ProcessEnv): { cmd: string; args: string[] } {
  if (platform === 'darwin') return { cmd: 'open', args: [url] };
  if (platform === 'win32') return { cmd: 'cmd', args: ['/c', 'start', '""', url] };
  if (env.BROWSER) return { cmd: env.BROWSER, args: [url] };
  return { cmd: 'xdg-open', args: [url] };
}

/**
 * Try to open `url`. Resolves true if the opener started, false if there is
 * no browser here. Never rejects, never crashes the process.
 */
export function openUrl(
  url: string,
  opts: { env?: NodeJS.ProcessEnv; platform?: NodeJS.Platform; spawnFn?: typeof spawn } = {},
): Promise<boolean> {
  const env = opts.env ?? process.env;
  const platform = opts.platform ?? process.platform;
  if (isHeadless(env, platform)) return Promise.resolve(false);
  const { cmd, args } = opener(url, platform, env);
  return new Promise((resolve) => {
    let done = false;
    const settle = (ok: boolean) => {
      if (!done) {
        done = true;
        resolve(ok);
      }
    };
    try {
      const child = (opts.spawnFn ?? spawn)(cmd, args, { detached: true, stdio: 'ignore' });
      child.on('error', () => settle(false)); // missing program: the crash this file exists for
      child.on('spawn', () => settle(true));
      child.unref();
    } catch {
      settle(false);
    }
  });
}
