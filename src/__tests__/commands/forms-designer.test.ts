/**
 * `solid forms` as the survey designer — BEHAVIOURAL. Runs the real commander action against a
 * mocked api-client and asserts what goes on the wire: the verb, its arguments, that company_id
 * is never sent, that consent gates hold, and that --json prints the verb's answer.
 */
const mockSpin: string[] = [];
jest.mock('ora', () => ({
  __esModule: true,
  default: () => ({
    start: jest.fn().mockReturnThis(), stop: jest.fn().mockReturnThis(),
    succeed: jest.fn((m: string) => { mockSpin.push(String(m)); }), fail: jest.fn((m: string) => { mockSpin.push(String(m)); }), warn: jest.fn().mockReturnThis(),
  }),
}));
jest.mock('chalk', () => {
  const id = (s: string) => s;
  const proxy: any = new Proxy(id, { get: () => proxy });
  return { __esModule: true, default: proxy };
});
jest.mock('../../lib/api-client', () => ({
  apiClient: { get: jest.fn(), post: jest.fn() },
  handleApiError: jest.fn((e: any) => ({ message: e?.message || 'Error', status: 500 })),
}));
jest.mock('../../lib/config', () => ({
  config: { isLoggedIn: () => true, apiUrl: 'https://api.test', companyId: 3 },
}));

jest.mock('os', () => ({ ...jest.requireActual('os'), homedir: jest.fn() }));

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { apiClient } from '../../lib/api-client';

const mockPost = apiClient.post as jest.Mock;

const DESCRIBE = {
  status: 'ok', title: 'How was your visit?', lifecycle: 'draft',
  questions: [
    { id: 'q1', prompt: 'Rate us', kind: 'scale', required: true, choices: [], position: 0 },
    { id: 'q2', prompt: 'Why?', kind: 'text', required: false, choices: [], position: 1 },
    { id: 'q3', prompt: 'Anything else?', kind: 'text', required: false, choices: [], position: 2 },
  ],
};

async function run(argv: string[]) {
  let cmd: any;
  jest.isolateModules(() => { cmd = require('../../commands/forms').formsCommand; });
  const exit = jest.spyOn(process, 'exit').mockImplementation(((code?: number) => {
    throw new Error(`__exit_${code ?? 0}__`);
  }) as never);
  const before = process.exitCode;
  process.exitCode = undefined;
  try {
    await cmd.parseAsync(['node', 'solid', ...argv]);
    return { exitCode: process.exitCode ?? 0 };
  } catch (e) {
    const m = /__exit_(\d+)__/.exec(String((e as Error).message));
    if (m) return { exitCode: Number(m[1]) };
    throw e;
  } finally { process.exitCode = before; exit.mockRestore(); }
}

/** Route by verb endpoint; unknown endpoints answer ok. */
function answers(map: Record<string, unknown>) {
  mockPost.mockImplementation(async (endpoint: string) => {
    const v = map[endpoint];
    if (v instanceof Error) throw v;
    return { data: v ?? { status: 'ok' } };
  });
}
const calls = (endpoint: string) => mockPost.mock.calls.filter((c) => c[0] === endpoint);
const D = '/api/v1/agent/form/describe';
const UPDATE = '/api/v1/agent/survey/update';
let logs: string[];
let home: string;

beforeEach(() => {
  jest.clearAllMocks();
  logs = [];
  mockSpin.length = 0;
  jest.spyOn(console, 'log').mockImplementation((...a: unknown[]) => { logs.push(a.join(' ')); });
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(process.stdout, 'write').mockImplementation(() => true);
  home = fs.mkdtempSync(path.join(os.tmpdir(), 'forms-designer-'));
  (os.homedir as jest.Mock).mockReturnValue(home);
});
afterEach(() => { jest.restoreAllMocks(); });

