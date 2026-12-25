/**
 * solid webhooks talks to the business's own webhooks (/api/v1/business-webhooks). Until 2026-12-24 it used the
 * partner developer program's list, whose events nothing sends.
 */
import * as http from 'http';
import { AddressInfo } from 'net';

import { webhooksCommand } from '../../commands/webhooks';
import { apiClient } from '../../lib/api-client';

jest.mock('../../lib/config', () => ({ config: { isLoggedIn: () => true, companyId: 7 } }));
jest.mock('../../lib/command-kit', () => ({
  ...jest.requireActual('../../lib/command-kit'),
  requireCompanyContext: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../../lib/spinner', () => ({
  __esModule: true,
  default: () => ({ start: () => ({ stop: jest.fn(), fail: jest.fn(), succeed: jest.fn() }) }),
}));
jest.mock('../../lib/api-client', () => ({
  ...jest.requireActual('../../lib/api-client'),
  apiClient: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
}));

const api = apiClient as unknown as Record<'get' | 'post' | 'patch' | 'delete', jest.Mock>;
const EVENTS = { events: [{ event: 'lead.created', when: 'A new lead', example_body: { type: 'lead.created', test: false } }] };
const run = (...args: string[]) => webhooksCommand.parseAsync(args, { from: 'user' });
let printed: string;

beforeEach(() => {
  jest.clearAllMocks();
  printed = '';
  process.exitCode = undefined;
  for (const m of ['log', 'error'] as const) {
    jest.spyOn(console, m).mockImplementation((...a: unknown[]) => { printed += a.join(' ') + '\n'; });
  }
});
afterEach(() => {
  jest.restoreAllMocks();
  process.exitCode = undefined;
});

test('create sends the events and shows the secret once', async () => {
  api.post.mockResolvedValue({ data: { webhook_id: 4, url: 'https://x.co/h', events: ['lead.created'], signing_secret: 'the-secret' } });
  await run('create', 'https://x.co/h', '-e', 'lead.created, payment.received', '-n', 'CRM');
  expect(api.post).toHaveBeenCalledWith('/api/v1/business-webhooks',
    { url: 'https://x.co/h', events: ['lead.created', 'payment.received'], description: 'CRM' });
  expect(printed).toContain('the-secret');
});

test('simulate uses the first webhook that is on, and a refusal by the other system is a failure', async () => {
  api.get.mockResolvedValue({ data: { webhooks: [{ webhook_id: 1, is_active: false }, { webhook_id: 2, is_active: true }] } });
  api.post.mockResolvedValue({ data: { event: 'lead.created', url: 'https://x.co/h', delivered: false, status_code: 500, error: 'HTTP 500' } });
  await run('simulate', 'lead.created');
  expect(api.post).toHaveBeenCalledWith('/api/v1/business-webhooks/2/test?event=lead.created');
  expect(printed).toContain('HTTP 500');
  expect(process.exitCode).toBe(1);
});

test('pause and delete act on the webhook named', async () => {
  api.patch.mockResolvedValue({ data: {} });
  api.delete.mockResolvedValue({ data: {} });
  await run('pause', '9');
  await run('delete', '9');
  expect(api.patch).toHaveBeenCalledWith('/api/v1/business-webhooks/9', { is_active: false });
  expect(api.delete).toHaveBeenCalledWith('/api/v1/business-webhooks/9');
});

test('test posts the real example to a server on this computer', async () => {
  api.get.mockResolvedValue({ data: EVENTS });
  const got: { body: string; event?: string }[] = [];
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => { got.push({ body, event: String(req.headers['x-solid-event']) }); res.end('ok'); });
  });
  await new Promise<void>((r) => { server.listen(0, () => r()); });
  await run('test', 'lead.created', '--port', String((server.address() as AddressInfo).port));
  await new Promise((r) => { server.close(r); });
  expect(got).toEqual([{ body: JSON.stringify({ type: 'lead.created', test: true }), event: 'lead.created' }]);
  expect(process.exitCode).toBeUndefined();
});
