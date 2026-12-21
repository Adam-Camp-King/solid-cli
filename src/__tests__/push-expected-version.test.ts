import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

const post = jest.fn();
const pageUpdate = jest.fn();
jest.mock('../lib/api-client', () => ({
  apiClient: {
    post: (...a: unknown[]) => post(...a),
    pageUpdate: (...a: unknown[]) => pageUpdate(...a),
    createSnapshot: jest.fn().mockResolvedValue({}),
    pageGet: jest.fn().mockResolvedValue({ data: {} }),
  },
  handleApiError: (e: any) => ({ message: String(e?.message ?? e) }),
}));

import { pushCommand } from '../commands/push';
import { fileOf, saveBase, WorkingPage } from '../lib/site-merge';

const BASE: WorkingPage = {
  page_id: 12, slug: 'contact', is_published: true, title: 'Contact', description: null, version: 7,
  custom_head: '<style>x</style>', custom_body_start: null, custom_body_end: '<script>y()</script>',
  origin: 'mcp', design_mode: 'brought_in_kept',
  layout: { sections: [
    { id: 's1', type: 'raw_html', props: { html: '<h1 data-slot="a">Hi</h1>' } },
    { id: 's2', type: 'contact', props: {} },
  ] },
};

function project(edit: (file: Record<string, any>) => void): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'solid-push-ev-'));
  fs.mkdirSync(path.join(dir, '.solid'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'pages'));
  fs.writeFileSync(path.join(dir, '.solid', 'manifest.json'), JSON.stringify({
    company_id: 99999, company_name: 'Test Co', pulled_at: '2026-12-20T00:00:00Z', api_url: 'https://test-api.solidnumber.com',
    pages: { 'contact.json': { id: 12, slug: 'contact', updated_at: '2026-12-20T00:00:00Z', version: 7 } },
    kb: {}, services: {}, products: {},
  }));
  saveBase(dir, BASE);
  const f = fileOf(BASE);
  edit(f);
  fs.writeFileSync(path.join(dir, 'pages', 'contact.json'), JSON.stringify(f));
  return dir;
}

const RESET = ['dryRun', 'yes', 'force', 'replaceTheirs', 'ownerConfirm', 'pagesOnly', 'kbOnly', 'settingsOnly'];