describe('forms designer — one verb per command, consent travels, no company_id', () => {
  it('starters --post keeps the after-visit ones and calls form.starters', async () => {
    answers({ '/api/v1/agent/form/starters': { starters: [
      { key: 'after-visit', title: 'How was your visit?', moment: 'appointment_completed', question_count: 5 },
      { key: 'fit-quiz', title: 'Fit quiz', moment: 'lead_captured', question_count: 6 }] } });
    await run(['starters', '--post', '--json']);
    expect(calls('/api/v1/agent/form/starters')).toHaveLength(1);
    const printed = JSON.parse(logs.join(''));
    expect(printed.starters.map((s: any) => s.key)).toEqual(['after-visit']);
  });

  it('new --starter makes a draft with consent and says nothing was sent', async () => {
    answers({ '/api/v1/agent/form/create-from-starter': { status: 'created', survey_id: 42, title: 'How was your visit?', question_count: 5 } });
    await run(['new', '--starter', 'after-visit']);
    expect(mockSpin.join('')).toContain('Draft made: "How was your visit?" (5 questions). Nothing sent.');
    expect(mockPost).toHaveBeenCalledWith('/api/v1/agent/form/create-from-starter',
      { starter: 'after-visit', lang: 'en', confirm: true });
  });

  it('new --from a sentence calls survey.generate; neither or both options is refused', async () => {
    answers({ '/api/v1/agent/survey/generate': { survey_id: 7, title: 'T', questions: [{}, {}] } });
    await run(['new', '--from', 'how did the move go']);
    expect(mockPost).toHaveBeenCalledWith('/api/v1/agent/survey/generate', { prompt: 'how did the move go', confirm: true });
    mockPost.mockClear();
    const r = await run(['new']);
    expect(r.exitCode).toBe(1);
    expect(mockPost).not.toHaveBeenCalled();
  });

  it('questions numbers them from form.describe, read-only (no confirm)', async () => {
    answers({ [D]: DESCRIBE });
    await run(['questions', '42']);
    expect(mockPost).toHaveBeenCalledWith(D, { form_id: '42', provider: 'native' });
    expect(logs.join('\n')).toMatch(/1\s+q1.*Rate us/);
  });

  it('add inserts at --at and sends the whole list: untouched questions as {id} only', async () => {
    answers({ [D]: DESCRIBE, [UPDATE]: { status: 'updated', previous: { fields: [] } } });
    await run(['add', '42', '--type', 'select', '--text', 'Which room?', '--options', 'a, b', '--required', '--at', '2']);
    const body = calls(UPDATE)[0][1];
    expect(body.confirm).toBe(true);
    expect(body.survey_id).toBe(42);
    expect(body.fields).toEqual([
      { id: 'q1' },
      { label: 'Which room?', type: 'select', required: true, options: ['a', 'b'] },
      { id: 'q2' }, { id: 'q3' }]);
    expect(JSON.stringify(body)).not.toMatch(/company_id/);
  });

  it('edit changes one question by number or id, and --undo puts the previous fields back', async () => {
    const previous = { fields: [{ id: 'q1', label: 'Rate us', type: 'scale' }] };
    answers({ [D]: DESCRIBE, [UPDATE]: { status: 'updated', previous } });
    await run(['edit', '42', '2', '--text', 'Tell us why', '--optional']);
    expect(calls(UPDATE)[0][1].fields).toEqual([{ id: 'q1' }, { id: 'q2', label: 'Tell us why', required: false }, { id: 'q3' }]);
    expect(mockSpin.join('\n')).toContain('Saved. Undo: solid forms edit 42 2 --undo');
    mockPost.mockClear();
    await run(['edit', '42', '2', '--undo']);
    expect(calls(UPDATE)[0][1]).toEqual({ survey_id: 42, fields: previous.fields, confirm: true });
  });

  it('edit with nothing to change, or an unknown question, never writes', async () => {
    answers({ [D]: DESCRIBE });
    expect((await run(['edit', '42', '2'])).exitCode).toBe(1);
    expect((await run(['edit', '42', '9', '--text', 'x'])).exitCode).toBe(1);
    expect(calls(UPDATE)).toHaveLength(0);
  });

  it('move reorders by listing ids in the new order', async () => {
    answers({ [D]: DESCRIBE, [UPDATE]: { status: 'updated', previous: { fields: [] } } });
    await run(['move', '42', '3', '--to', '1']);
    expect(calls(UPDATE)[0][1].fields).toEqual([{ id: 'q3' }, { id: 'q1' }, { id: 'q2' }]);
  });

  it('remove leaves the question out and sends no force by default', async () => {
    answers({ [D]: DESCRIBE, [UPDATE]: { status: 'updated', previous: { fields: [] } } });
    await run(['remove', '42', 'q2']);
    const body = calls(UPDATE)[0][1];
    expect(body.fields).toEqual([{ id: 'q1' }, { id: 'q3' }]);
    expect(body.force).toBeUndefined();
  });

  it('⛔ remove --force asks first: with no terminal and no --yes it writes nothing', async () => {
    answers({ [D]: DESCRIBE });
    const tty = process.stdin.isTTY;
    (process.stdin as any).isTTY = false;
    const r = await run(['remove', '42', 'q2', '--force']);
    (process.stdin as any).isTTY = tty;
    expect(r.exitCode).toBe(1);
    expect(calls(UPDATE)).toHaveLength(0);
    mockPost.mockClear();
    answers({ [D]: DESCRIBE, [UPDATE]: { status: 'updated', previous: { fields: [] } } });
    await run(['remove', '42', 'q2', '--force', '--yes']);
    expect(calls(UPDATE)[0][1].force).toBe(true);
  });

  it('branch expands a range, maps a number to the question id and "end" to __end__', async () => {
    answers({ [D]: DESCRIBE });
    await run(['branch', '42', '1', '--when', '0-2', '--go', '3', '--when', '10', '--go', 'end', '--else', 'q2']);
    expect(mockPost).toHaveBeenCalledWith('/api/v1/agent/form/set-branch', {
      form_id: '42', question_id: 'q1',
      branches: { '0': 'q3', '1': 'q3', '2': 'q3', '10': '__end__' }, next_id: 'q2', confirm: true });
  });

  it('branch reads what the question has and merges: new pairs override, the rest stay, --else only when given', async () => {
    answers({ [D]: DESCRIBE, '/api/v1/agent/form/branches': { questions: [
      { id: 'q1', branches: { '0': 'q2', '9': 'q3', 'Yes': 'q3' }, next_id: 'q3' }] } });
    await run(['branch', '42', '1', '--when', '0', '--go', 'end', '--when', 'yes', '--go', '2']);
    expect(calls('/api/v1/agent/form/branches')[0][1]).toEqual({ survey_id: 42, confirm: undefined });
    expect(calls('/api/v1/agent/form/set-branch')[0][1]).toEqual({
      form_id: '42', question_id: 'q1', branches: { '9': 'q3', '0': '__end__', 'yes': 'q2' }, next_id: 'q3', confirm: true });
  });

  it('branch --else alone changes only where other answers go', async () => {
    answers({ [D]: DESCRIBE, '/api/v1/agent/form/branches': { questions: [{ id: 'q1', branches: { '1': 'q2' }, next_id: '' }] } });
    await run(['branch', '42', '1', '--else', 'end']);
    expect(calls('/api/v1/agent/form/set-branch')[0][1]).toMatchObject({ branches: { '1': 'q2' }, next_id: '__end__' });
  });

  it('branch --clear sends empty branches and never reads them first; an unpaired --when is refused before any write', async () => {
    answers({ [D]: DESCRIBE });
    await run(['branch', '42', '1', '--clear']);
    expect(calls('/api/v1/agent/form/set-branch')[0][1]).toMatchObject({ branches: {}, next_id: '' });
    expect(calls('/api/v1/agent/form/branches')).toHaveLength(0);
    mockPost.mockClear();
    expect((await run(['branch', '42', '1', '--when', '0-6'])).exitCode).toBe(1);
    expect(calls('/api/v1/agent/form/set-branch')).toHaveLength(0);
  });

  it('look maps follow to auto, logo on to true, and with no options only reads', async () => {
    answers({ '/api/v1/agent/form/look-set': { status: 'ok' }, '/api/v1/agent/form/look-get': { theme: 'auto' } });
    await run(['look', '42', '--theme', 'follow', '--accent', '#38BDF8', '--layout', 'cards', '--hero', 'Hi', '--logo', 'on']);
    expect(mockPost).toHaveBeenCalledWith('/api/v1/agent/form/look-set',
      { survey_id: 42, theme: 'auto', accent: '#38BDF8', layout: 'cards', hero: 'Hi', logo: true, confirm: true });
    expect(mockSpin.join('\n')).toContain('Look saved. Readable in day and night.');
    mockPost.mockClear();
    await run(['look', '42']);
    expect(mockPost).toHaveBeenCalledWith('/api/v1/agent/form/look-get', { survey_id: 42 });
  });

  it('film routes each action to its verb; status is a read', async () => {
    answers({});
    await run(['film', '42', 'make', 'Thanks', 'for coming']);
    expect(mockPost).toHaveBeenCalledWith('/api/v1/agent/form/film-make', { survey_id: 42, lines: ['Thanks', 'for coming'], confirm: true });
    await run(['film', '42', 'look', 'night']);
    expect(mockPost).toHaveBeenCalledWith('/api/v1/agent/form/film-look', { survey_id: 42, look: 'night', confirm: true });
    await run(['film', '42', 'remove']);
    expect(mockPost).toHaveBeenCalledWith('/api/v1/agent/form/film-remove', { survey_id: 42, confirm: true });
    mockPost.mockClear();
    await run(['film', '42', 'status']);
    expect(mockPost).toHaveBeenCalledWith('/api/v1/agent/form/film-status', { survey_id: 42 });
  });

  it('share prints Link / QR / Embed and writes the QR file', async () => {
    answers({ '/api/v1/agent/form/share-info': { link: 'https://x.test/s/abc', qr_svg: '<svg/>', embed_code: '<iframe/>' } });
    const qr = path.join(home, 'qr.svg');
    await run(['share', '42', '--qr', qr]);
    expect(fs.readFileSync(qr, 'utf-8')).toBe('<svg/>');
    const out = logs.join('\n');
    expect(out).toContain('https://x.test/s/abc');
    expect(out).toMatch(/QR\s+saved to/);
    expect(out).toContain('<iframe/>');
  });

  it('⛔ send --group without --confirm shows the count and queues nothing', async () => {
    const refusal = Object.assign(new Error('400'), { response: { status: 400, data: { detail: {
      error: 'confirmation_required', preview: { would: { status: 'preview', count: 44, will_send: 38, no_channel: 6, already_sent: 0 } } } } } });
    answers({ '/api/v1/agent/form/send-group': refusal });
    await run(['send', '42', '--group', 'last-week-visits']);
    const sent = calls('/api/v1/agent/form/send-group');
    expect(sent).toHaveLength(1);
    expect(sent[0][1].confirm).toBeUndefined();
    expect(sent[0][1].audience).toEqual({ tag: 'last-week-visits' });
    expect(logs.join('\n')).toMatch(/Would send to 38 of 44 people. 6 cannot be reached/);
  });

  it('send --group --confirm sends with consent; a server that only previewed is reported', async () => {
    answers({ '/api/v1/agent/form/send-group': { status: 'queued', queued: 38, summary: 'Queued for 38 people' } });
    await run(['send', '42', '--group', 't', '--confirm']);
    expect(mockPost).toHaveBeenCalledWith('/api/v1/agent/form/send-group',
      expect.objectContaining({ survey_id: 42, audience: { tag: 't' }, confirm: true }));
    answers({ '/api/v1/agent/form/send-group': { status: 'preview', count: 1, will_send: 1 } });
    expect((await run(['send', '42', '--group', 't', '--confirm'])).exitCode).toBe(1);
  });

  it('send --to a contact id sends with consent; a phone is looked up first; give exactly one target', async () => {
    answers({ '/api/v1/agent/crm/contacts.search': { contacts: [{ id: 9 }] }, '/api/v1/agent/form/send-link': { status: 'sent' } });
    await run(['send', '42', '--to', '5']);
    expect(mockPost).toHaveBeenCalledWith('/api/v1/agent/form/send-link', { survey_id: 42, channel: 'auto', contact_id: 5, confirm: true });
    await run(['send', '42', '--to', '+18015550100']);
    expect(calls('/api/v1/agent/form/send-link')[1][1].contact_id).toBe(9);
    mockPost.mockClear();
    expect((await run(['send', '42'])).exitCode).toBe(1);
    expect((await run(['send', '42', '--to', '5', '--group', 't'])).exitCode).toBe(1);
    expect(mockPost).not.toHaveBeenCalled();
  });

  it('schedule: one contact with consent; a group previews unless --confirm', async () => {
    answers({ '/api/v1/agent/form/schedule-send': { status: 'scheduled' } });
    await run(['schedule', '42', '--to', '5', '--at', '2099-01-01T09:00:00Z']);
    expect(mockPost).toHaveBeenCalledWith('/api/v1/agent/form/schedule-send',
      { survey_id: 42, send_at: '2099-01-01T09:00:00Z', channel: 'auto', contact_id: 5, confirm: true });
    mockPost.mockClear();
    const refusal = Object.assign(new Error('400'), { response: { status: 400, data: { detail: { preview: { would: { status: 'preview', count: 3, will_send: 3 } } } } } });
    answers({ '/api/v1/agent/form/schedule-send': refusal });
    await run(['schedule', '42', '--group', 't', '--at', '2099-01-01T09:00:00Z']);
    expect(mockPost.mock.calls[0][1].confirm).toBeUndefined();
    expect(logs.join('\n')).toContain('Would send to 3 of 3 people');
  });

  it('remind counts first (preview:true) and only sends with --confirm', async () => {
    answers({ '/api/v1/agent/form/remind-unfinished': { status: 'preview', summary: '2 people started and did not finish.' } });
    await run(['remind', '42']);
    expect(mockPost).toHaveBeenCalledWith('/api/v1/agent/form/remind-unfinished', { survey_id: 42, after_hours: 24, preview: true, confirm: true });
    mockPost.mockClear();
    await run(['remind', '42', '--confirm']);
    expect(mockPost.mock.calls[0][1].preview).toBe(false);
  });

  it('recipients is a read', async () => {
    answers({ '/api/v1/agent/form/recipients': { recipients: [] } });
    await run(['recipients', '42', '--status', 'sent']);
    expect(mockPost).toHaveBeenCalledWith('/api/v1/agent/form/recipients', { survey_id: 42, limit: 100, status: 'sent' });
  });

  it('preview prints the staff preview address and calls no verb', async () => {
    await run(['preview', '42']);
    expect(logs.join('\n')).toMatch(/\/dashboard\/forms\/design\/42$/m);
    expect(mockPost).not.toHaveBeenCalled();
  });

  it('⛔ publish asks first (--yes skips); new-link is refused without --yes and no terminal', async () => {
    answers({ [D]: DESCRIBE });
    const tty = process.stdin.isTTY;
    (process.stdin as any).isTTY = false;
    expect((await run(['publish', '42'])).exitCode).toBe(1);
    expect(calls('/api/v1/agent/survey/publish')).toHaveLength(0);
    expect((await run(['new-link', '42'])).exitCode).toBe(1);
    expect(calls('/api/v1/agent/survey/new-link')).toHaveLength(0);
    (process.stdin as any).isTTY = tty;
    await run(['new-link', '42', '--yes']);
    expect(mockPost).toHaveBeenCalledWith('/api/v1/agent/survey/new-link', { survey_id: 42, confirm: true });
  });

  it('update, delete and export go through verbs', async () => {
    const f = path.join(home, 'u.json');
    fs.writeFileSync(f, JSON.stringify({ title: 'New', questions: [{ id: 'q1' }] }));
    answers({ '/api/v1/agent/survey/export': { content_base64: Buffer.from('a,b').toString('base64') } });
    await run(['update', '42', '--file', f]);
    expect(mockPost).toHaveBeenCalledWith(UPDATE, { survey_id: 42, title: 'New', fields: [{ id: 'q1' }], confirm: true });
    await run(['delete', '42', '--yes', '--delete-answers']);
    expect(mockPost).toHaveBeenCalledWith('/api/v1/agent/survey/delete', { survey_id: 42, delete_answers: true, confirm: true });
    const out = path.join(home, 'a.csv');
    await run(['export', '42', '-o', out]);
    expect(fs.readFileSync(out, 'utf-8')).toBe('a,b');
    expect(mockPost).toHaveBeenCalledWith('/api/v1/agent/survey/export', { survey_id: 42, format: 'csv' });
  });

  it('never sends company_id, on any verb it calls', async () => {
    answers({ [D]: DESCRIBE, [UPDATE]: { status: 'updated', previous: { fields: [] } } });
    await run(['add', '42', '--type', 'text', '--text', 'x']);
    await run(['branch', '42', '1', '--when', '1', '--go', 'end']);
    await run(['look', '42', '--theme', 'day']);
    expect(JSON.stringify(mockPost.mock.calls)).not.toMatch(/company/);
  });

  it('a refusal from the server is shown and exits non-zero', async () => {
    answers({ [D]: DESCRIBE, '/api/v1/agent/form/look-set': { status: 'invalid', summary: 'That accent is hard to read; try #1d4ed8.' } });
    const r = await run(['look', '42', '--accent', '#eeeeee']);
    expect(r.exitCode).toBe(1);
  });
});
