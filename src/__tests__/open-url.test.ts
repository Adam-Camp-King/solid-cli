import { EventEmitter } from 'events';
import { isHeadless, openUrl } from '../lib/open-url';

// 2026-12-11: `solid auth login` crashed on a server with no browser
// (`spawn xdg-open ENOENT` arrives as an 'error' EVENT, not a throw).
function fakeSpawn(outcome: 'spawn' | 'error') {
  return ((() => {
    const child = new EventEmitter() as EventEmitter & { unref: () => void };
    child.unref = () => undefined;
    setImmediate(() => (outcome === 'error' ? child.emit('error', new Error('spawn xdg-open ENOENT')) : child.emit('spawn')));
    return child;
  }) as unknown) as typeof import('child_process').spawn;
}

describe('isHeadless', () => {
  it('a Linux server with no display has no browser', () => {
    expect(isHeadless({}, 'linux')).toBe(true);
  });
  it('a Linux desktop has one', () => {
    expect(isHeadless({ DISPLAY: ':0' }, 'linux')).toBe(false);
    expect(isHeadless({ WAYLAND_DISPLAY: 'wayland-0' }, 'linux')).toBe(false);
  });
  it('BROWSER set means the user chose an opener', () => {
    expect(isHeadless({ BROWSER: 'w3m' }, 'linux')).toBe(false);
  });
  it('macOS and Windows always have one, unless SOLID_NO_BROWSER=1', () => {
    expect(isHeadless({}, 'darwin')).toBe(false);
    expect(isHeadless({}, 'win32')).toBe(false);
    expect(isHeadless({ SOLID_NO_BROWSER: '1' }, 'darwin')).toBe(true);
  });
});

describe('openUrl', () => {
  it('a missing opener resolves false instead of crashing the process', async () => {
    await expect(openUrl('https://x', { env: { DISPLAY: ':0' }, platform: 'linux', spawnFn: fakeSpawn('error') })).resolves.toBe(false);
  });
  it('an opener that starts resolves true', async () => {
    await expect(openUrl('https://x', { env: {}, platform: 'darwin', spawnFn: fakeSpawn('spawn') })).resolves.toBe(true);
  });
  it('headless never tries to spawn', async () => {
    const spawnFn = jest.fn();
    await expect(openUrl('https://x', { env: {}, platform: 'linux', spawnFn: spawnFn as never })).resolves.toBe(false);
    expect(spawnFn).not.toHaveBeenCalled();
  });
  it('a spawn that throws synchronously resolves false', async () => {
    const spawnFn = (() => { throw new Error('boom'); }) as never;
    await expect(openUrl('https://x', { env: {}, platform: 'darwin', spawnFn })).resolves.toBe(false);
  });
});
