/**
 * Imported FIRST by src/index.ts, before any command module loads.
 *
 * ⛔ Nine commands take `process.cwd()` as an option default, which Node evaluates when
 * the module loads. In a folder the process may not read (a macOS-protected folder such as
 * Desktop or Documents without access, or a folder deleted while the shell sat in it) that
 * threw EPERM/ENOENT from deep inside a command file, so EVERY command, `auth login` and
 * `--help` included, died with a Node stack trace (clean-room run, 2026-11-30). No command
 * can work there, so the CLI says so in words and stops.
 */
export function cwdProblem(read: () => string = () => process.cwd()): string | null {
  try {
    read();
    return null;
  } catch (e: any) {
    const code = e && e.code ? String(e.code) : 'ERROR';
    const why = code === 'ENOENT'
      ? 'the folder this terminal is in no longer exists'
      : code === 'EPERM' || code === 'EACCES'
        ? 'this terminal is in a folder that programs are not allowed to read'
        : 'the folder this terminal is in cannot be read';
    return `solid: cannot start — ${why} (${code}).\n` +
      '  Move to a folder you can read, then run the command again, e.g.:\n' +
      '    cd ~ && solid <command>\n' +
      '  On a Mac, a folder under Desktop, Documents or Downloads needs Files and Folders access\n' +
      '  for your terminal (System Settings → Privacy & Security).\n';
  }
}

const problem = cwdProblem();
if (problem) {
  process.stderr.write(problem);
  process.exit(1);
}
