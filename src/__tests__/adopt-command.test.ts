const post = jest.fn();
jest.mock('../lib/api-client', () => ({
  apiClient: { post: (...a: unknown[]) => post(...a) },
  handleApiError: (e: any) => ({ message: String(e?.message ?? e) }),
}));

import { adoptCall, adoptLines, adoptCommand } from '../commands/adopt';

describe('adopt argument mapping', () => {
  it('no flag and --plan both read: site.adopt_plan, no confirm', () => {
    expect(adoptCall({})).toEqual({ verb: 'site.adopt_plan', args: {}, write: false });
    expect(adoptCall({ plan: true }).write).toBe(false);
  });

  it('--apply writes: site.adopt with the page ids', () => {
    expect(adoptCall({ apply: true, page: ['12', '14'] })).toEqual({ verb: 'site.adopt', args: { page_ids: [12, 14] }, write: true });
  });

  it('refuses --plan with --apply and bad page ids', () => {
    expect(() => adoptCall({ plan: true, apply: true })).toThrow(/one/i);
    expect(() => adoptCall({ page: ['abc'] })).toThrow(/page ids/);
  });

  it('prints each page and says when a page would render differently', () => {
    const out = adoptLines({ ok: true, pages: [
      { slug: 'home', origin: 'mcp', design_mode: 'brought_in_kept', code_fields: ['custom_head'], scripts: 2, forms: 1 },
      { slug: 'about', render_changed: true },
      { slug: 'contact', kept_designs: 1, code_fields: { custom_head: 40, custom_body_end: 0 }, script_count: 1, form_count: 1,
        outside_links: [{ host: 'configurator.example', tool_hint: 'configurator' }], result: 'refused', reason: 'render_changed' },
    ] }, true).join('\n');
    expect(out).toContain('code: custom_head');
    expect(out).not.toContain('custom_body_end');
    expect(out).toContain('links out: configurator');
    expect(out.split('\n').filter((l) => l.includes('would render differently')).length).toBe(2);
    expect(out).toContain('brought in kept');
    expect(out).toContain('2 scripts');
    expect(out).toContain('refused');
  });
});

describe('adopt command', () => {
  beforeEach(() => { for (const k of ['apply', 'plan', 'json', 'page']) adoptCommand.setOptionValue(k, undefined); post.mockReset(); process.exitCode = undefined; jest.spyOn(console, 'log').mockImplementation(() => {}); });
  afterEach(() => jest.restoreAllMocks());

  it('--apply sends the confirmed write through the dispatch door', async () => {
    post.mockResolvedValue({ data: { result: { ok: true, pages: [] } } });
    await adoptCommand.parseAsync(['--apply', '--json'], { from: 'user' });
    expect(post).toHaveBeenCalledWith('/api/v1/ada/cli-dispatch', expect.objectContaining({ verb: 'site.adopt', confirm: true }));
  });

  it('a refusal exits non-zero', async () => {
    post.mockResolvedValue({ data: { result: { ok: false, message: 'A page would render differently.' } } });
    await adoptCommand.parseAsync(['--json'], { from: 'user' });
    expect(post.mock.calls[0][1]).toMatchObject({ verb: 'site.adopt_plan' });
    expect(post.mock.calls[0][1].confirm).toBeUndefined();
    expect(process.exitCode).toBe(1);
  });
});