describe('solid push sends expected_version and never overwrites', () => {
  let err: string[]; let out: string[];
  beforeEach(() => {
    post.mockReset(); pageUpdate.mockReset(); process.exitCode = undefined;
    for (const k of RESET) pushCommand.setOptionValue(k, undefined);
    err = []; out = [];
    jest.spyOn(console, 'error').mockImplementation((...a) => { err.push(a.join(' ')); });
    jest.spyOn(console, 'log').mockImplementation((...a) => { out.push(a.join(' ')); });
  });
  afterEach(() => jest.restoreAllMocks());

  const textEdit = (f: Record<string, any>) => { f.layout_json.sections[0].props.html = '<h1 data-slot="a">Hello</h1>'; };

  it('sends the pulled version on the page write', async () => {
    const dir = project(textEdit);
    post.mockImplementation(async (url: string) => {
      if (url.endsWith('/site/push')) return { data: { pages: [{ page_id: 12, slug: 'contact', result: 'saved' }], saved: 1, conflicts: 0, unchanged: 0, refused: 0 } };
      return { data: { pages: [{ ...BASE, version: 8 }] } };
    });
    await pushCommand.parseAsync(['--dir', dir, '--yes'], { from: 'user' });
    const push = post.mock.calls.find((c) => c[0].endsWith('/site/push'))![1];
    expect(push.pages[0].expected_version).toBe(7);
    expect(push.pages[0].replace_theirs).toBeUndefined();
    expect(push.pages[0].mine.custom_head).toBe('<style>x</style>');
    expect(push.pages[0].mine.custom_body_end).toBe('<script>y()</script>');
    expect(process.exitCode).toBeUndefined();
  });

  it('a stale version prints the conflict, exits non-zero and keeps the file', async () => {
    const dir = project(textEdit);
    const before = fs.readFileSync(path.join(dir, 'pages', 'contact.json'), 'utf8');
    post.mockImplementation(async (url: string) => {
      if (url.endsWith('/site/push')) {
        const e: any = new Error('conflict');
        e.response = { status: 409, data: { pages: [{ page_id: 12, result: 'refused', reason: 'stale_version', current_version: 9, expected_version: 7 }] } };
        throw e;
      }
      return { data: { pages: [] } };
    });
    await pushCommand.parseAsync(['--dir', dir, '--yes'], { from: 'user' });
    const text = err.join('\n');
    expect(text).toContain('Not saved');
    expect(text).toContain('Nothing on the site was overwritten');
    expect(process.exitCode).toBe(1);
    expect(fs.readFileSync(path.join(dir, 'pages', 'contact.json'), 'utf8')).toBe(before);
    expect(pageUpdate).not.toHaveBeenCalled();
  });

  it('replacing a whole section of a brought-in page is refused without --replace-theirs, and never sent', async () => {
    const dir = project((f) => { f.layout_json.sections = [f.layout_json.sections[0]]; });
    await pushCommand.parseAsync(['--dir', dir, '--yes'], { from: 'user' });
    expect(err.join('\n')).toContain('--replace-theirs');
    expect(post.mock.calls.find((c) => String(c[0]).endsWith('/site/push'))).toBeUndefined();
    expect(process.exitCode).toBe(1);
  });

  it('--replace-theirs sends the flag and the owner token; a missing approval prints the one step', async () => {
    const dir = project((f) => { f.layout_json.sections = [f.layout_json.sections[0]]; });
    post.mockImplementation(async (url: string) => {
      if (url.endsWith('/site/push')) return { data: { pages: [{ page_id: 12, result: 'refused', reason: 'owner_confirm_required', confirm_token: 'tok123' }], saved: 0, conflicts: 0, unchanged: 0, refused: 1 } };
      return { data: { pages: [] } };
    });
    await pushCommand.parseAsync(['--dir', dir, '--yes', '--replace-theirs'], { from: 'user' });
    const body = post.mock.calls.find((c) => String(c[0]).endsWith('/site/push'))![1];
    expect(body.replace_theirs).toBe(true);
    expect(body.pages[0].replace_theirs).toBe(true);
    expect(body.owner_token).toBeUndefined();
    expect(err.join('\n')).toContain('solid push --replace-theirs --owner-confirm tok123');
    expect(process.exitCode).toBe(1);
  });

  it('--owner-confirm travels with --replace-theirs', async () => {
    const dir = project((f) => { f.layout_json.sections = [f.layout_json.sections[0]]; });
    post.mockImplementation(async (url: string) => {
      if (url.endsWith('/site/push')) return { data: { pages: [{ page_id: 12, result: 'saved' }], saved: 1, conflicts: 0, unchanged: 0, refused: 0 } };
      return { data: { pages: [{ ...BASE, version: 8 }] } };
    });
    await pushCommand.parseAsync(['--dir', dir, '--yes', '--replace-theirs', '--owner-confirm', 'tok123'], { from: 'user' });
    expect(post.mock.calls.find((c) => String(c[0]).endsWith('/site/push'))![1].owner_token).toBe('tok123');
  });

  it('--dry-run prints what the site would do (site.diff) and writes nothing', async () => {
    const dir = project(textEdit);
    post.mockImplementation(async (url: string) => {
      if (url.endsWith('/site/diff')) return { data: { pages: [{ page_id: 12, result: 'would save', taken: ['s1/slot:a'] }] } };
      return { data: {} };
    });
    await pushCommand.parseAsync(['--dir', dir, '--dry-run'], { from: 'user' });
    expect(post.mock.calls.some((c) => String(c[0]).endsWith('/site/push'))).toBe(false);
    expect(post.mock.calls.some((c) => String(c[0]).endsWith('/site/diff'))).toBe(true);
    expect(out.join('\n')).toContain('s1/slot:a');
    expect(pageUpdate).not.toHaveBeenCalled();
  });
});
