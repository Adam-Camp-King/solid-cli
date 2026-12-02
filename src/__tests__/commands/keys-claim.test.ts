/**
 * `solid keys claim` — a one-time code becomes an API key in a file, never on screen (backend
 * services/api_key_claims.py; Adam, 2026-12-02: "a simple (no disclose) process"). Behavioural: the real commander
 * action runs against a mocked axios and a real temp directory.
 */
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

jest.mock('chalk', () => {
  const id = (s: string) => s;
  const proxy: any = new Proxy(id, { get: () => proxy });
  return { __esModule: true, default: proxy };
});
jest.mock('axios', () => ({ __esModule: true, default: { post: jest.fn() } }));
jest.mock('../../lib/api-client', () => ({
  apiClient: {},
  getResolvedApiUrl: () => 'https://api.test',
}));
const stored: Record<string, unknown> = {};
jest.mock('../../lib/config', () => ({
  config: {
    isLoggedIn: () => true,
    logout: () => { stored.loggedOut = true; },
    set accessToken(v: string) { stored.accessToken = v; },
    set companyId(v: number) { stored.companyId = v; },
  },
}));

import axios from 'axios';
import { lastFour, normalizeCode, writeEnvVar } from '../../lib/claim-key';

const mockPost = (axios as any).post as jest.Mock;
const KEY = 'sk_live_solid_SECRETSECRETSECRETa1b2';
let out: string[] = [];

async function run(argv: string[]) {
  let cmd: any;
  jest.isolateModules(() => { cmd = require('../../commands/keys').keysCommand; });
  const exit = jest.spyOn(process, 'exit').mockImplementation(((code?: number) => {
    throw new Error(`__exit_${code ?? 0}__`);
  }) as never);
  try {
    await cmd.parseAsync(['node', 'solid', ...argv]);
  } finally {
    exit.mockRestore();
  }
}

let dir: string;
beforeEach(() => {
  jest.clearAllMocks();
  out = [];
  for (const k of Object.keys(stored)) delete stored[k];
  jest.spyOn(console, 'log').mockImplementation((...a: unknown[]) => { out.push(a.join(' ')); });
  jest.spyOn(console, 'error').mockImplementation((...a: unknown[]) => { out.push(a.join(' ')); });
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'claim-'));
});
afterEach(() => { jest.restoreAllMocks(); fs.rmSync(dir, { recursive: true, force: true }); });

test('the key goes into the env file, signed out, and is never printed', async () => {
  mockPost.mockResolvedValue({ data: { key: KEY, company_id: 58 } });
  const env = path.join(dir, '.env');
  fs.writeFileSync(env, 'OTHER=1\nSOLID_API_KEY=old\nexport SOLID_API_KEY=older\n');
  await run(['claim', 'k7q4-mxab', '--env-file', env]);
  expect(mockPost).toHaveBeenCalledWith('https://api.test/api/v1/cli/api-keys/redeem', { code: 'K7Q4-MXAB' },
    expect.objectContaining({ headers: { 'Content-Type': 'application/json' } }));   // no Authorization sent
  expect(fs.readFileSync(env, 'utf8')).toBe(`OTHER=1\nSOLID_API_KEY=${KEY}\n`);       // replaced, never twice
  expect(fs.statSync(env).mode & 0o777).toBe(0o600);
  expect(out.join('\n')).toContain(`API key saved to ${env} as SOLID_API_KEY (sk_…a1b2)`);
  expect(out.join('\n')).not.toContain('SECRET');
});

test('without --env-file it becomes the CLI sign-in, still never printed', async () => {
  mockPost.mockResolvedValue({ data: { key: KEY, company_id: 58 } });
  await run(['claim', 'K7Q4MXAB']);
  expect(stored).toEqual({ loggedOut: true, accessToken: KEY, companyId: 58 });
  expect(out.join('\n')).not.toContain('SECRET');
});

test('a code that is not a code never reaches the server, and a refused one says why without a key', async () => {
  await expect(run(['claim', 'hello'])).rejects.toThrow('__exit_2__');
  expect(mockPost).not.toHaveBeenCalled();
  mockPost.mockRejectedValue({ response: { data: { detail: 'That claim code is not valid. Ask the business owner for a new one.' } } });
  await expect(run(['claim', 'K7Q4-MXAB', '--env-file', path.join(dir, '.env')])).rejects.toThrow('__exit_1__');
  expect(out.join('\n')).toContain('not valid');
  expect(fs.existsSync(path.join(dir, '.env'))).toBe(false);
});

test('helpers', () => {
  expect(normalizeCode(' k7q4 mxab ')).toBe('K7Q4-MXAB');
  expect(normalizeCode('K7Q1-MXAB')).toBeNull();        // 1 is never in a code
  expect(lastFour(KEY)).toBe('sk_…a1b2');
  const f = path.join(dir, 'sub', 'x.env');
  writeEnvVar(f, 'A', '1');
  writeEnvVar(f, 'A', '2');
  expect(fs.readFileSync(f, 'utf8')).toBe('A=2\n');
});
